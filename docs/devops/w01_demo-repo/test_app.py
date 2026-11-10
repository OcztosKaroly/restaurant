import pytest

from app import normalize_title


def test_title_is_trimmed():
    assert normalize_title('  demo  ') == 'demo'


def test_empty_rejected():
    with pytest.raises(ValueError):
        normalize_title(' ')


def test_too_long_title_rejected():
    with pytest.raises(ValueError):
        normalize_title('x' * 121)
