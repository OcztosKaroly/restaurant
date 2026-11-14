"""Small local Kubernetes teaching API. Version 2 has an intentional readiness bug."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hmac
import json
import os
from pathlib import Path
import socket
import time

START = time.monotonic()
VERSION = os.environ.get("APP_VERSION", "1")
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        code = 200
        body = {"version": VERSION, "pod": socket.gethostname(),
                "message": os.environ.get("MESSAGE", "Hello from Kubernetes")}
        if self.path == "/livez":
            body["live"] = True
        elif self.path == "/readyz":
            ready = (time.monotonic() - START >= float(os.environ.get("STARTUP_SECONDS", "3"))
                     and VERSION != "2" and not Path("/tmp/not-ready").exists())
            code, body["ready"] = (200 if ready else 503), ready
        elif self.path == "/private":
            try:
                token = Path("/run/secrets/api_token").read_text().strip()
            except OSError:
                token = ""
            valid = bool(token) and hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + token)
            code, body = (200, body) if valid else (401, {"error": "unauthorized"})
        elif self.path != "/":
            code, body = 404, {"error": "not found"}
        payload = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
