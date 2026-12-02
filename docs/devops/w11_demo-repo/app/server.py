"""A read-only quote endpoint with bounded work capacity.

Sleep models occupied capacity, not real CPU throttling.
"""

import json
import os
import re
import time
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from prometheus_client import (
    CONTENT_TYPE_LATEST,
    Counter,
    Gauge,
    Histogram,
    generate_latest,
)

from app.domain import Capacity, route_id, validate_config


CONFIG = Path(os.environ.get("CONFIG_PATH", "config/runtime.json"))
POOL = Capacity(4)

REQUESTS = Counter(
    "reliability_requests_total",
    "Completed eligible requests",
    ["route", "status"],
)
DURATION = Histogram(
    "reliability_duration_seconds",
    "Work plus admission wait",
    ["route"],
    buckets=(0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.6, 1, 2),
)
ACTIVE = Gauge("reliability_active", "Requests holding a work slot")
WAITING = Gauge("reliability_waiting", "Requests waiting for a work slot")

for response_status in ("200", "503"):
    REQUESTS.labels("/quotes/{id}", response_status)
DURATION.labels("/quotes/{id}")
REQUEST_ID_PATTERN = re.compile(r"[A-Za-z0-9._-]{1,64}\Z")


def config():
    """Read and validate the current runtime configuration."""
    return validate_config(json.loads(CONFIG.read_text()))


def log(**data):
    """Write one structured JSON log entry."""
    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        **data,
    }
    print(json.dumps(entry), flush=True)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        """Disable the default HTTP access log in favor of structured logs."""

    def send(self, status, body, kind="application/json"):
        """Send a complete HTTP response."""
        raw_body = body if isinstance(body, bytes) else json.dumps(body).encode()

        self.send_response(status)
        self.send_header("X-Request-ID", self.request_id)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(raw_body)))
        self.end_headers()

        try:
            self.wfile.write(raw_body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        requested_id = self.headers.get("X-Request-ID")
        self.request_id = (
            requested_id
            if requested_id and REQUEST_ID_PATTERN.fullmatch(requested_id)
            else uuid.uuid4().hex
        )
        if self.path == "/healthz":
            self.send(200, {"status": "alive"})
            return

        if self.path == "/readyz":
            try:
                config()
                self.send(200, {"status": "configured"})
            except (ValueError, OSError):
                self.send(503, {"status": "invalid_config"})
            return

        if self.path == "/metrics":
            self.send(200, generate_latest(), CONTENT_TYPE_LATEST)
            return

        quote_id = route_id(self.path)
        if quote_id is None:
            self.send(404, {"error": "not_found"})
            return

        self.handle_quote(quote_id)

    def handle_quote(self, quote_id):
        """Handle one eligible quote request and record its outcome."""
        start = time.perf_counter()
        request_id = self.request_id
        runtime_config = None
        wait_ms = 0
        status = 503
        reason = "invalid_config"

        try:
            runtime_config = config()
            WAITING.inc()
            waiting_started = time.perf_counter()

            try:
                acquired = POOL.acquire(0.2)
            finally:
                WAITING.dec()
                wait_ms = (time.perf_counter() - waiting_started) * 1000

            if not acquired:
                reason = "capacity_wait_timeout"
                body = {"error": reason}
            else:
                ACTIVE.inc()
                try:
                    time.sleep(runtime_config["work_ms"] / 1000)
                finally:
                    ACTIVE.dec()
                    POOL.release()

                status = 200
                reason = "ok"
                body = {
                    "quote_id": quote_id,
                    "amount_cents": 4200,
                    "currency": "EUR",
                }
        except (OSError, ValueError):
            body = {"error": reason}

        elapsed = time.perf_counter() - start
        release = runtime_config["release"] if runtime_config else "invalid"
        work_ms = runtime_config["work_ms"] if runtime_config else None

        REQUESTS.labels("/quotes/{id}", str(status)).inc()
        DURATION.labels("/quotes/{id}").observe(elapsed)
        log(
            event="request_completed",
            request_id=request_id,
            route="/quotes/{id}",
            status=status,
            reason=reason,
            release=release,
            work_ms=work_ms,
            wait_ms=round(wait_ms, 2),
            duration_ms=round(elapsed * 1000, 2),
        )
        self.send(
            status,
            {
                **body,
                "request_id": request_id,
                "release": release,
            },
        )


if __name__ == "__main__":
    server = ThreadingHTTPServer(
        ("0.0.0.0", int(os.environ.get("PORT", "8080"))), Handler
    )
    log(event="started", capacity=4, admission_timeout_ms=200)

    try:
        server.serve_forever()
    finally:
        server.server_close()
