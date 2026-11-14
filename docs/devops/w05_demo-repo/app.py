"""Helyi oktatási API. Csak a gyakorló konténerben, loopback címen futtasd."""
import hmac
import json
import os
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/healthz":
            status, body = 200, {"status": "ok"}
        elif self.path == "/private":
            try:
                token = Path(os.getenv("TOKEN_FILE", "/run/secrets/api_token")).read_text().strip()
                supplied = self.headers.get("Authorization", "")
                valid = bool(token) and hmac.compare_digest(
                    supplied.encode(), ("Bearer " + token).encode())
                status, body = (200, {"message": "local demo access"}) if valid else (401, {"error": "unauthorized"})
            except OSError:
                status, body = 503, {"error": "credential unavailable"}
        else:
            status, body = 404, {"error": "not found"}
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
