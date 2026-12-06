"""Split written pinyin into syllables (stdlib only)."""
import re
import unicodedata

from pyutil import mark_to_num

from pathlib import Path

VALID = set(Path(__file__).with_name("syllables.txt").read_text().split())
VALID |= {"r"}  # 儿化 suffix written on its own after splitting


def strip_marks(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def split(py, n):
    """Split a written pinyin string (marks, spaces, apostrophes, hyphens) into exactly n
    syllables, returned in numbered form ('zhong1'). Erhua 'r' counts as its own syllable 'r5'.
    Returns None if impossible."""
    parts = re.split(r"[\s'’\-]+", py.strip())
    out = []
    # each chunk is split independently; the total must be n
    chunks = [p for p in parts if p]
    # DP over chunks
    options = []
    for ch in chunks:
        options.append(_split_chunk(ch))
    best = None

    def rec(k, acc):
        nonlocal best
        if best is not None:
            return
        if k == len(chunks):
            if len(acc) == n:
                best = list(acc)
            return
        for opt in options[k]:
            if len(acc) + len(opt) <= n:
                rec(k + 1, acc + opt)

    rec(0, [])
    return best


def _split_chunk(ch):
    """All ways (shortest-syllable-count first) to split one chunk."""
    low = ch.lower()
    base = strip_marks(low).replace("ü", "v")
    # map positions in base to positions in the original (same length after NFD strip? not
    # guaranteed), so work on a per-character basis
    chars = list(low)
    bases = [strip_marks(c).replace("ü", "v") or c for c in chars]
    L = len(chars)
    res = []

    def rec(i, acc):
        if len(res) > 20:
            return
        if i == L:
            res.append(acc)
            return
        for j in range(min(L, i + 6), i, -1):
            b = "".join(bases[i:j])
            if b in VALID:
                if b == "r" and not acc:
                    continue
                if b == "r" and j != L:
                    continue
                piece = ch[i:j]
                rec(j, acc + [mark_to_num(piece)])

    rec(0, [])
    # fewest syllables first; then prefer splits without a vowel-initial syllable inside the
    # chunk (such a syllable would have been written after an apostrophe)
    res.sort(key=lambda r: (len(r), sum(1 for x in r[1:] if x[0].lower() in "aoe")))
    return res
