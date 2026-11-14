"""Bounded readiness polling, then one-shot contract checks. No test retry."""
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request


def main():
    base = os.getenv("API_URL", "http://127.0.0.1:8081").rstrip("/")
    expected = os.getenv("EXPECTED_REVISION", "local")
    budget = float(os.getenv("READY_TIMEOUT", "10"))
    if not 0 < budget <= 120:
        raise ValueError("READY_TIMEOUT must be in (0, 120].")
    report = {"api_url": base, "expected_revision": expected, "checks": [], "ok": False}
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def get(path, timeout=2):
        try:
            with opener.open(base + path, timeout=timeout) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            return error.code, json.load(error)

    try:
        deadline = time.monotonic() + budget
        attempts, last = 0, "not attempted"
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise RuntimeError(f"readiness deadline ({budget}s): {base}/readyz; last={last}")
            attempts += 1
            try:
                status, body = get("/readyz", min(1, remaining))
                last = f"HTTP {status}: {body}"
                if status == 200 and body == {"status": "ready"}:
                    break
                if status != 503:
                    raise RuntimeError(f"unexpected readiness response: {last}")
            except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
                last = str(error)
            time.sleep(min(0.2, max(0, deadline - time.monotonic())))
        report["readiness_attempts"] = attempts
        checks = [
            ("/version", 200, {"revision": expected}),
            ("/normalize?title=%20CI%20%20proba%20", 200, {"title": "CI proba"}),
            ("/normalize?title=%20", 400, None),
            ("/missing", 404, {"error": "not found"}),
        ]
        for path, expected_status, expected_body in checks:
            status, body = get(path)
            if status != expected_status or (expected_body is not None and body != expected_body):
                raise RuntimeError(f"contract mismatch {path}: HTTP {status}, {body}")
            if expected_body is None and not isinstance(body.get("error"), str):
                raise RuntimeError(f"missing error message: {path}")
            report["checks"].append({"path": path, "status": status})
        report["ok"] = True
        print(f"PASS: readiness + {len(checks)} contract checks; revision={expected}")
        return 0
    except (OSError, ValueError, RuntimeError) as error:
        report["error"] = str(error)
        print(f"FAIL: {error}", file=sys.stderr)
        return 1
    finally:
        Path("reports").mkdir(exist_ok=True)
        Path("reports/smoke.json").write_text(
            json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )


if __name__ == "__main__":
    sys.exit(main())
