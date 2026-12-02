"""Transactional runtime config gate; caller serializes operations."""

import json

from app.domain import validate_config


def save(path, value):
    """Validate and atomically replace the runtime configuration."""
    validate_config(value)

    temporary_path = path.with_suffix(".tmp")
    temporary_path.write_text(json.dumps(value, indent=2) + "\n")
    temporary_path.replace(path)


def gate(path, candidate, measure):
    """Apply a candidate and restore the previous config if it is rejected."""
    previous = validate_config(json.loads(path.read_text()))
    validate_config(candidate)
    accepted = False

    try:
        save(path, candidate)
        accepted = measure() is True
        return accepted
    finally:
        if not accepted:
            save(path, previous)
