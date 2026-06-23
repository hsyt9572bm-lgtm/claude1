"""Tests for wordcount.py — these check the code does what we expect."""
from wordcount import count_words


def test_counts_repeated_words():
    result = count_words("hello hello world")
    assert result["hello"] == 2
    assert result["world"] == 1


def test_is_case_insensitive():
    result = count_words("Hello HELLO hello")
    assert result["hello"] == 3


def test_empty_text():
    assert count_words("") == {}
