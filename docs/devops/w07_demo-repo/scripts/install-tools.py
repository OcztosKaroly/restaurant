#!/usr/bin/env python3
"""Install the tested kind/Helm/kubectl releases locally, with release checksums."""
import hashlib
import io
import platform
from pathlib import Path
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / '.tools'
OS = platform.system().lower()
ARCH = {'x86_64': 'amd64', 'aarch64': 'arm64', 'arm64': 'arm64'}.get(platform.machine())
if OS not in ('linux', 'darwin') or ARCH is None:
    raise SystemExit('Use Linux/macOS amd64/arm64 or Linux under WSL2; see README.')
DEST.mkdir(exist_ok=True)

def download(url):
    with urllib.request.urlopen(url, timeout=90) as response:
        return response.read()

def checked(url, checksum_url):
    data = download(url)
    expected = download(checksum_url).decode().split()[0]
    if hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit('Checksum mismatch: ' + url)
    return data

def save(name, data):
    target = DEST / name
    target.write_bytes(data)
    target.chmod(0o755)
    print(target)

base = f'https://github.com/kubernetes-sigs/kind/releases/download/v0.33.0/kind-{OS}-{ARCH}'
save('kind', checked(base, base + '.sha256sum'))
base = f'https://get.helm.sh/helm-v4.3.0-{OS}-{ARCH}.tar.gz'
with tarfile.open(fileobj=io.BytesIO(checked(base, base + '.sha256sum')), mode='r:gz') as archive:
    save('helm', archive.extractfile(f'{OS}-{ARCH}/helm').read())
base = f'https://dl.k8s.io/release/v1.34.11/bin/{OS}/{ARCH}/kubectl'
save('kubectl', checked(base, base + '.sha256'))
print('Only .tools was modified. Add it to PATH for direct helm/kubectl commands.')
