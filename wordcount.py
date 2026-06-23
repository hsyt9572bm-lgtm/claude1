"""A tiny example program: count words in a piece of text.

Run it from the command line:
    echo "hello hello world" | python3 wordcount.py
"""
import sys
from collections import Counter


def count_words(text):
    """Return a Counter mapping each lowercased word to how often it appears."""
    words = text.lower().split()
    return Counter(words)


def main():
    text = sys.stdin.read()
    counts = count_words(text)
    for word, n in counts.most_common():
        print(f"{n:>4}  {word}")


if __name__ == "__main__":
    main()
