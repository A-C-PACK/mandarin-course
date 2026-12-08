"""Transcript normalization and the proper-name rule for audio QA (tools/audio.py).

Pure text functions (pypinyin only), so they are unit-tested on their own:
    python3 tools/test_transcript.py        # any Python with pypinyin (.venv-audio is added)

1. normalize_heard(script, heard): Whisper writes numbers as Arabic digits (138 2657 0418,
   108, 13826570418) and sometimes echoes its own prompt. Before comparing, every digit run
   is rewritten as the Chinese reading closest to the script (digit by digit: 一三八 /
   幺三八, or as a number: 一百零八, 两千), 〇 is read as 零, a heard 一 aligned with the
   script's 幺 counts as 幺 (both are yāo/yī for the digit 1; the script decides), a lone
   full-width digit or letter (９, Ｂ: Whisper's garbled 。) counts as punctuation, and an
   echo of the Whisper prompt is dropped. Nothing else changes.

2. name_substitute(script, heard, names, latin): the proper-name rule (Decision D45). Whisper
   has no way to know a name, so it writes the nearest common word: 陈静 Chén Jìng as 陈进
   Chén Jìn, Carter as 卡特. A difference is excused only when
   - it lies inside a listed proper name (data/src/names.txt; Latin names in
     audio/names.json with their usual transliterations), and
   - for a Chinese name: every differing syllable has the same initial and tone and differs
     only by a nasal final (-in/-ing, -en/-eng); for a Latin name: the heard characters are
     one of its listed transliterations, at the name's place in the line.
   The caller then needs a second, independent check (audio.py: a Whisper pass prompted with
   the name must write the name itself and pass the normal thresholds) before recording
   the clip as "pass-with-note", which docs/AUDIO_LISTEN.md lists for a human ear.
"""

import difflib
import pathlib
import re
import sys
import unicodedata


def _extra_path():
    root = pathlib.Path(__file__).resolve().parent.parent
    for sp in sorted((root / ".venv-audio" / "lib").glob("python3*/site-packages")):
        if str(sp) not in sys.path:
            sys.path.append(str(sp))


_extra_path()
from pypinyin import Style, lazy_pinyin  # noqa: E402

DIGITS = "零一二三四五六七八九"
HAN = re.compile(r"[㐀-鿿〇]")
PROMPT_ECHOES = ("以下是普通话的句子", "使用简体中文", "人名")
# characters that read the same digit: compared as one when choosing a reading for digits
SAME_DIGIT = str.maketrans({"幺": "一", "两": "二", "〇": "零"})


# ------------------------------------------------------------------ numbers
def digitwise(s):
    return "".join(DIGITS[int(c)] for c in s)


def _under_10k(n, two="二"):
    """1-9999 as a number: 一百零八, 两千零五, 十二."""
    out, zero = "", False
    for unit, ch in ((1000, "千"), (100, "百"), (10, "十")):
        d, n = divmod(n, unit)
        if d:
            if zero:
                out += "零"
            digit = two if (d == 2 and unit >= 100) else DIGITS[d]
            out += ("" if (unit == 10 and d == 1 and not out) else digit) + ch
            zero = False
        elif out:
            zero = True
    if n:
        out += ("零" if zero else "") + DIGITS[n]
    return out


def cardinal(n, two="二"):
    """A whole number read as a number, up to 9999 9999: 108 → 一百零八, 20000 → 两万 (two="两")."""
    if n == 0:
        return "零"
    if n == 2:                      # 两点, 两个: Whisper writes 2 (D83)
        return two
    hi, lo = divmod(n, 10000)
    if not hi:
        return _under_10k(lo, two)
    out = (two if hi == 2 else _under_10k(hi, two)) + "万"
    if lo:
        out += ("零" if lo < 1000 else "") + _under_10k(lo, two)
    return out


def candidates(run):
    """Chinese readings of a digit run as Whisper writes it ('108', '3.5', '0418')."""
    whole, _, frac = run.partition(".")
    tail = ("点" + digitwise(frac)) if frac else ""
    out = [digitwise(whole) + tail]
    if not whole.startswith("0") or whole == "0":
        n = int(whole)
        if n < 10 ** 8:
            for two in ("二", "两"):
                c = cardinal(n, two) + tail
                if c not in out:
                    out.append(c)
    if frac and len(frac) == 2 and not whole.startswith("0") and int(frac) < 60:
        # a clock time Whisper writes as a decimal (四点十四 → 4.14, 两点零五 → 2.05): 点 + minutes (D83)
        mins = int(frac)
        for two in ("二", "两"):
            c = cardinal(int(whole), two) + "点" + (("零" + DIGITS[mins]) if mins < 10 else cardinal(mins))
            if c not in out:
                out.append(c)
    if tail:
        out = [c for c in out if "点" in c]
    return out


TIME = re.compile(r"(\d{1,2}):(\d{2})")


def _clock(m):
    h, mm = int(m.group(1)), int(m.group(2))
    out = ("两" if h == 2 else cardinal(h)) + "点"
    if mm:
        out += ("零" + DIGITS[mm] if mm < 10 else cardinal(mm))
    return out


def spoken_times(script):
    """Clock times in a script as they are read (D83): 8:00 → 八点, 11:40 → 十一点四十, 2:05 →
    两点零五, and a dash between two times → 到. Used as the TTS input and as the text the
    transcript is compared with; scripts without H:MM are returned unchanged."""
    if not TIME.search(script):
        return script
    s = re.sub(r"(\d{1,2}:\d{2})\s*[—–-]+\s*(?=\d{1,2}:\d{2})", r"\1到", script)
    return TIME.sub(_clock, s)


def _ratio(a, b):
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if (a or b) else 1.0


def _han(s):
    return "".join(HAN.findall(s))


def normalize_heard(script, heard):
    """Heard text rewritten for comparison with the script (see the module docstring)."""
    # a lone full-width digit or letter (９, Ｂ, ０) is Whisper's garbled punctuation mark, not a word:
    # it stands where the script has 。，！ (我叫陈静９欢迎９欢迎９). Real numbers come as ASCII digit runs.
    h = re.sub(r"(?<![０-９Ａ-Ｚａ-ｚ0-9A-Za-z.．])[０-９Ａ-Ｚａ-ｚ](?![０-９Ａ-Ｚａ-ｚ0-9A-Za-z.．])", "。", heard)
    h = unicodedata.normalize("NFKC", h)
    for echo in PROMPT_ECHOES:
        if echo not in script:
            h = h.replace(echo, "")
    h = h.replace("〇", "零")
    target = _han(script).translate(SAME_DIGIT)
    # digit runs, left to right; each takes the reading that brings the line closest to the script
    runs = list(re.finditer(r"\d+(?:\.\d+)?", h))
    for m in reversed(runs):
        best, best_r = None, (-1.0, -1.0)
        for c in candidates(m.group(0)):
            trial = h[:m.start()] + c + h[m.end():]
            # other runs still in digits count as their digit-by-digit reading
            flat = _han(re.sub(r"\d+", lambda x: digitwise(x.group(0)), trial))
            # same-digit match first; ties (二千 / 两千) go to the script's exact characters
            r = (_ratio(target, flat.translate(SAME_DIGIT)), _ratio(_han(script), flat))
            if r > best_r:
                best, best_r = c, r
        h = h[:m.start()] + best + h[m.end():]
    # a heard 一 where the script says 幺 (same digit 1, spoken yāo): take the script's
    a, b = _han(script), _han(h)
    pos = [i for i, ch in enumerate(h) if HAN.match(ch)]
    out = list(h)
    sm = difflib.SequenceMatcher(None, a.translate(SAME_DIGIT), b.translate(SAME_DIGIT), autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                if a[i1 + k] == "幺" and b[j1 + k] == "一":
                    out[pos[j1 + k]] = "幺"
    return "".join(out)


# ------------------------------------------------------------------ proper names
def toned(s):
    """Toned pinyin per character of the Han text: ['chen2', 'jing4']; neutral = 5."""
    return lazy_pinyin(s, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True) if s else []


def nasal_only(want, got):
    """'jing4' vs 'jin4': same initial, same tone, finals differing only by -in/-ing or -en/-eng."""
    if want == got or want[-1:] != got[-1:]:
        return False
    a, b = want[:-1], got[:-1]
    for x, y in (("ing", "in"), ("eng", "en")):
        if a.endswith(x) and b.endswith(y) and a[:-len(x)] == b[:-len(y)]:
            return True
        if a.endswith(y) and b.endswith(x) and a[:-len(y)] == b[:-len(x)]:
            return True
    return False


def same_syllable(want, got):
    """'li3' vs 'li4': the same syllable in another tone. Inside a listed name this is a
    spelling of the name (Whisper writes the female-name 莉 for 李 in 李雅), not evidence about
    the tone, so it is excused like a nasal-final variant, pass-with-note for a human ear (D83)."""
    return want != got and want[:-1] == got[:-1]


LATIN = re.compile(r"[A-Za-z][A-Za-z'’-]*(?:\s+[A-Za-z][A-Za-z'’-]*)*")


def latin_names(script):
    """[(name, Han characters before it)] for each run of Latin words in a Chinese line."""
    return [(m.group(0), len(_han(script[:m.start()]))) for m in LATIN.finditer(script)]


def name_substitute(script, heard, names, latin=None):
    """-> (heard with excused name spellings replaced by the script's, [notes]); notes is
    empty when nothing was excused. `heard` should already be normalize_heard()'s output.
    names: Chinese proper names (str); latin: {"Carter": ["卡特"], ...}."""
    latin = latin or {}
    a = _han(script)
    b = _han(heard)
    notes = []
    # Latin names: drop one listed transliteration at the name's place (±1 character)
    for name, at in latin_names(script):
        for word in [name] + name.split():
            for t in latin.get(word, []):
                hit = next((k for k in (at, at - 1, at + 1) if k >= 0 and b[k:k + len(t)] == t), None)
                if hit is not None:
                    b = b[:hit] + b[hit + len(t):]
                    notes.append(f"{word} heard as {t}")
                    break
    # Chinese names: nasal-final near-homophones inside a listed name take the script's characters
    spans = set()
    for n in names:
        for m in re.finditer(re.escape(n), a):
            spans.update(range(m.start(), m.end()))
    pa, pb = toned(a), toned(b)
    out = list(b)
    sm = difflib.SequenceMatcher(None, pa, pb, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "replace" or i2 - i1 != j2 - j1:
            continue
        if all(i1 + k in spans and (nasal_only(pa[i1 + k], pb[j1 + k]) or same_syllable(pa[i1 + k], pb[j1 + k]))
               for k in range(i2 - i1)):
            for k in range(i2 - i1):
                out[j1 + k] = a[i1 + k]
            name = next((n for n in names if a[i1] in n and any(m.start() <= i1 < m.end() for m in re.finditer(re.escape(n), a))), a[i1:i2])
            notes.append(f"{name}: {b[j1:j2]} ({' '.join(pb[j1:j2])}) heard for {a[i1:i2]} ({' '.join(pa[i1:i2])})")
    return "".join(out), notes


def load_names(root):
    """Chinese names from data/src/names.txt, Latin names from audio/names.json."""
    import json
    root = pathlib.Path(root)
    names = []
    src = root / "data" / "src" / "names.txt"
    if src.exists():
        for line in src.read_text(encoding="utf-8").splitlines():
            if line.strip() and not line.startswith("#"):
                parts = line.split("|")
                if len(parts) > 2 and parts[2].strip() == "name":
                    names.append(parts[0].strip())
    p = root / "audio" / "names.json"
    extra = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    names += extra.get("chinese", [])
    return sorted(set(names), key=len, reverse=True), extra.get("latin", {})
