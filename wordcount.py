"""A tiny example program: count words in a piece of text.

Run it from the command line:
    echo "hello hello world" | python3 wordcount.py
"""
import re
import sys
from collections import Counter

# A "word" is a run of letters, allowing an apostrophe inside (so "don't"
# stays one word). Punctuation, numbers, and stray symbols are ignored.
WORD_RE = re.compile(r"[a-z]+(?:'[a-z]+)?")


def count_words(text):
    """Return a Counter mapping each lowercased word to how often it appears."""
    words = WORD_RE.findall(text.lower())
    return Counter(words)


def main():
    text = sys.stdin.read()
    counts = count_words(text)
    for word, n in counts.most_common():
        print(f"{n:>4}  {word}")


if __name__ == "__main__":
    main()
