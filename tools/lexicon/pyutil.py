"""Small pinyin helpers shared by the lexicon build scripts (stdlib only)."""
import re
import unicodedata

TONE_MARKS = {
    "a": "āáǎàa", "e": "ēéěèe", "i": "īíǐìi", "o": "ōóǒòo", "u": "ūúǔùu", "ü": "ǖǘǚǜü",
}
MARKED = {}
for base, row in TONE_MARKS.items():
    for t, ch in enumerate(row[:4], 1):
        MARKED[ch] = (base, t)

SYL_RE = re.compile(r"^([a-zü:]+?)([1-5])?$", re.I)


def num_to_mark(syl):
    """'zhong1' -> 'zhōng', 'lu:4'/'lv4' -> 'lǜ', 'ge5' -> 'ge', 'r5' -> 'r'. Keeps case."""
    m = SYL_RE.match(syl)
    if not m:
        return syl
    body, tone = m.group(1), int(m.group(2) or 5)
    cap = body[0].isupper()
    s = body.lower().replace("u:", "ü").replace("v", "ü")
    if tone in (0, 5):
        out = s
    else:
        # placement: a or e takes the mark; in 'ou' the o; otherwise the last vowel
        if "a" in s:
            i = s.index("a")
        elif "e" in s:
            i = s.index("e")
        elif "ou" in s:
            i = s.index("o")
        else:
            idx = [k for k, c in enumerate(s) if c in "aeiouü"]
            if not idx:
                return syl  # 'm2', 'ng2', 'r5' etc.
            i = idx[-1]
        out = s[:i] + TONE_MARKS[s[i]][tone - 1] + s[i + 1:]
    return out[0].upper() + out[1:] if cap else out


def mark_to_num(syl):
    """'zhōng' -> 'zhong1', 'ge' -> 'ge5'."""
    tone, out = 5, []
    for c in syl:
        if c in MARKED:
            base, tone = MARKED[c]
            out.append(base)
        elif c.lower() in MARKED:
            base, tone = MARKED[c.lower()]
            out.append(base.upper())
        else:
            out.append(c)
    s = "".join(out).replace("ü", "v").replace("Ü", "V")
    return f"{s}{tone}"


def tone_of(numsyl):
    m = re.search(r"([1-5])$", numsyl)
    return int(m.group(1)) if m else 5


def set_tone(numsyl, tone):
    return re.sub(r"[1-5]$", "", numsyl) + str(tone)


def join_syllables(marked):
    """Join marked syllables into one written word, adding apostrophes before a/o/e."""
    out = ""
    for k, s in enumerate(marked):
        if k and s and unicodedata.normalize("NFD", s[0].lower())[0] in "aoe" and out:
            out += "'"
        out += s
    return out


def norm_num(num):
    """CEDICT numbered pinyin -> our 'num' convention: lower/upper kept, u: -> v, spaces."""
    return " ".join(p.replace("u:", "v") for p in num.split())
