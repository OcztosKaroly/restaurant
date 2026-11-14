"""Minimal title normalization used by the week 01 Git exercise."""


def normalize_title(value):
    """Return a trimmed title or reject an empty or oversized value."""
    value = str(value).strip()
    if not value or len(value) > 120:
        raise ValueError('title must contain 1..120 characters')
    return value
