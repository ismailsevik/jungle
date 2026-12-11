#!/usr/bin/env python3
"""
Jungle — GitHub Actions Shared Forest & Dynamic RSS Synchronizer.

Processes open GitHub Issues submitted from the Jungle web app:
  - [Jungle:Plant]  (or label 'jungle-tree')   -> adds a new tree to data/trees.json
  - [Jungle:Edit]   (or label 'jungle-edit')   -> edits a PIN-protected tree only
  - [Jungle:Delete] (or label 'jungle-delete') -> deletes a PIN-protected tree only

Also optionally merges trees from Supabase or Python API if configured via env vars:
  - SUPABASE_URL + SUPABASE_ANON_KEY
  - JUNGLE_API_URL

Then regenerates rss.xml so newly added blogs/websites appear dynamically on GitHub Pages.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR / "scripts"))

from build_rss import DEFAULT_DATA_PATH, DEFAULT_RSS_PATH, DEFAULT_SITE_URL, generate_rss_file  # noqa: E402

GRID_MIN = -1_000_000
GRID_MAX = 1_000_000
VALID_SPECIES = {
    "pine", "sakura", "oak", "maple", "cypress", "palm",
    "willow", "cactus", "bamboo", "olive", "baobab", "ginkgo",
    "campfire", "lantern", "signpost", "pond",
}
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
PIN_HASH_RE = re.compile(r"^sha256\$[a-zA-Z0-9_-]{4,64}\$[0-9a-f]{64}$")
SAFE_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{3,64}$")
JSON_BLOCK_RE = re.compile(r"```json\s*(\{.*?\})\s*```", re.S | re.I)


def sanitize_url(raw: str) -> str | None:
    trimmed = str(raw or "").strip()
    if not trimmed:
        return ""
    if any(ch.isspace() for ch in trimmed):
        return None
    if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", trimmed) and not re.match(r"^https?://", trimmed, re.I):
        return None
    candidate = trimmed if re.match(r"^https?://", trimmed, re.I) else f"https://{trimmed}"
    parsed = urlparse(candidate)
    host = parsed.hostname or ""
    if parsed.scheme not in ("http", "https") or not host or ("." not in host and host != "localhost"):
        return None
    return candidate[:200]


def verify_sha256_pin(pin: str, stored_hash: str) -> bool:
    if not pin or not stored_hash or not PIN_HASH_RE.match(stored_hash):
        return False
    _, salt, expected = stored_hash.split("$")
    actual = hashlib.sha256(f"{salt}:{pin}".encode("utf-8")).hexdigest()
    return hmac.compare_digest(actual, expected)


def gh_request(method: str, url: str, token: str, payload: dict | None = None) -> object:
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "JungleForestBot/1.0",
    }
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = Request(url, data=data, headers=headers, method=method)
    with urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def detect_action(issue: dict) -> str | None:
    title = str(issue.get("title") or "").strip().lower()
    labels = {str(lb.get("name") or "").lower() for lb in (issue.get("labels") or [])}
    if "jungle-delete" in labels or title.startswith("[jungle:delete]"):
        return "delete"
    if "jungle-edit" in labels or title.startswith("[jungle:edit]"):
        return "edit"
    if "jungle-tree" in labels or title.startswith("[jungle:plant]"):
        return "plant"
    return None


def parse_issue_payload(body: str) -> dict | None:
    text = str(body or "").strip()
    if not text:
        return None
    m = JSON_BLOCK_RE.search(text)
    candidate = m.group(1) if m else text
    try:
        data = json.loads(candidate)
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        return None


def load_forest(data_path: Path) -> tuple[dict, list[dict]]:
    if data_path.is_file():
        raw = json.loads(data_path.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            trees = [t for t in (raw.get("trees") or []) if isinstance(t, dict)]
            return raw, trees
    return {"version": 1, "updatedAt": datetime.now(timezone.utc).isoformat(), "trees": []}, []


def save_forest(data_path: Path, trees: list[dict]) -> None:
    data_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": 1,
        "updatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "trees": trees,
    }
    data_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def pull_external_sources(trees: list[dict]) -> bool:
    """Optionally merge trees from Supabase or Python API if env vars are set."""
    changed = False
    existing_ids = {t.get("id") for t in trees}
    existing_plots = {(t.get("row"), t.get("col")) for t in trees}

    sb_url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
    sb_key = os.environ.get("SUPABASE_ANON_KEY", "").strip()
    api_url = os.environ.get("JUNGLE_API_URL", "").strip().rstrip("/")

    incoming: list[dict] = []
    try:
        if sb_url and sb_key:
            req = Request(
                f"{sb_url}/rest/v1/trees_public?select=*&order=planted_at.asc",
                headers={"apikey": sb_key, "Authorization": f"Bearer {sb_key}"},
            )
            with urlopen(req, timeout=15) as resp:
                rows = json.loads(resp.read().decode("utf-8"))
                if isinstance(rows, list):
                    incoming.extend(rows)
        elif api_url:
            req = Request(f"{api_url}/api/trees")
            with urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                if isinstance(data, dict) and isinstance(data.get("trees"), list):
                    incoming.extend(data["trees"])
    except (URLError, HTTPError, json.JSONDecodeError) as exc:
        print(f"Harici kaynak okunamadı (atlanıyor): {exc}")
        return False

    for raw in incoming:
        tid = str(raw.get("id") or "").strip()
        try:
            row = int(raw.get("row"))
            col = int(raw.get("col"))
        except (TypeError, ValueError):
            continue
        if not tid or tid in existing_ids or (row, col) in existing_plots:
            continue
        owner = str(raw.get("ownerName") or raw.get("owner_name") or "").strip()[:60]
        if not owner:
            continue
        website = sanitize_url(str(raw.get("website") or "")) or ""
        trees.append(
            {
                "id": tid,
                "island": "meadow",
                "row": row,
                "col": col,
                "species": raw.get("species") if raw.get("species") in VALID_SPECIES else "pine",
                "ownerName": owner,
                "treeTitle": str(raw.get("treeTitle") or raw.get("tree_title") or "").strip()[:40],
                "website": website,
                "email": str(raw.get("email") or "").strip()[:120],
                "note": str(raw.get("note") or "").strip()[:140],
                "hasPin": bool(raw.get("hasPin") or raw.get("has_pin")),
                "plantedAt": str(raw.get("plantedAt") or raw.get("planted_at") or datetime.now(timezone.utc).isoformat()),
            }
        )
        existing_ids.add(tid)
        existing_plots.add((row, col))
        changed = True

    return changed


def comment_and_close(
    repo: str,
    token: str,
    number: int,
    message: str,
    label: str | None = None,
    completed: bool = True,
    scrub_body: bool = False,
) -> None:
    base = f"https://api.github.com/repos/{repo}/issues/{number}"
    try:
        gh_request("POST", f"{base}/comments", token, {"body": message})
    except Exception as exc:
        print(f"Yorum yazılamadı (#{number}): {exc}")

    patch: dict = {
        "state": "closed",
        "state_reason": "completed" if completed else "not_planned",
    }
    if scrub_body:
        patch["body"] = "_İşlendi ve gizlilik için istek gövdesi temizlendi._"
    if label:
        patch["labels"] = [label]
    try:
        gh_request("PATCH", base, token, patch)
    except Exception as exc:
        print(f"Issue kapatılamadı (#{number}): {exc}")


def process_issues(trees: list[dict], repo: str, token: str, site_url: str) -> bool:
    repo_owner = repo.split("/")[0].lower()
    changed = False
    url = f"https://api.github.com/repos/{repo}/issues?state=open&per_page=100&sort=created&direction=asc"
    try:
        issues = gh_request("GET", url, token)
    except Exception as exc:
        print(f"GitHub Issues listelenemedi: {exc}")
        return False

    if not isinstance(issues, list):
        return False

    for issue in issues:
        if "pull_request" in issue:
            continue
        action = detect_action(issue)
        if not action:
            continue

        number = int(issue["number"])
        author = str((issue.get("user") or {}).get("login") or "").strip()
        payload = parse_issue_payload(issue.get("body") or "")

        if not payload:
            comment_and_close(
                repo,
                token,
                number,
                "Geçerli bir JSON verisi bulunamadı. Lütfen Jungle uygulaması üzerinden tekrar gönderin.",
                completed=False,
            )
            continue

        has_raw_pin = bool(str(payload.get("pin") or "").strip())

        if action == "plant":
            owner_name = str(payload.get("ownerName") or "").strip()
            if not owner_name or len(owner_name) > 60:
                comment_and_close(repo, token, number, "Ad soyad zorunludur (en fazla 60 karakter).", "jungle-tree", False, has_raw_pin)
                continue

            try:
                row = int(payload.get("row"))
                col = int(payload.get("col"))
            except (TypeError, ValueError):
                comment_and_close(repo, token, number, "Geçersiz koordinat.", "jungle-tree", False, has_raw_pin)
                continue

            if not (GRID_MIN <= row <= GRID_MAX and GRID_MIN <= col <= GRID_MAX):
                comment_and_close(repo, token, number, "Koordinat sınır dışında.", "jungle-tree", False, has_raw_pin)
                continue

            if any(t.get("row") == row and t.get("col") == col for t in trees):
                comment_and_close(repo, token, number, f"({col}, {row}) karesinde zaten bir ağaç bulunuyor.", "jungle-tree", False, has_raw_pin)
                continue

            website = sanitize_url(str(payload.get("website") or ""))
            if website is None:
                comment_and_close(repo, token, number, "Geçersiz web sitesi adresi.", "jungle-tree", False, has_raw_pin)
                continue

            email = str(payload.get("email") or "").strip()
            if email and (len(email) > 120 or not EMAIL_RE.match(email)):
                comment_and_close(repo, token, number, "Geçersiz e-posta adresi.", "jungle-tree", False, has_raw_pin)
                continue

            species = str(payload.get("species") or "pine").strip()
            if species not in VALID_SPECIES:
                species = "pine"

            raw_id = str(payload.get("id") or "").strip()
            tree_id = raw_id if SAFE_ID_RE.match(raw_id) and not any(t.get("id") == raw_id for t in trees) else str(uuid.uuid4())

            pin_hash = str(payload.get("pinHash") or "").strip()
            if pin_hash and not PIN_HASH_RE.match(pin_hash):
                pin_hash = ""

            planted_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
            record: dict = {
                "id": tree_id,
                "island": "meadow",
                "row": row,
                "col": col,
                "species": species,
                "ownerName": owner_name,
                "treeTitle": str(payload.get("treeTitle") or "").strip()[:40],
                "website": website,
                "email": email,
                "note": str(payload.get("note") or "").strip()[:140],
                "hasPin": bool(pin_hash),
                "plantedAt": planted_at,
                "githubAuthor": author,
            }
            if pin_hash:
                record["pinHash"] = pin_hash

            trees.append(record)
            changed = True

            rss_note = f"\n- **RSS Akışı:** {site_url.rstrip('/')}/rss.xml" if website else ""
            comment_and_close(
                repo,
                token,
                number,
                (
                    f"Fidanınız ormana eklendi ve yayına alındı!\n\n"
                    f"- **Ağaç:** {owner_name} ({col}, {row})\n"
                    f"- **Haritada Gör:** {site_url.rstrip('/')}/?tree={tree_id}"
                    f"{rss_note}"
                ),
                label="jungle-tree",
                completed=True,
                scrub_body=has_raw_pin,
            )

        elif action == "edit":
            tree_id = str(payload.get("id") or "").strip()
            target = next((t for t in trees if t.get("id") == tree_id), None)
            if not target:
                comment_and_close(repo, token, number, "Düzenlenecek ağaç bulunamadı.", "jungle-edit", False, has_raw_pin)
                continue

            stored_hash = str(target.get("pinHash") or "").strip()
            if not target.get("hasPin") or not stored_hash:
                comment_and_close(
                    repo,
                    token,
                    number,
                    "Yalnızca PIN tanımlı ağaçlar düzenlenebilir.",
                    "jungle-edit",
                    False,
                    has_raw_pin,
                )
                continue

            owner_login = str(target.get("githubAuthor") or "").lower()
            provided_pin = str(payload.get("pin") or "").strip()
            is_authorized = (
                (owner_login and author.lower() == owner_login)
                or author.lower() == repo_owner
                or verify_sha256_pin(provided_pin, stored_hash)
            )
            if not is_authorized:
                comment_and_close(
                    repo,
                    token,
                    number,
                    "Yetkisiz işlem: Bu ağacı yalnızca PIN sahibi düzenleyebilir.",
                    "jungle-edit",
                    False,
                    has_raw_pin,
                )
                continue

            owner_name = str(payload.get("ownerName") or "").strip()
            if not owner_name or len(owner_name) > 60:
                comment_and_close(repo, token, number, "Ad soyad zorunludur (en fazla 60 karakter).", "jungle-edit", False, has_raw_pin)
                continue

            website = sanitize_url(str(payload.get("website") or ""))
            if website is None:
                comment_and_close(repo, token, number, "Geçersiz web sitesi adresi.", "jungle-edit", False, has_raw_pin)
                continue

            email = str(payload.get("email") or "").strip()
            if email and (len(email) > 120 or not EMAIL_RE.match(email)):
                comment_and_close(repo, token, number, "Geçersiz e-posta adresi.", "jungle-edit", False, has_raw_pin)
                continue

            species = str(payload.get("species") or target.get("species") or "pine").strip()
            if species not in VALID_SPECIES:
                species = target.get("species") or "pine"

            new_pin_hash = str(payload.get("newPinHash") or "").strip()
            if new_pin_hash and PIN_HASH_RE.match(new_pin_hash):
                target["pinHash"] = new_pin_hash
                target["hasPin"] = True

            target["species"] = species
            target["ownerName"] = owner_name
            target["treeTitle"] = str(payload.get("treeTitle") or "").strip()[:40]
            target["website"] = website
            target["email"] = email
            target["note"] = str(payload.get("note") or "").strip()[:140]
            changed = True

            comment_and_close(
                repo,
                token,
                number,
                f"Ağaç güncellendi ve RSS yeniden oluşturuldu: {site_url.rstrip('/')}/?tree={tree_id}",
                label="jungle-edit",
                completed=True,
                scrub_body=has_raw_pin,
            )

        elif action == "delete":
            tree_id = str(payload.get("id") or "").strip()
            target = next((t for t in trees if t.get("id") == tree_id), None)
            if not target:
                comment_and_close(repo, token, number, "Silinecek ağaç bulunamadı.", "jungle-delete", False, has_raw_pin)
                continue

            stored_hash = str(target.get("pinHash") or "").strip()
            if not target.get("hasPin") or not stored_hash:
                comment_and_close(
                    repo,
                    token,
                    number,
                    "Yalnızca PIN tanımlı ağaçlar silinebilir.",
                    "jungle-delete",
                    False,
                    has_raw_pin,
                )
                continue

            owner_login = str(target.get("githubAuthor") or "").lower()
            provided_pin = str(payload.get("pin") or "").strip()
            is_authorized = (
                (owner_login and author.lower() == owner_login)
                or author.lower() == repo_owner
                or verify_sha256_pin(provided_pin, stored_hash)
            )
            if not is_authorized:
                comment_and_close(
                    repo,
                    token,
                    number,
                    "Yetkisiz işlem: Bu ağacı yalnızca PIN sahibi silebilir.",
                    "jungle-delete",
                    False,
                    has_raw_pin,
                )
                continue

            trees[:] = [t for t in trees if t.get("id") != tree_id]
            changed = True

            comment_and_close(
                repo,
                token,
                number,
                "PIN korumalı ağaç ormandan silindi ve RSS güncellendi.",
                label="jungle-delete",
                completed=True,
                scrub_body=has_raw_pin,
            )

    return changed


def main() -> None:
    repo = os.environ.get("GITHUB_REPOSITORY", "").strip()
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    site_url = os.environ.get("JUNGLE_SITE_URL", DEFAULT_SITE_URL).strip()

    _, trees = load_forest(DEFAULT_DATA_PATH)
    changed = False

    if pull_external_sources(trees):
        changed = True

    if repo and token:
        if process_issues(trees, repo, token, site_url):
            changed = True
    else:
        print("GITHUB_REPOSITORY veya GITHUB_TOKEN yok; yalnızca yerel RSS güncelleniyor.")

    if changed or not DEFAULT_DATA_PATH.is_file():
        save_forest(DEFAULT_DATA_PATH, trees)

    generate_rss_file(DEFAULT_DATA_PATH, DEFAULT_RSS_PATH, site_url)


if __name__ == "__main__":
    main()
