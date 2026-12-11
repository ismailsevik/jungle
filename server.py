#!/usr/bin/env python3
"""
Jungle — Web Ormanı
Zero-dependency Python HTTP + SQLite server.

Features:
  - 3 themed 10x10 forest islands (300 total plots)
  - Optional salted PBKDF2-SHA256 PIN protection per tree for editing/deleting
  - Automatic SQLite schema migration from v1 (8x8 single-island)
  - CORS & environment variable support for cloud deployment (Docker / Render / Fly.io)

Usage:
    python3 server.py [--host 0.0.0.0] [--port 8080]
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("JUNGLE_DB_PATH", str(BASE_DIR / "jungle.db")))
CORS_ORIGIN = os.environ.get("CORS_ORIGIN", "*")

GRID_MIN = -1_000_000
GRID_MAX = 1_000_000
ROOM_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,23}$")
DEFAULT_ISLAND = "meadow"


def normalize_room(raw: object) -> str | None:
    slug = str(raw or "").strip().lower()
    if not slug or slug in ("main", "ana", "default"):
        return DEFAULT_ISLAND
    if not ROOM_RE.match(slug):
        return None
    return slug
VALID_SPECIES = {
    "pine", "sakura", "oak", "maple", "cypress", "palm",
    "willow", "cactus", "bamboo", "olive", "baobab", "ginkgo",
    "campfire", "lantern", "signpost", "pond",
}
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
PBKDF2_ITERATIONS = 120_000

STATIC_FILES = {
    "/": "index.html",
    "/index.html": "index.html",
    "/styles.css": "styles.css",
    "/trees.js": "trees.js",
    "/qr.js": "qr.js",
    "/config.js": "config.js",
    "/app.js": "app.js",
    "/favicon.svg": "favicon.svg",
    "/manifest.webmanifest": "manifest.webmanifest",
}


def get_db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_pin(pin: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", pin.encode("utf-8"), bytes.fromhex(salt), PBKDF2_ITERATIONS
    ).hex()
    return f"pbkdf2_sha256${salt}${digest}"


def verify_pin(pin: str, stored_hash: str) -> bool:
    if not stored_hash:
        return True
    if not pin:
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "pbkdf2_sha256":
        return False
    _, salt, expected = parts
    try:
        actual = hashlib.pbkdf2_hmac(
            "sha256", pin.encode("utf-8"), bytes.fromhex(salt), PBKDF2_ITERATIONS
        ).hex()
    except ValueError:
        return False
    return hmac.compare_digest(actual, expected)


def normalize_pin(raw: object) -> tuple[str, str | None]:
    pin = str(raw or "").strip()
    if not pin:
        return "", None
    if len(pin) < 4 or len(pin) > 16:
        return "", "PIN kodu 4 ile 16 karakter arasında olmalıdır."
    return pin, None


def init_db() -> None:
    with get_db() as conn:
        table_exists = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='trees'"
        ).fetchone()

        if table_exists:
            cols = {
                row["name"] for row in conn.execute("PRAGMA table_info(trees)").fetchall()
            }
            if "island" not in cols or "pin_hash" not in cols:
                # Migrate legacy v1 table (UNIQUE(row, col)) to v2 (UNIQUE(island, row, col) + pin_hash)
                conn.execute("ALTER TABLE trees RENAME TO trees_v1_backup")
                _create_v2_table(conn)
                conn.execute(
                    """
                    INSERT INTO trees (
                        id, island, row, col, species, owner_name,
                        tree_title, website, email, note, pin_hash, planted_at
                    )
                    SELECT
                        id, 'meadow', row, col, species, owner_name,
                        tree_title, website, email, note, '', planted_at
                    FROM trees_v1_backup
                    """
                )
                conn.execute("DROP TABLE trees_v1_backup")
        else:
            _create_v2_table(conn)

        count = conn.execute("SELECT COUNT(*) FROM trees").fetchone()[0]
        if count == 0:
            now = datetime.now(timezone.utc)
            seeds = [
                (
                    "seed-1",
                    "meadow",
                    2,
                    3,
                    "pine",
                    "Deniz Kaya",
                    "Kuzey Çamı",
                    "https://denizkaya.dev",
                    "deniz@denizkaya.dev",
                    "Açık kaynak araçlar ve sade arayüzler.",
                    "",
                    (now - timedelta(days=12)).isoformat(),
                ),
                (
                    "seed-2",
                    "meadow",
                    4,
                    6,
                    "oak",
                    "Mert Aydın",
                    "Bilge Meşe",
                    "https://mertaydin.net",
                    "mert@mertaydin.net",
                    "Bağımsız oyun geliştiricisi.",
                    "",
                    (now - timedelta(days=4)).isoformat(),
                ),
                (
                    "seed-3",
                    "meadow",
                    6,
                    2,
                    "willow",
                    "Caner Öz",
                    "Gölge Söğüt",
                    "https://caneroz.io",
                    "caner@caneroz.io",
                    "Veri görselleştirme ve haritalar.",
                    "",
                    (now - timedelta(days=20)).isoformat(),
                ),
                (
                    "seed-4",
                    "meadow",
                    2,
                    7,
                    "cypress",
                    "Emre Yıldız",
                    "Akdeniz Servisi",
                    "https://emreyildiz.me",
                    "emre@emreyildiz.me",
                    "Minimalist bloglar ve tipografi.",
                    "",
                    (now - timedelta(hours=10)).isoformat(),
                ),
                (
                    "seed-5",
                    "meadow",
                    3,
                    5,
                    "sakura",
                    "Elif Demir",
                    "Bahar Fidanı",
                    "https://elifdesign.studio",
                    "merhaba@elifdesign.studio",
                    "İllüstrasyon ve dijital ürünler.",
                    "",
                    (now - timedelta(days=6)).isoformat(),
                ),
                (
                    "seed-6",
                    "meadow",
                    5,
                    4,
                    "maple",
                    "Selin Arslan",
                    "Sonbahar Yaprağı",
                    "https://selinarslan.blog",
                    "selin@selinarslan.blog",
                    "Kitap notları ve fotoğrafçılık.",
                    "",
                    (now - timedelta(hours=6)).isoformat(),
                ),
                (
                    "seed-7",
                    "meadow",
                    7,
                    6,
                    "palm",
                    "Zeynep Koç",
                    "Ege Palmiyesi",
                    "https://zeynepkoc.art",
                    "zeynep@zeynepkoc.art",
                    "Seramik ve dijital sanat atölyesi.",
                    "",
                    (now - timedelta(minutes=45)).isoformat(),
                ),
                (
                    "seed-8",
                    "meadow",
                    6,
                    7,
                    "campfire",
                    "Orman Kampı",
                    "Kamp Ateşi",
                    "",
                    "",
                    "Gece sohbetleri ve sıcak ateş.",
                    "",
                    (now - timedelta(days=2)).isoformat(),
                ),
            ]
            conn.executemany(
                """
                INSERT INTO trees (
                    id, island, row, col, species, owner_name,
                    tree_title, website, email, note, pin_hash, planted_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seeds,
            )


def _create_v2_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS trees (
            id TEXT PRIMARY KEY,
            island TEXT NOT NULL DEFAULT 'meadow',
            row INTEGER NOT NULL,
            col INTEGER NOT NULL,
            species TEXT NOT NULL,
            owner_name TEXT NOT NULL,
            tree_title TEXT NOT NULL DEFAULT '',
            website TEXT NOT NULL DEFAULT '',
            email TEXT NOT NULL DEFAULT '',
            note TEXT NOT NULL DEFAULT '',
            pin_hash TEXT NOT NULL DEFAULT '',
            planted_at TEXT NOT NULL,
            UNIQUE(island, row, col)
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_trees_island ON trees (island)"
    )


def row_to_dict(r: sqlite3.Row) -> dict:
    return {
        "id": r["id"],
        "island": r["island"] or DEFAULT_ISLAND,
        "row": r["row"],
        "col": r["col"],
        "species": r["species"],
        "ownerName": r["owner_name"],
        "treeTitle": r["tree_title"],
        "website": r["website"],
        "email": r["email"],
        "note": r["note"],
        "hasPin": bool(r["pin_hash"]),
        "plantedAt": r["planted_at"],
    }


def sanitize_url(raw: str) -> str | None:
    trimmed = (raw or "").strip()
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
    return candidate


def validate_payload(data: dict, require_coords: bool = True) -> tuple[dict | None, str | None]:
    if not isinstance(data, dict):
        return None, "Geçersiz JSON verisi."

    owner_name = str(data.get("ownerName", "")).strip()
    if not owner_name or len(owner_name) > 60:
        return None, "Ad soyad zorunludur (en fazla 60 karakter)."

    species = str(data.get("species", "pine")).strip()
    if species not in VALID_SPECIES:
        species = "pine"

    website = sanitize_url(str(data.get("website", "")))
    if website is None or len(website) > 200:
        return None, "Geçerli bir web sitesi adresi girin."

    email = str(data.get("email", "")).strip()
    if email and (len(email) > 120 or not EMAIL_RE.match(email)):
        return None, "Geçerli bir e-posta adresi girin."

    tree_title = str(data.get("treeTitle", "")).strip()[:40]
    note = str(data.get("note", "")).strip()[:180]

    cleaned = {
        "species": species,
        "ownerName": owner_name,
        "treeTitle": tree_title,
        "website": website,
        "email": email,
        "note": note,
    }

    if require_coords:
        island = normalize_room(data.get("room") or data.get("island"))
        if island is None:
            return None, "Oda adı geçersiz (küçük harf, rakam ve tire)."
        try:
            row = int(data.get("row"))
            col = int(data.get("col"))
        except (TypeError, ValueError):
            return None, "Geçersiz alan koordinatı."
        if not (GRID_MIN <= row <= GRID_MAX and GRID_MIN <= col <= GRID_MAX):
            return None, "Alan koordinatı geçersiz aralıkta."
        pin, pin_err = normalize_pin(data.get("pin"))
        if pin_err:
            return None, pin_err
        cleaned["island"] = island
        cleaned["row"] = row
        cleaned["col"] = col
        cleaned["pin"] = pin
    else:
        if "newPin" in data and str(data.get("newPin") or "").strip():
            new_pin, pin_err = normalize_pin(data.get("newPin"))
            if pin_err:
                return None, pin_err
            cleaned["newPin"] = new_pin

    return cleaned, None


class JungleHandler(BaseHTTPRequestHandler):
    server_version = "JungleForest/2.0"

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Tree-Pin")

    def _send_json(self, payload: dict, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self, allow_empty: bool = False) -> dict | None:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0 and allow_empty:
            return {}
        if length <= 0 or length > 65536:
            return None
        body = self.rfile.read(length)
        try:
            parsed = json.loads(body.decode("utf-8"))
            return parsed if isinstance(parsed, dict) else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def _extract_pin(self, body: dict | None = None) -> str:
        header_pin = (self.headers.get("X-Tree-Pin") or "").strip()
        if header_pin:
            return header_pin
        if isinstance(body, dict):
            return str(body.get("pin") or "").strip()
        return ""

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            with get_db() as conn:
                total = conn.execute("SELECT COUNT(*) FROM trees").fetchone()[0]
            self._send_json(
                {
                    "status": "ok",
                    "version": "3.2",
                    "infinite": True,
                    "treeCount": total,
                }
            )
            return

        if path == "/api/trees":
            qs = parse_qs(parsed.query)
            raw_room = (qs.get("room") or qs.get("island") or [""])[0].strip()
            room_slug = normalize_room(raw_room) if raw_room else DEFAULT_ISLAND
            if room_slug is None:
                self._send_json({"error": "Geçersiz oda adı."}, HTTPStatus.BAD_REQUEST)
                return
            with get_db() as conn:
                rows = conn.execute(
                    "SELECT * FROM trees WHERE island = ? ORDER BY planted_at ASC",
                    (room_slug,),
                ).fetchall()
            self._send_json({"room": room_slug, "trees": [row_to_dict(r) for r in rows]})
            return

        if path in STATIC_FILES:
            file_path = BASE_DIR / STATIC_FILES[path]
            if not file_path.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            content = file_path.read_bytes()
            mime, _ = mimetypes.guess_type(str(file_path))
            self.send_response(HTTPStatus.OK)
            self._send_cors_headers()
            self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return

        self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:
        path = urlparse(self.path).path

        # PIN verification endpoint: POST /api/trees/<id>/verify-pin
        if path.startswith("/api/trees/") and path.endswith("/verify-pin"):
            tree_id = path[len("/api/trees/") : -len("/verify-pin")].strip("/")
            if not tree_id:
                self._send_json({"error": "Geçersiz ağaç kimliği."}, HTTPStatus.BAD_REQUEST)
                return
            data = self._read_json(allow_empty=True)
            provided_pin = self._extract_pin(data)
            with get_db() as conn:
                row = conn.execute("SELECT pin_hash FROM trees WHERE id = ?", (tree_id,)).fetchone()
            if not row:
                self._send_json({"error": "Ağaç bulunamadı."}, HTTPStatus.NOT_FOUND)
                return
            if not verify_pin(provided_pin, row["pin_hash"]):
                self._send_json({"error": "PIN kodu hatalı. Tekrar deneyin."}, HTTPStatus.FORBIDDEN)
                return
            self._send_json({"ok": True})
            return

        if path != "/api/trees":
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        data = self._read_json()
        cleaned, err = validate_payload(data, require_coords=True)
        if err:
            self._send_json({"error": err}, HTTPStatus.BAD_REQUEST)
            return

        tree_id = str(data.get("id") or "").strip()[:64] or str(uuid.uuid4())
        planted_at = datetime.now(timezone.utc).isoformat()
        pin_hash = hash_pin(cleaned["pin"]) if cleaned.get("pin") else ""

        try:
            with get_db() as conn:
                conn.execute(
                    """
                    INSERT INTO trees (
                        id, island, row, col, species, owner_name,
                        tree_title, website, email, note, pin_hash, planted_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        tree_id,
                        cleaned["island"],
                        cleaned["row"],
                        cleaned["col"],
                        cleaned["species"],
                        cleaned["ownerName"],
                        cleaned["treeTitle"],
                        cleaned["website"],
                        cleaned["email"],
                        cleaned["note"],
                        pin_hash,
                        planted_at,
                    ),
                )
                created = conn.execute("SELECT * FROM trees WHERE id = ?", (tree_id,)).fetchone()
        except sqlite3.IntegrityError:
            self._send_json({"error": "Bu alanda zaten bir ağaç bulunuyor."}, HTTPStatus.CONFLICT)
            return

        self._send_json({"tree": row_to_dict(created)}, HTTPStatus.CREATED)

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if not path.startswith("/api/trees/"):
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        tree_id = path[len("/api/trees/") :].strip()
        if not tree_id:
            self.send_error(HTTPStatus.BAD_REQUEST)
            return

        data = self._read_json()
        cleaned, err = validate_payload(data, require_coords=False)
        if err:
            self._send_json({"error": err}, HTTPStatus.BAD_REQUEST)
            return

        provided_pin = self._extract_pin(data)

        with get_db() as conn:
            existing = conn.execute("SELECT * FROM trees WHERE id = ?", (tree_id,)).fetchone()
            if not existing:
                self._send_json({"error": "Ağaç bulunamadı."}, HTTPStatus.NOT_FOUND)
                return

            if existing["pin_hash"] and not verify_pin(provided_pin, existing["pin_hash"]):
                self._send_json(
                    {"error": "Bu ağaç PIN korumalıdır. Düzenlemek için doğru PIN kodunu girin."},
                    HTTPStatus.FORBIDDEN,
                )
                return

            next_pin_hash = existing["pin_hash"]
            if cleaned.get("newPin"):
                next_pin_hash = hash_pin(cleaned["newPin"])

            conn.execute(
                """
                UPDATE trees
                SET species = ?, owner_name = ?, tree_title = ?, website = ?, email = ?, note = ?, pin_hash = ?
                WHERE id = ?
                """,
                (
                    cleaned["species"],
                    cleaned["ownerName"],
                    cleaned["treeTitle"],
                    cleaned["website"],
                    cleaned["email"],
                    cleaned["note"],
                    next_pin_hash,
                    tree_id,
                ),
            )
            updated = conn.execute("SELECT * FROM trees WHERE id = ?", (tree_id,)).fetchone()

        self._send_json({"tree": row_to_dict(updated)})

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path
        if not path.startswith("/api/trees/"):
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        tree_id = path[len("/api/trees/") :].strip()
        data = self._read_json(allow_empty=True)
        provided_pin = self._extract_pin(data)

        with get_db() as conn:
            existing = conn.execute("SELECT id, pin_hash FROM trees WHERE id = ?", (tree_id,)).fetchone()
            if not existing:
                self._send_json({"error": "Ağaç bulunamadı."}, HTTPStatus.NOT_FOUND)
                return

            if existing["pin_hash"] and not verify_pin(provided_pin, existing["pin_hash"]):
                self._send_json(
                    {"error": "Bu ağaç PIN korumalıdır. Silmek için doğru PIN kodunu girin."},
                    HTTPStatus.FORBIDDEN,
                )
                return

            conn.execute("DELETE FROM trees WHERE id = ?", (tree_id,))

        self._send_json({"deleted": tree_id})


def main() -> None:
    default_host = os.environ.get("HOST", "0.0.0.0")
    default_port = int(os.environ.get("PORT", "8080"))

    parser = argparse.ArgumentParser(description="Jungle — Web Ormanı sunucusu")
    parser.add_argument("--host", default=default_host, help=f"Dinlenecek IP adresi (varsayılan: {default_host})")
    parser.add_argument("--port", type=int, default=default_port, help=f"Port numarası (varsayılan: {default_port})")
    args = parser.parse_args()

    init_db()
    server = ThreadingHTTPServer((args.host, args.port), JungleHandler)
    print(f"🌱 Jungle Web Ormanı v2.0 çalışıyor: http://localhost:{args.port} (DB: {DB_PATH})", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nSunucu kapatıldı.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
