#!/usr/bin/env python3
"""Chinese text -> segmented words with pinyin, following the SYLLABUS §1 display policy.

Policy (SYLLABUS §1, PROGRESS D5):
  * tone marks; words written as units per GB/T 16159 (Zhōngguó rén, Lǐ Yǎ, dì-yī);
  * 一 and 不 written with their spoken tone (yí ge, bú shì, yì tiān); 一 keeps yī when
    counting, in ordinals, dates and digit strings and at the end of a phrase;
    X一X → yi, X不X → bu (neutral);
  * third-tone sandhi NOT marked (nǐ hǎo); neutral tones unmarked; 儿化 written -r;
  * inline overrides: {行|háng} or {中国|Zhōngguó} fix the reading of the enclosed text;
  * polyphonic characters (了 得 还 行 长 …) are resolved from the word they belong to
    (data/lexicon.json) or a context rule; when neither decides, AmbiguousReading is raised
    listing the character(s), so the content must add an override.

API
  annotate(text)  -> list of tokens {"text", "py", "syl", "zh", "src"}
                     py  = the written pinyin of the token (GB/T word or words)
                     syl = one display syllable per character ("" for none; 儿化 儿 = "r")
                     zh  = True for Chinese tokens; src = lexicon | rule | override | number | other
  to_line(text)   -> one line of written pinyin with ASCII punctuation, sentences capitalized
  CLI:  python3 tools/pinyin.py "我是美国人。"   (add --json for tokens)

Standard library only; data/lexicon.json is built by tools/lexicon/build_lexicon.py.
build/pinyin.mjs is a line-for-line port; tools/test_pinyin.py runs the shared cases on both.
"""
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data" / "lexicon.json"

TONES = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}
MARK2 = {ch: (b, t + 1) for b, row in TONES.items() for t, ch in enumerate(row)}
SYLLABLES = None  # loaded lazily (for splitting override pinyin)

HAN = re.compile(r"[〇㐀-䶿一-鿿豈-﫿]")
NUMERAL_DIGITS = "零〇一二三四五六七八九幺"  # 幺 yāo: "one" in phone and room numbers
NUMERAL_CHARS = set("零〇一二三四五六七八九幺十百千万亿两")
DIGIT_VAL = {c: i for i, c in enumerate("零一二三四五六七八九")} | {"〇": 0, "两": 2, "幺": 1}
PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "（": "(",
         "）": ")", "“": "\"", "”": "\"", "‘": "'", "’": "'", "《": "\"", "》": "\"", "…": "...",
         "—": "-", "·": "-", "～": "~", "「": "\"", "」": "\""}

DEGREE = {"很", "太", "非常", "真", "最", "更", "比较", "挺", "特别", "多", "这么", "那么", "有点儿",
          "有一点儿", "有点", "不", "好", "极", "越", "还", "够", "十分", "相当", "不太", "没有", "没",
          "那样", "这样", "越来越"}
DEMONSTRATIVE = {"这", "那", "哪", "每", "几", "多少", "第", "各", "某", "上", "下", "前", "后"}
SURNAMES = {"李": "Lǐ", "陈": "Chén", "张": "Zhāng", "刘": "Liú", "周": "Zhōu", "马": "Mǎ",
            "黄": "Huáng", "王": "Wáng", "赵": "Zhào", "孙": "Sūn", "杨": "Yáng", "吴": "Wú",
            "林": "Lín", "高": "Gāo", "谢": "Xiè", "徐": "Xú", "朱": "Zhū", "胡": "Hú", "郭": "Guō",
            "何": "Hé", "罗": "Luó", "宋": "Sòng", "白": "Bái", "钱": "Qián", "丁": "Dīng"}
TITLES = {"阿姨", "老师", "医生", "师傅", "先生", "女士", "小姐", "经理", "叔叔", "奶奶", "爷爷",
          "大夫", "同学", "总", "教授", "大爷", "大妈", "姐", "哥", "主任", "校长"}
SUFFIX_NEUTRAL = {"上": "shang", "里": "li"}  # after a noun: 桌子上 zhuōzi shang, 家里 jiā li


class AmbiguousReading(ValueError):
    def __init__(self, items, text):
        self.items = items  # list of (char, context, candidates)
        msg = "; ".join(f"{c} in “{ctx}” ({'/'.join(cands)})" for c, ctx, cands in items)
        super().__init__(f"ambiguous reading, add an override like {{字|pīnyīn}}: {msg}  [{text}]")


class UnknownCharacter(ValueError):
    pass


# ---------------------------------------------------------------- pinyin helpers
def num_to_mark(s):
    m = re.match(r"^([A-Za-zü:]+?)([1-5])?$", s)
    if not m:
        return s
    body, tone = m.group(1), int(m.group(2) or 5)
    cap = body[0].isupper()
    t = body.lower().replace("u:", "ü").replace("v", "ü")
    if tone != 5:
        if "a" in t:
            i = t.index("a")
        elif "e" in t:
            i = t.index("e")
        elif "ou" in t:
            i = t.index("o")
        else:
            idx = [k for k, c in enumerate(t) if c in "aeiouü"]
            if idx:
                i = idx[-1]
            else:
                return t
        t = t[:i] + TONES[t[i]][tone - 1] + t[i + 1:]
    return t[0].upper() + t[1:] if cap else t


def mark_to_num(s):
    tone, out = 5, []
    for c in s:
        lc = c.lower()
        if lc in MARK2:
            b, tone = MARK2[lc]
            out.append(b.upper() if c != lc else b)
        else:
            out.append(c)
    return "".join(out).replace("ü", "v").replace("Ü", "V") + str(tone)


def tone(num):
    return int(num[-1]) if num and num[-1].isdigit() else 5


def with_tone(num, t):
    return re.sub(r"[1-5]$", "", num) + str(t)


def strip_marks(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def join_written(sylls):
    """Join display syllables into one written word, with apostrophes before a/o/e."""
    out = ""
    for k, s in enumerate(sylls):
        if not s:
            continue
        if out and k and strip_marks(s[0]).lower() in "aoe":
            out += "'"
        out += s
    return out


def _split(py, n):
    """Split written pinyin into exactly n syllables (numbered; erhua 'r' counts as one).
    Returns (nums, starts, hyphens): starts = syllable index where each written word begins."""
    global SYLLABLES
    if SYLLABLES is None:
        SYLLABLES = set((ROOT / "tools/lexicon/syllables.txt").read_text().split()) | {"r"}
    py = py.strip()
    chunks = re.split(r"([\s\-]+)", py)
    words, hyph = [], []
    for k in range(0, len(chunks), 2):
        if chunks[k]:
            words.append(chunks[k])
            hyph.append(k > 0 and "-" in chunks[k - 1])
    per = []  # options per written word; a word may contain apostrophes
    for wd in words:
        opts = [[]]
        for part in [p for p in re.split(r"['’]", wd) if p]:
            low = [strip_marks(c).lower().replace("ü", "v") or c for c in part]
            popts = []

            def rec(i, acc):
                if len(popts) > 30:
                    return
                if i == len(part):
                    popts.append(acc)
                    return
                for j in range(min(len(part), i + 6), i, -1):
                    b = "".join(low[i:j])
                    if b in SYLLABLES and not (b == "r" and (not acc or j != len(part))):
                        rec(j, acc + [mark_to_num(part[i:j])])
            rec(0, [])
            popts.sort(key=lambda r: (len(r), sum(1 for x in r[1:] if x[0].lower() in "aoe")))
            opts = [o + q for o in opts for q in popts]
        opts.sort(key=lambda r: (len(r), sum(1 for x in r[1:] if x[0].lower() in "aoe")))
        per.append(opts)
    res = None

    def rec2(k, acc, counts):
        nonlocal res
        if res is not None:
            return
        if k == len(per):
            if len(acc) == n:
                res = (acc, counts)
            return
        for o in per[k]:
            if len(acc) + len(o) <= n:
                rec2(k + 1, acc + o, counts + [len(o)])
    rec2(0, [], [])
    if res is None:
        raise ValueError(f"cannot split pinyin {py!r} into {n} syllables")
    nums, counts = res
    starts, k = [], 0
    for c in counts:
        starts.append(k)
        k += c
    return nums, starts, hyph


def split_written(py, n):
    return _split(py, n)[0]


def groups_of(py, n):
    _, starts, hyph = _split(py, n)
    return starts, hyph


# ---------------------------------------------------------------- data
class Lexicon:
    def __init__(self, path=LEXICON):
        d = json.loads(Path(path).read_text())
        self.words = d["words"]
        self.chars = d["chars"]
        self.maxlen = max(len(w) for w in self.words)
        total = sum(e.get("f", 0) for e in self.words.values()) or 1
        self.logtotal = math.log(total)
        self._groups = {}

    def entry(self, w):
        return self.words.get(w)

    def score(self, w):
        e = self.words.get(w)
        f = e.get("f", 0) if e else 0
        return math.log(f + 1) - self.logtotal

    def word_groups(self, w):
        """(starts, hyphen flags) of the lexicon written form, cached."""
        if w not in self._groups:
            e = self.words[w]
            py = e["py"]
            if " " in py or "-" in py:
                self._groups[w] = groups_of(py, len(w))
            else:
                self._groups[w] = ([0], [False])
        return self._groups[w]


_LEX = None


def lexicon():
    global _LEX
    if _LEX is None:
        _LEX = Lexicon()
    return _LEX


# ---------------------------------------------------------------- tokenizing
OVERRIDE = re.compile(r"\{([^{}|]+)\|([^{}]+)\}")


def _pieces(text):
    """Split into ('zh', run) / ('ovr', chars, py) / ('other', text) pieces."""
    out, pos = [], 0
    for m in OVERRIDE.finditer(text):
        out += _plain(text[pos:m.start()])
        out.append(("ovr", m.group(1), m.group(2)))
        pos = m.end()
    out += _plain(text[pos:])
    return out


def _plain(s):
    out, buf, kind = [], "", None
    for c in s:
        k = "zh" if HAN.match(c) else "other"
        if k != kind and buf:
            out.append((kind, buf))
            buf = ""
        kind = k
        buf += c
    if buf:
        out.append((kind, buf))
    return out


def _is_number(s):
    """A Chinese numeral string the generator writes itself (二十五, 一百零八, 一九九八)."""
    if len(s) < 2 or any(c not in NUMERAL_CHARS for c in s):
        return False
    if all(c in NUMERAL_DIGITS for c in s):
        return True  # digit string (years, phone numbers)
    if s[0] not in "一二三四五六七八九两十":
        return False
    if "两" in s[1:]:
        return False
    if any(a in NUMERAL_DIGITS and b in NUMERAL_DIGITS and a != "零" and b != "零" for a, b in zip(s, s[1:])):
        return _approx(s)
    return True


def _approx(s):
    """两三, 七八: neighboring numbers used for 'about' (G3-96)."""
    return len(s) == 2 and abs(DIGIT_VAL.get(s[0], -9) - DIGIT_VAL.get(s[1], -9)) == 1 and s[0] != "零"


def _aabb(w, lex):
    """高高兴兴, 干干净净: a reduplicated two-syllable adjective."""
    if len(w) != 4 or w[0] != w[1] or w[2] != w[3]:
        return False
    e = lex.entry(w[0] + w[2])
    return bool(e) and "adj" in e.get("pos", [])


def segment(run, lex):
    """Max-probability segmentation of a Han run over the lexicon (+ numerals)."""
    n = len(run)
    best = [(-1e18, -1)] * (n + 1)
    best[0] = (0.0, -1)
    num_score = math.log(200000) - lex.logtotal
    for i in range(n):
        if best[i][0] <= -1e17:
            continue
        for j in range(i + 1, min(n, i + lex.maxlen) + 1):
            w = run[i:j]
            if w in lex.words:
                sc = lex.score(w)
            elif j == i + 1:
                sc = -lex.logtotal - 5  # unknown single character
            elif _is_number(w):
                sc = num_score
            elif _aabb(w, lex):
                sc = num_score
            else:
                continue
            if _is_number(w) and w in lex.words:
                sc = max(sc, num_score)
            # a lone number-word with a following place/measure is handled by the number path
            cand = best[i][0] + sc
            if cand > best[j][0]:
                best[j] = (cand, i)
    out, j = [], n
    while j > 0:
        i = best[j][1]
        out.append(run[i:j])
        j = i
    return out[::-1]


# ---------------------------------------------------------------- the main pass
class Tok:
    __slots__ = ("text", "nums", "src", "pos", "starts", "hyph", "zh", "fixed", "proper")

    def __init__(self, text, nums=None, src="lexicon", pos=(), zh=True):
        self.text, self.nums, self.src, self.pos, self.zh = text, nums, src, list(pos), zh
        self.starts, self.hyph, self.fixed, self.proper = [0], [False], False, False


def _number_nums(s):
    nums = []
    for c in s:
        nums.append({"零": "ling2", "〇": "ling2", "一": "yi1", "二": "er4", "三": "san1", "四": "si4",
                     "五": "wu3", "六": "liu4", "七": "qi1", "八": "ba1", "九": "jiu3", "幺": "yao1", "十": "shi2",
                     "百": "bai3", "千": "qian1", "万": "wan4", "亿": "yi4", "两": "liang3"}[c])
    return nums


def _number_groups(s):
    """GB/T: write groups split after 亿/万/千/百 and around 零: 六百 五十三, 一千 零 八十."""
    if all(c in NUMERAL_DIGITS for c in s):
        return [0], [False]
    if _approx(s):
        return [0, 1], [False, True]
    starts = [0]
    for k in range(1, len(s)):
        if s[k - 1] in "亿万千百" or s[k] == "零" or s[k - 1] == "零":
            starts.append(k)
    return starts, [False] * len(starts)


AMBIG = set("得地还长只种空相调倒行重干着过数背量应差转结便当处为")


def _resolve_single(c, prev, nxt, lex):
    """Reading (numbered) for a single-character token, or None if ambiguous."""
    pt = prev.text if prev else ""
    nt = nxt.text if nxt else ""
    ppos = set(prev.pos) if prev else set()
    npos = set(nxt.pos) if nxt else set()
    pnum = bool(pt) and (pt[-1] in NUMERAL_CHARS or pt in DEMONSTRATIVE)
    end = nxt is None or not nxt.zh
    if c == "了":
        return "le5"
    if c == "的":
        return "de5"
    if c == "着":
        if pt in ("找", "猜") and (nt in ("了", "") or end):
            return "zhao2"
        return "zhe5"
    if c == "过":
        return "guo5" if prev and prev.zh and ppos & {"v", "adj"} and len(pt) == 1 else "guo4"
    if c == "得":
        if prev and prev.zh and (ppos & {"v", "adj"}) and not (ppos & {"pron", "name"}):
            return "de5"
        if prev and ppos & {"pron", "name"} and nt == "了":
            return "de2"  # 我得了第一名
        if prev and (ppos & {"pron", "name"} or pt in {"也", "还", "就", "都", "可", "真", "一定", "总", "又"}) \
                and nxt and ("v" in npos or ppos & {"pron", "name"} or nt in {"去", "走", "来", "做", "买", "吃", "说"}):
            return "dei3"
        return None
    if c == "地":
        if prev and (ppos & {"adj", "adv", "phrase"} or (len(pt) >= 2 and pt[0] == pt[1])) and nxt and \
                nt not in {"上", "下", "里", "方", "面"}:
            return "de5"
        if pt in {"在", "到", "从", "上", "这", "那", "一", "块", "片"} or nt in {"上", "下", "里", "方"}:
            return "di4"
        return None
    if c == "还":
        if nxt and nxt.zh and (npos & {"v", "adj", "adv", "num"} or nt in
                              {"是", "有", "没", "没有", "要", "在", "不", "很", "可以", "会", "能", "想", "得", "好", "行", "早", "小"}):
            return "hai2"
        if nxt and nxt.zh and (npos & {"pron", "n", "name"}):
            return "huan2"
        return None
    if c == "行":
        return "hang2" if pnum else "xing2"
    if c == "长":
        if pt in DEGREE or pt in {"多", "很"} or nt in {"的", "时间"}:
            return "chang2"
        if nt in {"得", "大", "高"}:
            return "zhang3"
        return None
    if c == "只":
        # cited alone (a word list, "个、只、口", a heading) it is the HSK 1 measure word zhī, not "only" (Audit 04 E1)
        if (not prev or not prev.zh) and (not nxt or not nxt.zh):
            return "zhi1"
        if pt and (pt[-1] in NUMERAL_CHARS or pt in {"每", "几"}):
            return "zhi1"
        if pt in {"这", "那", "哪"}:
            return "zhi1" if npos & {"n"} and not npos & {"v", "adv"} else "zhi3"
        return "zhi3"
    # 转 alone is zhuǎn (pass on, transfer: 微信转你十一块); zhuàn only for turning round and round (转圈, 转转)
    if c == "转":
        return "zhuan4" if nt == "圈" or pt == "转" or nt == "转" else "zhuan3"
    if c == "种":
        if pnum or pt in {"各", "哪", "多少", "这", "那", "每"}:
            return "zhong3"
        if nxt and ("n" in npos) and not pnum:
            return "zhong4"
        return None
    if c == "空":
        if pt in {"有", "没", "没有"}:
            return "kong4"
        if pt in DEGREE or nt in {"的", "了"}:
            return "kong1"
        return None
    if c == "重":
        if pt in DEGREE or end or nt in {"的", "了", "吗", "不", "吧", "极"}:
            return "zhong4"
        if nxt and "v" in npos and "adj" not in npos:
            return "chong2"
        return "zhong4"
    if c == "干":
        return "gan1" if pt in DEGREE else "gan4"
    if c == "数":
        return "shu3"
    if c == "差":
        return "cha4"
    if c == "便":
        return "bian4"
    if c == "当":
        return "dang1"
    if c == "处":
        return "chu4"
    if c == "为":
        return "wei4"
    if c in AMBIG:
        return None
    e = lex.entry(c)
    if e and len(e["num"].split()) == 1:
        return e["num"]
    rd = lex.chars.get(c)
    if rd:
        return mark_to_num(rd[0])
    return None


def annotate(text, lex=None):
    lex = lex or lexicon()
    toks = []
    for piece in _pieces(text):
        if piece[0] == "ovr":
            chars, py = piece[1], piece[2]
            n = len([c for c in chars if HAN.match(c)])
            t = Tok(chars, split_written(py, n), src="override")
            t.starts, t.hyph = groups_of(py, n)
            t.fixed = True
            t.pos = lex.entry(chars)["pos"] if lex.entry(chars) else []
            toks.append(t)
        elif piece[0] == "other":
            toks.append(Tok(piece[1], None, src="other", zh=False))
        else:
            for w in segment(piece[1], lex):
                e = lex.entry(w)
                if _is_number(w):
                    t = Tok(w, _number_nums(w), src="number", pos=["num"])
                    t.starts, t.hyph = _number_groups(w)
                elif not e and _aabb(w, lex):
                    x, y = lex.entry(w[0] + w[2])["num"].split()
                    t = Tok(w, [x, x, y, y], pos=["adj"])
                elif e and len(w) > 1:
                    t = Tok(w, e["num"].split(), pos=e.get("pos", []))
                    t.starts, t.hyph = lex.word_groups(w)
                    t.proper = e["py"][:1].isupper()
                else:
                    t = Tok(w, None, pos=e.get("pos", []) if e else [])
                toks.append(t)

    # merge 第 + number (dì-yī), surname + title, 小/老 + surname; 儿化
    toks = _merge(toks, lex)

    # single characters: readings by rule
    ambiguous = []
    for k, t in enumerate(toks):
        if t.zh and t.nums is None:
            prev = toks[k - 1] if k and toks[k - 1].zh else None
            nxt = toks[k + 1] if k + 1 < len(toks) and toks[k + 1].zh else None
            r = _resolve_single(t.text, prev, nxt, lex)
            if r is None:
                if t.text not in lex.chars:
                    raise UnknownCharacter(f"no reading for {t.text} in “{text}”")
                ctx = "".join(x.text for x in toks[max(0, k - 2):k + 3])
                ambiguous.append((t.text, ctx, lex.chars[t.text]))
                t.nums = [mark_to_num(lex.chars[t.text][0])]
            else:
                t.nums = [r]
                t.src = "rule" if t.text in AMBIG or t.text in "了的着过" else "lexicon"
    if ambiguous:
        raise AmbiguousReading(ambiguous, text)

    _context_rules(toks, lex)
    return [_render(t) for t in toks]


def _given_name(run, lex):
    """叫王芳 -> Wáng Fāng: surname + given name (1-2 characters), each capitalized (GB/T 16159)."""
    nums = [mark_to_num(SURNAMES[run[0]])]
    for c in run[1:]:
        rd = lex.chars.get(c)
        if not rd:
            return None
        nums.append(mark_to_num(rd[0]))
    nums[1] = nums[1][:1].upper() + nums[1][1:]
    m = Tok(run, nums, src="rule", pos=["name"])
    m.starts, m.hyph, m.proper = [0, 1], [False, False], True
    return m


def _merge(toks, lex):
    out = []
    k = 0
    while k < len(toks):
        t = toks[k]
        nxt = toks[k + 1] if k + 1 < len(toks) else None
        prv = out[-1] if out and out[-1].zh else None
        # digit strings (phone and room numbers) are read digit by digit: yāo sān bā; years stay joined
        if t.zh and t.src == "number" and len(t.text) >= 3 and all(c in NUMERAL_DIGITS for c in t.text) and \
                not (nxt and nxt.zh and nxt.text[:1] == "年"):
            t.starts, t.hyph = list(range(len(t.text))), [False] * len(t.text)
        # 姓 + surname: 我姓李 -> xìng Lǐ
        if t.zh and t.text in SURNAMES and prv and prv.text.endswith("姓"):
            m = Tok(t.text, [mark_to_num(SURNAMES[t.text])], src="rule", pos=["name"])
            m.proper = True
            out.append(m)
            k += 1
            continue
        # title + surname, as in the wrong-order distractor 阿姨王 -> āyí Wáng (a surname closing the phrase)
        if t.zh and t.text in SURNAMES and prv and prv.text in TITLES and (nxt is None or not nxt.zh):
            m = Tok(t.text, [mark_to_num(SURNAMES[t.text])], src="rule", pos=["name"])
            m.proper = True
            out.append(m)
            k += 1
            continue
        # 第 + number -> dì-yī
        if t.zh and t.text == "第" and nxt and nxt.zh and (nxt.src == "number" or
                                                          (len(nxt.text) == 1 and nxt.text in NUMERAL_CHARS)):
            nn = nxt.nums or _number_nums(nxt.text)
            m = Tok("第" + nxt.text, ["di4"] + nn, src="number", pos=["num"])
            st, hy = (nxt.starts, nxt.hyph) if nxt.src == "number" else ([0], [False])
            m.starts = [0] + [s + 1 for s in st]
            m.hyph = [False, True] + hy[1:]
            out.append(m)
            k += 2
            continue
        # surname + title (张阿姨 Zhāng āyí), 小/老 + surname (小陈 Xiǎo Chén)
        if t.zh and t.text in SURNAMES and nxt and nxt.zh and nxt.text in TITLES:
            m = Tok(t.text, [mark_to_num(SURNAMES[t.text])], src="rule", pos=["name"])
            m.proper = True
            out.append(m)
            k += 1
            continue
        # 叫 + surname + given name (not a known name, no title): 我叫王芳 -> Wáng Fāng
        if t.zh and t.text[:1] in SURNAMES and prv and prv.text == "叫" and \
                not (t.nums and t.nums[0][:1].isupper()):
            j, run = k, ""
            while j < len(toks) and toks[j].zh and len(run + toks[j].text) <= 3 and toks[j].text not in TITLES:
                run += toks[j].text
                j += 1
            if 2 <= len(run) <= 3 and (j == len(toks) or not toks[j].zh):
                m = _given_name(run, lex)
                if m:
                    out.append(m)
                    k = j
                    continue
        if t.zh and t.text in ("小", "老") and nxt and nxt.zh and nxt.text in SURNAMES and \
                not (k + 2 < len(toks) and toks[k + 2].zh and toks[k + 2].text in TITLES):
            m = Tok(t.text + nxt.text, [("Xiao3" if t.text == "小" else "Lao3"),
                                         mark_to_num(SURNAMES[nxt.text])], src="rule", pos=["name"])
            m.starts, m.hyph, m.proper = [0, 1], [False, False], True
            out.append(m)
            k += 2
            continue
        # 儿化: a lone 儿 after a Chinese token attaches to it as -r
        if t.zh and t.text == "儿" and out and out[-1].zh and out[-1].text[-1] != "儿":
            p = out[-1]
            if p.nums is None:  # resolve the single character first
                r = _resolve_single(p.text, out[-2] if len(out) > 1 and out[-2].zh else None, None, lex)
                p.nums = [r] if r else None
            if p.nums is not None:
                p.text += "儿"
                p.nums = p.nums + ["r5"]
                k += 1
                continue
        out.append(t)
        k += 1
    return out


def _flat(toks):
    """(token index, syllable index, char, num) for every Chinese syllable, in order."""
    out = []
    for ti, t in enumerate(toks):
        if t.zh and t.nums:
            for si, (c, n) in enumerate(zip(t.text, t.nums)):
                out.append([ti, si, c, n])
    return out


def _underlying(c, n, lex):
    if tone(n) != 5:
        return tone(n)
    rd = lex.chars.get(c)
    return tone(mark_to_num(rd[0])) if rd else 5


def _context_rules(toks, lex):
    # neutral 个 after a number or demonstrative; 上/里 after a noun
    for k, t in enumerate(toks):
        if not t.zh or t.fixed:
            continue
        prev = toks[k - 1] if k and toks[k - 1].zh else None
        if t.text == "个":
            t.nums = ["ge5"]  # the measure word is unstressed: yí ge, zhè ge, shì ge
        if t.text in SUFFIX_NEUTRAL and prev and "n" in prev.pos and "v" not in prev.pos:
            t.nums = [SUFFIX_NEUTRAL[t.text] + "5"]
        # reduplicated one-syllable verbs: 看看 -> kànkan
        if prev and len(t.text) == 1 and prev.text == t.text and "v" in t.pos and "adj" not in t.pos:
            t.nums = [with_tone(t.nums[0], 5)]
        # 早点 before a verb is 早 + 点(儿), "a bit earlier": two words (zǎo diǎn xiūxi), not 早点 "breakfast" (Audit 04 N10)
        nxt = toks[k + 1] if k + 1 < len(toks) and toks[k + 1].zh else None
        if t.text == "早点" and nxt and "v" in nxt.pos:
            t.starts, t.hyph = [0, 1], [False, False]

    flat = _flat(toks)
    for i, (ti, si, c, n) in enumerate(flat):
        t = toks[ti]
        if t.fixed or c not in "一不":
            continue
        base = re.sub(r"\d$", "", n).lower()
        if base not in ("yi", "bu") or (c == "一" and base != "yi") or (c == "不" and base != "bu"):
            continue
        if tone(n) == 5:
            continue  # lexical neutral (对不起, 看一看 in the lexicon)
        prevc = flat[i - 1][2] if i and flat[i - 1][0] in (ti, ti - 1) else None
        nxt = flat[i + 1] if i + 1 < len(flat) and flat[i + 1][0] in (ti, ti + 1) else None
        # only the same or the adjacent Chinese token counts (punctuation and Latin break it)
        nextc = nxt[2] if nxt else None
        if c == "一":
            if t.src == "lexicon" and len(t.text) > 1 and t.text in YI_KEEP:
                continue
            if prevc and nextc and prevc == nextc and prevc not in NUMERAL_CHARS:
                flat[i][3] = "yi5"  # 看一看
            elif t.src == "number" and t.text[0] == "第":
                pass
            elif prevc and (prevc in NUMERAL_CHARS or prevc == "第"):
                pass
            elif nextc is None or (nextc in NUMERAL_CHARS and nextc not in "百千万亿"):
                pass
            elif t.src == "number" and all(x in NUMERAL_DIGITS for x in t.text):
                pass
            else:
                u = _underlying(nextc, nxt[3], lex)
                flat[i][3] = "yi2" if u == 4 else "yi4"
        else:
            if prevc and nextc and prevc == nextc:
                flat[i][3] = "bu5"  # 是不是, 好不好
            elif nextc and _underlying(nextc, nxt[3], lex) == 4:
                flat[i][3] = "bu2"
    for ti, si, c, n in flat:
        toks[ti].nums[si] = n


YI_KEEP = {"一月", "一号", "一楼", "一等座", "一年级", "统一", "唯一", "万一", "一一", "星期一", "周一",
           "十一月", "十一", "第一"}


def _render(t):
    if not t.zh:
        return {"text": t.text, "py": t.text, "syl": [], "zh": False, "src": "other"}
    disp = [num_to_mark(n) if n != "r5" else "r" for n in t.nums]
    # written form: groups split at t.starts
    groups = []
    starts = list(t.starts) + [len(disp)]
    for g in range(len(starts) - 1):
        groups.append(join_written(disp[starts[g]:starts[g + 1]]))
    py = groups[0] if groups else ""
    for g in range(1, len(groups)):
        py += ("-" if t.hyph[g] else " ") + groups[g]
    syl = []
    for c, s in zip(t.text, disp):
        syl.append(s)
    return {"text": t.text, "py": py, "syl": syl, "zh": True, "src": t.src}


CLOSERS = set("，。？！、：；）”’》」…～")
OPENS = set("（“‘《「")


def fill_blanks(text, fills=(), lex=None):
    """A blank (___) stands for the word that fills it: 一 or 不 right before it takes its spoken tone from
    that word (我有一___哥哥 + 个 -> {一|yí}___). Fills are given in order; a blank without one is left alone."""
    fills = list(fills)
    k = [0]

    def rep(m):
        c = m.group(1)
        fill = fills[k[0]] if k[0] < len(fills) else None
        k[0] += 1
        if not c or not fill:
            return m.group(0)
        fill = re.sub(r"\{([^|{}]+)\|[^{}]+\}", r"\1", fill)
        syl = [s for t in annotate(c + fill, lex) for s in t["syl"]]
        return f"{{{c}|{syl[0]}}}___" if syl else m.group(0)
    return re.sub(r"([一不]?)___", rep, text)


def to_line(text, lex=None):
    """One line of written pinyin: words spaced, ASCII punctuation, sentences capitalized."""
    toks = annotate(text, lex)
    out = ""
    glue = True  # no space before the next word (start of line or after an opener)
    for t in toks:
        if t["zh"]:
            if not glue:
                out += " "
            out += t["py"]
            glue = False
            continue
        for run in re.findall(r"\s+|[^\s%s]+|[%s]" % (re.escape("".join(CLOSERS | OPENS)),
                                                       re.escape("".join(CLOSERS | OPENS))), t["text"]):
            if run.isspace():
                glue = False
            elif run in CLOSERS:
                out = out.rstrip() + PUNCT.get(run, run)
                glue = False
            elif run in OPENS:
                if out and not out.endswith(" "):
                    out += " "
                out += PUNCT.get(run, run)
                glue = True
            else:  # Latin words, digits, ASCII punctuation: kept as written
                if not glue and out and not out.endswith(" ") and run[0] not in ",.?!:;)":
                    out += " "
                out += run
                glue = False
    out = re.sub(r"\s+", " ", out).strip().replace("......", "...")
    # capitals start a sentence only: a colon doesn't end one, except before a quotation it opens
    # (a "!" or "?" before an ellipsis still ends its sentence: "Kěyǐ!... Lái", Audit 04 E10)
    out = re.sub(r"(^[(\"]?|(?<!\.\.)[.?!]\s+[(\"]?|[?!]\.\.\.\s+[(\"]?|:\s+[\"(])([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü])",
                 lambda m: m.group(1) + m.group(2).upper(), out)
    # ...and after a speaker or field label: one or two words that are the whole sentence so far ("A: Nǐ hǎo.")
    out = re.sub(r"(^|[.?!]\s+)([(\"]?[^\s.?!:]+(?: [^\s.?!:]+)?):(\s+)([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü])",
                 lambda m: m.group(1) + m.group(2) + ":" + m.group(3) + m.group(4).upper(), out)
    return out


def main(argv):
    as_json = "--json" in argv
    args = [a for a in argv if a != "--json"]
    if not args:
        args = [sys.stdin.read()]
    for a in args:
        try:
            if as_json:
                print(json.dumps(annotate(a), ensure_ascii=False))
            else:
                print(to_line(a))
        except (AmbiguousReading, UnknownCharacter) as e:
            print(f"ERROR: {e}", file=sys.stderr)
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
