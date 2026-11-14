"""Small release-information API for the CI laboratory; not a production server."""
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit


def normalize_title(value):
    """Trim and collapse whitespace; reject empty or overlong task titles."""
    title = " ".join(value.split())
    if not title or len(title) > 80:
        raise ValueError("A cím hossza 1–80 karakter legyen.")
    return title


def main():
    ready_at = time.monotonic() + float(os.getenv("STARTUP_DELAY", "0"))
    revision = os.getenv("APP_REVISION", "local")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            request = urlsplit(self.path)
            status = 200
            if request.path == "/healthz":
                body = {"status": "alive"}
            elif request.path == "/readyz":
                ready = time.monotonic() >= ready_at
                status = 200 if ready else 503
                body = {"status": "ready" if ready else "starting"}
            elif request.path == "/version":
                body = {"revision": revision}
            elif request.path == "/normalize":
                try:
                    title = parse_qs(request.query).get("title", [""])[0]
                    body = {"title": normalize_title(title)}
                except ValueError as error:
                    status, body = 400, {"error": str(error)}
            else:
                status, body = 404, {"error": "not found"}
            payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()


if __name__ == "__main__":
    main()
