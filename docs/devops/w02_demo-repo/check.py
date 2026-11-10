"""One-shot Compose service-discovery check."""

import os
import urllib.request


target = os.getenv("TARGET_URL", "http://web:8080/readyz")
with urllib.request.urlopen(target, timeout=3) as response:
    print(f"CHECK_OK target={target} status={response.status}")
