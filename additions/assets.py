"""Asset manifest, prefetch (pre-download) and status helpers.

The game only needs a handful of remote files (the big .br bundles plus a couple
of small extras). This module knows about them so the server can pre-download
("warm") everything once and afterwards serve it fully from local disk — no
original game files or manual downloads required.
"""
import os
import time
from typing import Callable, Iterable, Optional

import httpx

DEFAULT_VCSKY_URL = "https://cdn.dos.zone/vcsky/"
DEFAULT_VCBR_URL = "https://br.cdn.dos.zone/vcsky/"

# Files the game downloads at runtime. (relative dir, filename, approximate size)
ASSET_FILES = [
    ("vcbr", "vc-sky-en-v6.data.br", 130 * 1024 * 1024),
    ("vcbr", "vc-sky-en-v6.wasm.br", 12 * 1024 * 1024),
    ("vcbr", "vc-sky-ru-v6.data.br", 130 * 1024 * 1024),
    ("vcbr", "vc-sky-ru-v6.wasm.br", 12 * 1024 * 1024),
    ("vcsky", "sha256sums.txt", 4 * 1024),
    ("vcsky", "wasted.png", 256 * 1024),
]


def asset_url(folder: str, name: str, vcsky_url: str = DEFAULT_VCSKY_URL, vcbr_url: str = DEFAULT_VCBR_URL) -> str:
    base = vcbr_url if folder == "vcbr" else vcsky_url
    return base.rstrip("/") + "/" + name


def local_path(folder: str, name: str, root: str = ".") -> str:
    return os.path.join(root, folder, name)


def assets_status(root: str = ".") -> dict:
    """Return which known assets are already downloaded and how big they are."""
    files = []
    total = 0
    ready = 0
    for folder, name, approx in ASSET_FILES:
        path = local_path(folder, name, root)
        exists = os.path.isfile(path)
        size = os.path.getsize(path) if exists else 0
        total += size if exists else approx
        if exists:
            ready += 1
        files.append({
            "path": f"{folder}/{name}",
            "exists": exists,
            "size": size,
            "approxSize": approx,
        })
    return {
        "files": files,
        "readyFiles": ready,
        "totalFiles": len(ASSET_FILES),
        "totalBytes": total,
        "allReady": ready == len(ASSET_FILES),
    }


def missing_assets(root: str = ".", langs: Optional[Iterable[str]] = None) -> list:
    """List of (folder, name, approx) tuples for files not present on disk yet."""
    out = []
    for folder, name, approx in ASSET_FILES:
        if langs and folder == "vcbr":
            if not any(f"-{lang}-" in name for lang in langs):
                continue
        if not os.path.isfile(local_path(folder, name, root)):
            out.append((folder, name, approx))
    return out


async def prefetch_assets(
    vcsky_url: str = DEFAULT_VCSKY_URL,
    vcbr_url: str = DEFAULT_VCBR_URL,
    root: str = ".",
    langs: Optional[Iterable[str]] = None,
    progress: Optional[Callable[[str, int, int], None]] = None,
    only_missing: bool = True,
) -> dict:
    """Download the known game assets into ./vcsky and ./vcbr.

    Already-present files are skipped (unless only_missing is False). The files
    land in the same folders the cache mode uses, so the server serves them
    locally afterwards.
    """
    todo = (
        missing_assets(root, langs)
        if only_missing
        else [(f, n, a) for f, n, a in ASSET_FILES if (not langs or f != "vcbr" or any(f"-{l}-" in n for l in langs))]
    )
    downloaded = []
    failed = []

    async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, read=None), follow_redirects=True) as client:
        for folder, name, approx in todo:
            url = asset_url(folder, name, vcsky_url, vcbr_url)
            dest = local_path(folder, name, root)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            tmp = dest + ".part"
            try:
                if progress:
                    progress(f"{folder}/{name}", 0, approx)
                async with client.stream("GET", url) as r:
                    if r.status_code != 200:
                        failed.append({"path": f"{folder}/{name}", "error": f"HTTP {r.status_code}"})
                        continue
                    total = int(r.headers.get("content-length") or approx)
                    done = 0
                    with open(tmp, "wb") as f:
                        async for chunk in r.aiter_bytes(1024 * 256):
                            f.write(chunk)
                            done += len(chunk)
                            if progress:
                                progress(f"{folder}/{name}", done, total)
                os.replace(tmp, dest)
                downloaded.append({"path": f"{folder}/{name}", "size": os.path.getsize(dest)})
            except Exception as e:  # network errors etc.
                if os.path.exists(tmp):
                    try:
                        os.remove(tmp)
                    except OSError:
                        pass
                failed.append({"path": f"{folder}/{name}", "error": str(e)})
            if progress:
                progress(f"{folder}/{name}", -1, -1)

    return {
        "downloaded": downloaded,
        "failed": failed,
        "status": assets_status(root),
        "finishedAt": int(time.time()),
    }
