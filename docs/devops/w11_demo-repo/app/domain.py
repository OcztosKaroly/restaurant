"""Stable business contract and fixed-capacity teaching model."""

import re
import threading
from urllib.parse import urlsplit


def validate_config(config):
    """Validate and return a runtime configuration."""
    if not isinstance(config, dict) or set(config) != {"release", "work_ms"}:
        raise ValueError("release and work_ms required")

    release = config["release"]
    if not isinstance(release, str) or not re.fullmatch(
        r"[A-Za-z0-9._-]{1,40}", release
    ):
        raise ValueError("invalid release")

    work_ms = config["work_ms"]
    if type(work_ms) is not int or not 1 <= work_ms <= 2000:
        raise ValueError("work_ms must be integer 1..2000")

    return config


def route_id(path):
    """Return the quote identifier for a valid business route."""
    match = re.fullmatch(r"/quotes/(\d{1,12})", urlsplit(path).path)
    return match[1] if match else None


class Capacity:
    """Bound the number of requests that may perform work concurrently."""

    def __init__(self, slots):
        self.semaphore = threading.BoundedSemaphore(slots)

    def acquire(self, timeout):
        return self.semaphore.acquire(timeout=timeout)

    def release(self):
        self.semaphore.release()
