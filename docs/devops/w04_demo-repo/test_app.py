import unittest

from app import normalize_title


class TestTitle(unittest.TestCase):
    def test_whitespace(self):
        self.assertEqual(normalize_title("  CI   próba  "), "CI próba")

    def test_empty(self):
        for value in ("", "  ", "\n\t"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                normalize_title(value)

    def test_length_boundary(self):
        self.assertEqual(normalize_title("x" * 80), "x" * 80)
        with self.assertRaises(ValueError):
            normalize_title("x" * 81)


if __name__ == "__main__":
    unittest.main()
