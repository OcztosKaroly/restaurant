"""Dependency-free HTTP service for week 02 container experiments."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import socket


PORT = int(os.getenv("PORT", "8080"))
VERSION = os.getenv("APP_VERSION", "dev")
DATA_FILE = Path(os.getenv("DATA_FILE", "/data/hits.txt"))


def next_hit() -> int:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    try:
        value = int(DATA_FILE.read_text(encoding="utf-8").strip()) + 1
    except (FileNotFoundError, ValueError):
        value = 1
    DATA_FILE.write_text(f"{value}\n", encoding="utf-8")
    return value


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802 - stdlib handler API
        if self.path == "/healthz":
            self.send_json(200, {"status": "ok"})
            return
        if self.path == "/readyz":
            try:
                DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
                probe = DATA_FILE.parent / ".ready-probe"
                probe.write_text("ok", encoding="utf-8")
                probe.unlink()
                self.send_json(200, {"status": "ready"})
            except OSError as exc:
                self.send_json(503, {"status": "not-ready", "reason": type(exc).__name__})
            return
        if self.path == "/hits":
            self.send_json(200, {"hits": next_hit(), "version": VERSION})
            return
        if self.path == "/":
            self.send_json(200, {
                "service": "week02-demo",
                "version": VERSION,
                "hostname": socket.gethostname(),
                "endpoints": ["/healthz", "/readyz", "/hits"],
            })
            return
        self.send_json(404, {"error": "not-found", "path": self.path})

    def log_message(self, fmt: str, *args: object) -> None:
        print(json.dumps({"event": "http_request", "message": fmt % args}))


if __name__ == "__main__":
    print(json.dumps({"event": "server_start", "port": PORT, "version": VERSION}))
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
