"""Print an HTTP observation; --expect unavailable expects transport failure, not HTTP 503."""
import argparse
import json
from pathlib import Path
import urllib.error
import urllib.request

p = argparse.ArgumentParser()
p.add_argument("url")
p.add_argument("--expect", default="200")
p.add_argument("--token-file")
a = p.parse_args()
headers = {}
if a.token_file:
    headers["Authorization"] = "Bearer " + Path(a.token_file).read_text().strip()
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
try:
    try:
        response = opener.open(urllib.request.Request(a.url, headers=headers), timeout=3)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        status, body = str(response.code), response.read().decode()
except (urllib.error.URLError, TimeoutError, OSError) as error:
    status, body = "unavailable", type(error).__name__
print(json.dumps({"url": a.url, "status": status, "expected": a.expect, "body": body}))
raise SystemExit(0 if status == a.expect else 1)
