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


def test_ignores_punctuation():
    result = count_words("Hello, world! Hello... world?")
    assert result["hello"] == 2
    assert result["world"] == 2
    # the punctuation-attached versions should not exist as separate words
    assert "hello," not in result
    assert "world!" not in result


def test_ignores_numbers_and_symbols():
    result = count_words("cat 42 dog -- cat &")
    assert result["cat"] == 2
    assert result["dog"] == 1
    assert "42" not in result


def test_keeps_contractions():
    result = count_words("don't don't stop")
    assert result["don't"] == 2
