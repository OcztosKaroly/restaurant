#!/usr/bin/env python3
"""Download the teaching OpenTofu version into .tools, checking release SHA256."""
import hashlib
import io
from pathlib import Path
import platform
import urllib.request
import zipfile

VERSION = '1.12.6'
ROOT = Path(__file__).resolve().parents[1]
system = platform.system().lower()
arch = {'x86_64': 'amd64', 'aarch64': 'arm64', 'arm64': 'arm64'}.get(platform.machine())
if system not in ('linux', 'darwin') or not arch:
    raise SystemExit('Supported: Linux/macOS amd64/arm64; Windows via WSL2.')
name = f'tofu_{VERSION}_{system}_{arch}.zip'
base = f'https://github.com/opentofu/opentofu/releases/download/v{VERSION}/'

def download(url):
    with urllib.request.urlopen(url, timeout=120) as response:
        return response.read()

checksums = download(base + f'tofu_{VERSION}_SHA256SUMS').decode()
expected = next(line.split()[0] for line in checksums.splitlines() if line.split()[-1].lstrip('*') == name)
archive = download(base + name)
if hashlib.sha256(archive).hexdigest() != expected:
    raise SystemExit('OpenTofu release checksum mismatch')
with zipfile.ZipFile(io.BytesIO(archive)) as z:
    binary = z.read('tofu')
(ROOT / '.tools').mkdir(exist_ok=True)
path = ROOT / '.tools/tofu'
path.write_bytes(binary)
path.chmod(0o755)
print(f'Installed OpenTofu {VERSION}: {path}')
