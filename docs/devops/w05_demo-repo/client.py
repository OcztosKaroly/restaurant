"""Use Requests only against the local exercise, without printing a token."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit
import requests

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:8082/private")
parser.add_argument("--token-file")
parser.add_argument("--expect", type=int, default=200)
args = parser.parse_args()
url = urlsplit(args.url)
if url.scheme != "http" or url.hostname not in ("127.0.0.1", "localhost"):
    parser.error("Only the local HTTP laboratory is allowed.")
headers = {}
if args.token_file:
    headers["Authorization"] = "Bearer " + Path(args.token_file).read_text().strip()
with requests.Session() as session:
    session.trust_env = False
    response = session.get(args.url, headers=headers, timeout=3, allow_redirects=False)
    print(f"HTTP {response.status_code}; expected={args.expect}; requests={requests.__version__}")
    raise SystemExit(0 if response.status_code == args.expect else 1)
