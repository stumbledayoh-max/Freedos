#!/usr/bin/env python3
"""Pre-download ("pré-baixar") the game assets so nothing has to be added manually.

Usage:
    python prefetch.py            # download everything (en + ru)
    python prefetch.py --lang en  # english bundle only
    python prefetch.py --status   # just show what is already downloaded

The files are saved into ./vcsky/ and ./vcbr/ — the same folders the server
uses in cache mode, so after this the game runs from local files (or even
fully offline).
"""
import argparse
import asyncio
import sys

from additions.assets import ASSET_FILES, assets_status, prefetch_assets


def human(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.1f} {unit}" if unit != "B" else f"{n} B"
        n /= 1024
    return f"{n} B"


def main() -> int:
    parser = argparse.ArgumentParser(description="Pre-download reVCDOS game assets")
    parser.add_argument("--lang", choices=["en", "ru", "all"], default="all", help="which language bundle to download")
    parser.add_argument("--status", action="store_true", help="show download status and exit")
    parser.add_argument("--vcsky_url", default=None, help="override vcsky base URL")
    parser.add_argument("--vcbr_url", default=None, help="override vcbr base URL")
    args = parser.parse_args()

    status = assets_status()
    print("=== reVCDOS asset status ===")
    for f in status["files"]:
        mark = "OK " if f["exists"] else "  -"
        size = f["size"] if f["exists"] else f["approxSize"]
        print(f"  [{mark}] {f['path']:<28} {human(size):>10}" + ("" if f["exists"] else "  (will download)"))
    print(f"  ready: {status['readyFiles']}/{status['totalFiles']}")

    if args.status:
        return 0

    if status["allReady"]:
        print("\nAll assets already downloaded — nothing to do.")
        return 0

    langs = None if args.lang == "all" else [args.lang]
    kwargs = {}
    if args.vcsky_url:
        kwargs["vcsky_url"] = args.vcsky_url
    if args.vcbr_url:
        kwargs["vcbr_url"] = args.vcbr_url

    last = {}

    def progress(path, done, total):
        if done < 0:
            print(f"  done: {path} ({human(last.get(path, 0))})")
            return
        last[path] = done
        pct = (done / total * 100) if total else 0
        print(f"\r  downloading {path}: {human(done)} / {human(total)} ({pct:.0f}%)   ", end="", flush=True)

    print("\nDownloading assets (this happens once — afterwards everything is local)...")
    result = asyncio.run(prefetch_assets(langs=langs, progress=progress, **kwargs))
    print()

    for d in result["downloaded"]:
        print(f"  saved: {d['path']} ({human(d['size'])})")
    for f in result["failed"]:
        print(f"  FAILED: {f['path']}: {f['error']}")

    if result["failed"]:
        print("\nSome files failed — run again to retry (already-downloaded files are kept).")
        return 1
    print("\nAll assets downloaded. Start the server and play — no original game files needed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
