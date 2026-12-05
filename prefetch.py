#!/usr/bin/env python3
"""Pre-download ("pré-baixar") os arquivos do jogo — nada de colocar o jogo original.

Por padrão baixa o pacote completo `revcdos.bin` (todos os assets do jogo +
motor), que o servidor detecta e usa automaticamente. Depois disso o jogo roda
100% local (até offline).

Uso:
    python prefetch.py              # baixa revcdos.bin (~1 GB, uma vez só)
    python prefetch.py --status     # mostra o que já foi baixado
    python prefetch.py --url URL    # usa outro endereço para o pacote
    python prefetch.py --cdn        # modo antigo: baixa arquivo por arquivo do CDN
                                    # (o CDN do dos.zone está morto desde 2026)

Os arquivos ficam em ./revcdos.bin, ./vcsky/ e ./vcbr/ — todos ignorados pelo git.
"""
import argparse
import asyncio
import os
import sys

from additions.assets import ASSET_FILES, assets_status, prefetch_assets

DEFAULT_ARCHIVE_URL = "https://folder.morgen.qzz.io/revcdos.bin"
ARCHIVE = "revcdos.bin"


def human(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.1f} {unit}" if unit != "B" else f"{n} B"
        n /= 1024
    return f"{n} B"


def show_status() -> bool:
    """Print what is downloaded. Returns True if the game can run locally."""
    print("=== reVCDOS status dos arquivos ===")
    have_archive = os.path.isfile(ARCHIVE)
    if have_archive:
        print(f"  [OK ] {ARCHIVE:<28} {human(os.path.getsize(ARCHIVE)):>10}  (pacote completo)")
    else:
        print(f"  [  -] {ARCHIVE:<28} {'~1 GB':>10}  (será baixado)")

    status = assets_status()
    for f in status["files"]:
        mark = "OK " if f["exists"] else "  -"
        size = f["size"] if f["exists"] else f["approxSize"]
        print(f"  [{mark}] {f['path']:<28} {human(size):>10}")
    ready = have_archive or status["allReady"]
    print(f"  pronto: {'sim' if ready else 'não'}")
    return have_archive or any(f["exists"] for f in status["files"])


def download_archive(url: str) -> int:
    import urllib.request

    tmp = ARCHIVE + ".part"
    existing = os.path.getsize(tmp) if os.path.isfile(tmp) else 0
    if os.path.isfile(ARCHIVE):
        print(f"{ARCHIVE} já existe ({human(os.path.getsize(ARCHIVE))}) — nada a fazer.")
        return 0

    print(f"Baixando {url}")
    print("(o download é retomado se for interrompido — é só rodar de novo)")
    req = urllib.request.Request(url, headers={"User-Agent": "revcdos-prefetch"})
    if existing > 0:
        req.add_header("Range", f"bytes={existing}-")
        print(f"  retomando a partir de {human(existing)}...")

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            total = resp.headers.get("content-length")
            total_n = int(total) + existing if total else 0
            mode = "ab" if existing > 0 and resp.status == 206 else "wb"
            if mode == "wb":
                existing = 0
            done = existing
            last_print = 0.0
            with open(tmp, mode) as f:
                while True:
                    chunk = resp.read(1024 * 256)
                    if not chunk:
                        break
                    f.write(chunk)
                    done += len(chunk)
                    if done - last_print > 5 * 1024 * 1024:
                        last_print = done
                        pct = f" ({done / total_n * 100:.1f}%)" if total_n else ""
                        print(f"  {human(done)}{pct}", flush=True)
    except Exception as e:
        print(f"\nDownload interrompido: {e}", file=sys.stderr)
        print("Rode novamente para continuar de onde parou.", file=sys.stderr)
        return 1

    os.replace(tmp, ARCHIVE)
    print(f"Pronto: {ARCHIVE} ({human(os.path.getsize(ARCHIVE))})")
    print("O servidor vai usar esse pacote automaticamente — é só rodar 'python server.py'.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Pré-baixa os arquivos do jogo reVCDOS")
    parser.add_argument("--status", action="store_true", help="mostra o status e sai")
    parser.add_argument("--url", default=DEFAULT_ARCHIVE_URL, help="URL do pacote revcdos.bin")
    parser.add_argument("--cdn", action="store_true", help="modo antigo: baixa arquivo por arquivo do CDN")
    parser.add_argument("--lang", choices=["en", "ru", "all"], default="all", help="idioma (modo --cdn)")
    args = parser.parse_args()

    ready = show_status()
    if args.status:
        return 0

    if args.cdn:
        if ready:
            print("\nArquivos já baixados.")
            return 0
        langs = None if args.lang == "all" else [args.lang]
        print("\nBaixando do CDN (modo antigo)...")

        def progress(path, done, total):
            if done >= 0 and total:
                print(f"\r  {path}: {done / 1024 / 1024:.1f} MB", end="", flush=True)

        result = asyncio.run(prefetch_assets(langs=langs, progress=progress))
        print()
        for d in result["downloaded"]:
            print(f"  salvo: {d['path']} ({human(d['size'])})")
        for f in result["failed"]:
            print(f"  FALHOU: {f['path']}: {f['error']}")
        return 1 if result["failed"] else 0

    return download_archive(args.url)


if __name__ == "__main__":
    sys.exit(main())
