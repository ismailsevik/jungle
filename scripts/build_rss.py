#!/usr/bin/env python3
"""
Jungle — Web Ormanı
Generates rss.xml from data/trees.json for GitHub Pages deployment.
Only trees with a valid website/blog URL are included, sorted newest first.
"""

from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape as xml_escape
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DATA_PATH = BASE_DIR / "data" / "trees.json"
DEFAULT_RSS_PATH = BASE_DIR / "rss.xml"
DEFAULT_SITE_URL = os.environ.get("JUNGLE_SITE_URL", "https://ismailsevik.github.io/jungle")

SPECIES_LABELS = {
    "pine": "Çam",
    "sakura": "Kiraz Çiçeği",
    "oak": "Meşe",
    "maple": "Akçaağaç",
    "cypress": "Servi",
    "palm": "Palmiye",
    "willow": "Söğüt",
    "cactus": "Çöl Fidanı",
    "bamboo": "Bambu",
    "olive": "Zeytin",
    "baobab": "Baobab",
    "ginkgo": "Ginkgo",
    "campfire": "Kamp Ateşi",
    "lantern": "Taş Fener",
    "signpost": "Tabela",
    "pond": "Gölet",
}


def parse_iso_dt(raw: str) -> datetime:
    try:
        dt = datetime.fromisoformat(str(raw or "").replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return datetime.now(timezone.utc)


def build_rss_xml(trees: list[dict], site_url: str, build_time: datetime | None = None) -> str:
    base = site_url.rstrip("/")
    feed_url = f"{base}/rss.xml"

    web_trees = [
        t for t in trees
        if isinstance(t, dict) and str(t.get("website") or "").strip().lower().startswith(("http://", "https://"))
    ]
    web_trees.sort(key=lambda t: parse_iso_dt(t.get("plantedAt", "")), reverse=True)

    if build_time is None:
        if web_trees:
            build_time = parse_iso_dt(web_trees[0].get("plantedAt", ""))
        else:
            build_time = datetime.now(timezone.utc)
    last_build = format_datetime(build_time.astimezone(timezone.utc), usegmt=True)

    items: list[str] = []
    for t in web_trees[:200]:
        website = str(t.get("website") or "").strip()
        owner = str(t.get("ownerName") or "İsimsiz").strip()
        title_part = str(t.get("treeTitle") or "").strip()
        domain = (urlparse(website).hostname or website).replace("www.", "")
        item_title = f"{title_part} — {owner}" if title_part else f"{owner} ({domain})"
        species_label = SPECIES_LABELS.get(str(t.get("species") or "pine"), "Ağaç")
        note = str(t.get("note") or "").strip()
        tree_id = str(t.get("id") or "").strip()
        row = t.get("row", 0)
        col = t.get("col", 0)
        tree_link = f"{base}/?tree={tree_id}"

        desc_parts = [f"{owner} · {species_label} ({col}, {row})"]
        if note:
            desc_parts.append(note)
        desc_parts.append(f"Site: {website}")
        desc_parts.append(f"Ormanda gör: {tree_link}")
        desc = " | ".join(desc_parts)

        pub_date = format_datetime(parse_iso_dt(t.get("plantedAt", "")), usegmt=True)
        guid = f"jungle:{tree_id}"

        items.append(
            "    <item>\n"
            f"      <title>{xml_escape(item_title)}</title>\n"
            f"      <link>{xml_escape(website)}</link>\n"
            f"      <guid isPermaLink=\"false\">{xml_escape(guid)}</guid>\n"
            f"      <pubDate>{xml_escape(pub_date)}</pubDate>\n"
            f"      <category>{xml_escape(species_label)}</category>\n"
            f"      <description>{xml_escape(desc)}</description>\n"
            "    </item>"
        )

    items_xml = ("\n" + "\n".join(items) + "\n") if items else "\n"
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        "    <title>Jungle — Web Ormanı</title>\n"
        f"    <link>{xml_escape(base + '/')}</link>\n"
        "    <description>Jungle Web Ormanı'na eklenen en yeni blog ve web siteleri.</description>\n"
        "    <language>tr</language>\n"
        f"    <lastBuildDate>{xml_escape(last_build)}</lastBuildDate>\n"
        "    <ttl>15</ttl>\n"
        f'    <atom:link href="{xml_escape(feed_url)}" rel="self" type="application/rss+xml" />'
        f"{items_xml}"
        "  </channel>\n"
        "</rss>\n"
    )


def generate_rss_file(
    data_path: Path = DEFAULT_DATA_PATH,
    rss_path: Path = DEFAULT_RSS_PATH,
    site_url: str = DEFAULT_SITE_URL,
) -> int:
    trees: list[dict] = []
    build_time: datetime | None = None
    if data_path.is_file():
        payload = json.loads(data_path.read_text(encoding="utf-8"))
        if isinstance(payload, dict):
            trees = payload.get("trees") or []
            if payload.get("updatedAt") and not trees:
                build_time = parse_iso_dt(payload["updatedAt"])
        elif isinstance(payload, list):
            trees = payload

    xml_text = build_rss_xml(trees, site_url, build_time=build_time)
    rss_path.write_text(xml_text, encoding="utf-8")
    count = sum(1 for t in trees if str(t.get("website") or "").strip().lower().startswith(("http://", "https://")))
    print(f"RSS oluşturuldu: {rss_path} ({count} site)")
    return count


def main() -> None:
    parser = argparse.ArgumentParser(description="Jungle rss.xml üreteci")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH)
    parser.add_argument("--output", type=Path, default=DEFAULT_RSS_PATH)
    parser.add_argument("--site-url", default=DEFAULT_SITE_URL)
    args = parser.parse_args()
    generate_rss_file(args.data, args.output, args.site_url)


if __name__ == "__main__":
    main()
