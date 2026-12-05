#!/usr/bin/env python3
"""reVCDOS + FREE Cloudflare quick tunnel (cloudflared) — sem conta, sem cartão.

Sobe o servidor do jogo e expõe num link público https://xxxx.trycloudflare.com.

Uso:
    python tunnel.py                       # porta 8000, link grátis
    python tunnel.py --port 3000           # outra porta
    python tunnel.py --login admin --password secret   # com senha (HTTP Basic)
    python tunnel.py --prefetch            # pré-baixa os assets do jogo (1º acesso mais rápido)

Qualquer argumento extra é repassado ao server.py (ex.: --packed, --vcsky_local...).

O binário do cloudflared é baixado automaticamente para .tools/ se não existir
(ou use a variável de ambiente CLOUDFLARED_BIN para apontar um já instalado).

Em GitHub Actions, o link também é gravado no resumo do job (GITHUB_STEP_SUMMARY).
"""
import argparse
import os
import platform
import re
import shutil
import socket
import stat
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
TOOLS_DIR = os.path.join(ROOT, ".tools")
URL_RE = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")

CLOUDFLARED_RELEASE = "https://github.com/cloudflare/cloudflared/releases/latest/download/"


def cloudflared_asset():
    system = platform.system()
    machine = platform.machine().lower()
    arch = "amd64" if machine in ("x86_64", "amd64") else "arm64" if machine in ("aarch64", "arm64") else None
    if not arch:
        raise RuntimeError(f"Arquitetura não suportada: {machine}")
    if system == "Linux":
        return f"cloudflared-linux-{arch}", f"cloudflared"
    if system == "Darwin":
        return f"cloudflared-darwin-{arch}.tgz", f"cloudflared"
    if system == "Windows":
        return f"cloudflared-windows-{arch}.exe", f"cloudflared.exe"
    raise RuntimeError(f"Sistema não suportado: {system}")


def ensure_cloudflared():
    env_bin = os.environ.get("CLOUDFLARED_BIN")
    if env_bin and os.path.isfile(env_bin):
        return env_bin
    found = shutil.which("cloudflared")
    if found:
        return found

    asset, binary_name = cloudflared_asset()
    url = CLOUDFLARED_RELEASE + asset
    dest = os.path.join(TOOLS_DIR, binary_name)
    if os.path.isfile(dest):
        return dest

    os.makedirs(TOOLS_DIR, exist_ok=True)
    print(f"Baixando cloudflared ({asset})...")
    with urllib.request.urlopen(url, timeout=120) as resp, open(dest + ".tmp", "wb") as out:
        shutil.copyfileobj(resp, out)
    os.replace(dest + ".tmp", dest)

    if asset.endswith(".tgz"):
        with tarfile.open(dest) as tar:
            member = next(m for m in tar.getmembers() if os.path.basename(m.name) == binary_name or m.name.endswith("/" + binary_name))
            member.name = binary_name
            tar.extractall(TOOLS_DIR, members=[member])
    os.chmod(dest, os.stat(dest).st_mode | stat.S_IEXEC)
    return dest


def wait_for_port(port, timeout=600, proc=None):
    """Espera o servidor abrir a porta (600s: o 1o start pode baixar ~1 GB
    de assets). Se ``proc`` (Popen do servidor) for dado, falha rapido se ele morrer."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        if proc is not None and proc.poll() is not None:
            return False
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=1):
                return True
        except OSError:
            time.sleep(0.4)
    return False


def write_summary(url):
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if not path:
        return
    with open(path, "a", encoding="utf-8") as f:
        f.write("## 🌐 Link público (Cloudflare Tunnel — grátis)\n\n")
        f.write(f"**{url}**\n\n")
        f.write("Abra o link e jogue. O túnel dura enquanto este job/processo estiver rodando.\n")
    # aviso visível na página do workflow
    print(f"::notice title=Link público (Cloudflare Tunnel):: {url}", flush=True)


def publish_check_run(url):
    """Em GitHub Actions, publica o link num check-run legível pela API na hora.
    Retorna o id do check-run para atualizações posteriores."""
    if os.environ.get("GITHUB_ACTIONS") != "true":
        return None
    token = os.environ.get("GITHUB_TOKEN")
    repo = os.environ.get("GITHUB_REPOSITORY")
    sha = os.environ.get("GITHUB_SHA")
    if not (token and repo and sha):
        return None
    import json
    payload = json.dumps({
        "name": "Link do tunel (Cloudflare)",
        "head_sha": sha,
        "status": "completed",
        "conclusion": "success",
        "output": {
            "title": "Link publico (Cloudflare Tunnel)",
            "summary": f"**{url}**\n\nGrátis, sem conta. Dura enquanto o job estiver rodando (até 6h).",
        },
    }).encode()
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/check-runs",
        data=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "revcdos-tunnel",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode())
        print("Check run publicado com o link ✓", flush=True)
        return data.get("id")
    except Exception as e:
        print(f"(aviso) não foi possível publicar o check run: {e}", flush=True)
        return None


def update_check_run(check_id, summary_text):
    token = os.environ.get("GITHUB_TOKEN")
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not (token and repo and check_id):
        return
    import json
    payload = json.dumps({
        "output": {"title": "Link publico (Cloudflare Tunnel)", "summary": summary_text},
    }).encode()
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/check-runs/{check_id}",
        data=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "revcdos-tunnel",
            "Content-Type": "application/json",
        },
        method="PATCH",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            resp.read()
    except Exception:
        pass


def _probe(name, target):
    try:
        req = urllib.request.Request(target, headers={"User-Agent": "revcdos-health"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = resp.read(1600).decode("utf-8", "replace")
            detail = ""
            if target.endswith("/api/assets"):
                try:
                    import json
                    info = json.loads(body)
                    detail = f" — prontos: {'sim' if info.get('ready') else str(info.get('readyFiles'))+'/'+str(info.get('totalFiles'))} | modo: {info.get('mode', '?')} | prefetch: {'ativo' if info.get('prefetching') else 'nao'}"
                except Exception:
                    pass
            return f"{name}: HTTP {resp.status} OK{detail}"
    except urllib.error.HTTPError as e:
        try:
            body = e.read(400).decode("utf-8", "replace")
        except Exception:
            body = ""
        return f"{name}: HTTP {e.code} — corpo: {body[:180]!r}"
    except Exception as e:
        return f"{name}: ERRO {e}"


def health_monitor(url, port, check_id):
    """A cada 30s testa o servidor local e o site pelo túnel público e publica
    o resultado no check-run (lível pela API) — diagnóstico em tempo real."""
    while True:
        time.sleep(30)
        stamp = time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime()) + " UTC"
        lines = [
            f"**{url}**",
            "",
            f"Última verificação: {stamp}",
            "",
            _probe("Servidor local (127.0.0.1)", f"http://127.0.0.1:{port}/"),
            _probe("Site pelo túnel público", url.rstrip("/") + "/"),
            _probe("API de assets (local)", f"http://127.0.0.1:{port}/api/assets"),
        ]
        update_check_run(check_id, "\n".join(lines))


def main():
    parser = argparse.ArgumentParser(description="reVCDOS + túnel Cloudflare grátis")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--url-timeout", type=int, default=90, help="segundos para esperar o link do túnel")
    args, server_args = parser.parse_known_args()

    port = args.port

    server_cmd = [sys.executable, "server.py", "--port", str(port)] + server_args
    print("Iniciando servidor:", " ".join(server_cmd))
    server = subprocess.Popen(server_cmd, cwd=ROOT)
    try:
        if not wait_for_port(port, timeout=600, proc=server):
            print(f"ERRO: servidor não abriu a porta {port}", file=sys.stderr)
            server.terminate()
            return 1

        cloudflared = ensure_cloudflared()
        tunnel_cmd = [cloudflared, "tunnel", "--url", f"http://127.0.0.1:{port}", "--no-autoupdate"]
        print("Iniciando túnel Cloudflare (grátis, sem conta):", " ".join(tunnel_cmd))
        tunnel = subprocess.Popen(
            tunnel_cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
        )

        found = {"url": None}

        def pump():
            for line in tunnel.stdout:
                line = line.rstrip()
                if line:
                    print("  [cloudflared]", line, flush=True)
                m = URL_RE.search(line)
                if m and not found["url"]:
                    found["url"] = m.group(0)

        t = threading.Thread(target=pump, daemon=True)
        t.start()

        deadline = time.time() + args.url_timeout
        while not found["url"] and time.time() < deadline and tunnel.poll() is None:
            time.sleep(0.3)

        if not found["url"]:
            print("ERRO: não foi possível obter o link do túnel.", file=sys.stderr)
            tunnel.terminate()
            server.terminate()
            return 1

        url = found["url"]
        banner = "\n" + "=" * 64 + f"\n  🌐  LINK PÚBLICO (grátis): {url}\n" + "=" * 64 + "\n"
        print(banner, flush=True)
        write_summary(url)
        check_id = publish_check_run(url)
        monitor = threading.Thread(target=health_monitor, args=(url, port, check_id), daemon=True)
        monitor.start()

        print("Túnel ativo. Pressione Ctrl+C para encerrar.", flush=True)
        while tunnel.poll() is None and server.poll() is None:
            time.sleep(1)
        if server.poll() is not None:
            print("Servidor encerrou — finalizando túnel.", file=sys.stderr)
            tunnel.terminate()
            return 1
        return 0
    except KeyboardInterrupt:
        print("\nEncerrando...")
        return 0
    finally:
        for proc in (locals().get("tunnel"), server):
            if proc is not None and proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()


if __name__ == "__main__":
    sys.exit(main())
