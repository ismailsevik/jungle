#!/usr/bin/env python3
"""
Syncs project files from /root/Jungle to /sdcard/Jungle on the phone.
Copies new or modified files and removes stale files no longer present in source.
"""

from __future__ import annotations

import hashlib
import shutil
import sys
from pathlib import Path

SOURCE_DIR = Path("/root/Jungle")
TARGET_DIR = Path("/sdcard/Jungle")

EXCLUDED_NAMES = {
    ".git",
    ".agents",
    "AGENTS.md",
    "__pycache__",
    ".DS_Store",
    "jungle.db",
    "jungle.db-journal",
}
EXCLUDED_SUFFIXES = {".pyc", ".pyo", ".tmp"}


def is_excluded(rel_path: Path) -> bool:
    for part in rel_path.parts:
        if part in EXCLUDED_NAMES:
            return True
    if rel_path.suffix in EXCLUDED_SUFFIXES:
        return True
    return False


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def sync() -> int:
    if not SOURCE_DIR.is_dir():
        print(f"Hata: Kaynak klasör bulunamadı: {SOURCE_DIR}", file=sys.stderr)
        return 1

    TARGET_DIR.mkdir(parents=True, exist_ok=True)

    copied: list[str] = []
    unchanged: list[str] = []
    removed: list[str] = []

    source_files: set[Path] = set()
    for src in sorted(SOURCE_DIR.rglob("*")):
        rel = src.relative_to(SOURCE_DIR)
        if is_excluded(rel):
            continue
        if src.is_dir():
            (TARGET_DIR / rel).mkdir(parents=True, exist_ok=True)
            continue
        if not src.is_file():
            continue

        source_files.add(rel)
        dst = TARGET_DIR / rel
        dst.parent.mkdir(parents=True, exist_ok=True)

        if dst.is_file() and dst.stat().st_size == src.stat().st_size and file_sha256(dst) == file_sha256(src):
            unchanged.append(str(rel))
        else:
            shutil.copy2(src, dst)
            copied.append(str(rel))

    # Remove stale files in target that are no longer in source
    for dst in sorted(TARGET_DIR.rglob("*"), reverse=True):
        rel = dst.relative_to(TARGET_DIR)
        if is_excluded(rel):
            continue
        if dst.is_file() and rel not in source_files:
            dst.unlink()
            removed.append(str(rel))
        elif dst.is_dir():
            try:
                dst.rmdir()
            except OSError:
                pass

    print(f"Eşitleme tamamlandı: {SOURCE_DIR} -> {TARGET_DIR}")
    print(f"  Kopyalanan/Güncellenen ({len(copied)}): {', '.join(copied) if copied else '-'}")
    print(f"  Değişmeyen ({len(unchanged)}): {', '.join(unchanged) if unchanged else '-'}")
    if removed:
        print(f"  Silinen ({len(removed)}): {', '.join(removed)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(sync())
