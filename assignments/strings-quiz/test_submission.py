import pytest

import submission


@pytest.mark.parametrize("text, expected", [("hello", 2), ("AEIOU", 5), ("rhythm", 0), ("", 0)])
def test_count_vowels(text, expected):
    """count_vowels"""
    assert submission.count_vowels(text) == expected


@pytest.mark.points(2)
def test_reverse_words():
    """reverse_words"""
    assert submission.reverse_words("the quick fox") == "fox quick the"
    assert submission.reverse_words("  spaced   out  ") == "out spaced"


@pytest.mark.points(2)
def test_main_greets(monkeypatch, capsys):
    """main() greets the user"""
    monkeypatch.setattr("builtins.input", lambda prompt="": "Ada")
    submission.main()
    assert "Hello, Ada!" in capsys.readouterr().out
