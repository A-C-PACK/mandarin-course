"""Build data/lexicon.json and data/hsk2026.json.

Inputs
  data/src/hsk_words.txt   the 1,011 HSK 2026 level 1-3 items, curated by hand
  data/src/names.txt       course names and places (curated)
  data/src/extra_words.txt hand-written entries for course words CC-CEDICT lacks or gets wrong
  data/raw/cedict          CC-CEDICT (CC BY-SA 4.0) for the broader set and the char readings
  data/raw/complete.json   HSK 2021 levels (GF 0025-2021) per word
  ../radicals-site/cache/jieba_dict.txt   word frequencies (jieba, MIT) for segmentation
  ../hanzi-decoder/build/d character reading frequencies (Dong Chinese, CC BY-SA 4.0)

Run with the data venv (pypinyin is used only to choose between CC-CEDICT readings):
  .venv-data/bin/python tools/lexicon/build_lexicon.py
"""
import glob
import json
import math
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from pyutil import join_syllables, num_to_mark, tone_of  # noqa: E402
from sources import (ROOT, SRC, hsk2021_level, load_cedict, load_complete, load_hsk_chars,  # noqa: E402
                     load_hsk_items, load_handwriting, load_jieba_freq, load_jieba_pos)
import syllables  # noqa: E402

HAN = re.compile(r"^[㐀-鿿]+$")
POS_OK = {"n", "v", "adj", "adv", "mw", "pron", "num", "prep", "conj", "part", "intj", "time",
          "place", "phrase", "suffix", "prefix", "name"}
CED_POS_HINT = [(r"^to ", "v"), (r"^\(classifier|^classifier", "mw")]
# Broader set: CC-CEDICT words with at least this jieba frequency (plus all HSK 2.0/3.0 words)
FREQ_MIN = 300

# Phrase-like CC-CEDICT entries that would spoil GB/T word spacing or 一/不 display if used as
# segmentation units; the generator builds them from their parts instead.
NEG_PREFIX = ("不", "没")
SKIP_ALWAYS = {"是的", "好了", "极了", "我的", "你的", "他的", "的话儿", "一个", "这是", "那是",
               "有的是", "就是", "也是", "还是说", "都是", "只是说", "不是", "不会", "不能", "不要脸",
               "了不", "去了", "来了", "到了", "上了", "过了", "完了", "个人", "人家", "家人们",
               "有个", "一会", "一点", "点儿", "一天", "一次", "一年", "一下子", "这次", "那次",
               "这天", "那天", "这家", "那家", "这位", "那位", "这件", "那件", "这本", "那本",
               "这张", "那张", "这种", "那种", "哪种", "这条", "那条", "这样子", "我们俩"}
# Free phrases that CC-CEDICT lists as entries (D76): verb + object, adjective + noun and the like are written as
# separate words (GB/T 16159: 吃鱼 chī yú), unless the HSK 2026/2021 lists or 现代汉语词典 have them as one word
# (吃饭, 睡觉, 凉水 stay whole). The generator builds these from their parts. Keep this list in step with
# tools/tests/pinyin_cases.tsv and docs/ACCURACY_SWEEP.md §7.
FREE_PHRASES = {"喝茶"}
JIEBA_POS = {"n": "n", "v": "v", "vn": "v", "vd": "v", "a": "adj", "ad": "adj", "an": "adj", "d": "adv",
             "m": "num", "q": "mw", "r": "pron", "p": "prep", "c": "conj", "u": "part", "y": "part",
             "e": "intj", "o": "intj", "t": "time", "f": "place", "s": "place", "nr": "name",
             "ns": "name", "nt": "name", "nz": "name", "i": "phrase", "l": "phrase", "z": "adj",
             "b": "adj", "ng": "n", "vg": "v", "ag": "adj", "dg": "adv", "tg": "time"}
NEG_WORDS = {"不过", "不必", "不管", "不仅", "不少", "不断", "不然", "不如", "不安", "不满", "不幸",
             "不足", "不论", "不禁", "不料", "不免", "不止", "不只", "不光", "不便", "没错", "不得"}
ALT_PY = {"没": "méi", "有点儿": "yǒudiǎnr", "有时": "yǒushí"}
SKIP_FIRST_CHAR_PAIRS =set("这那哪每几两一")  # + a single-char measure word / noun


def clean_defs(defs):
    out = []
    for d in defs:
        if re.match(r"^(CL:|variant of|old variant|see |used in|abbr\. for|also pr\.|Taiwan pr\.|"
                    r"\(Tw\)|\(old\)|\(archaic\)|\(literary\)|\(dialect\)|surname |\(bound form\) see|"
                    r"also written|erhua variant of|\(Internet slang\)|\(slang\))", d):
            continue
        d = re.sub(r"\s*\[[^\]]*\]", "", d)
        d = re.sub(r"\b[^\s|/]+\|([^\s|/]+)", r"\1", d)
        d = re.sub(r"\(bound form\)\s*", "", d)
        d = re.sub(r"\((?:coll|colloquial|literary|formal|polite|Tw|old|loanword)\.?\)\s*", "", d)
        d = re.sub(r"\s*\(CL:[^)]*\)", "", d)
        d = d.replace("sb", "someone").replace("sth", "something")
        d = re.sub(r"\s+", " ", d).strip(" ;,")
        if d and d not in out:
            out.append(d)
    return out


def short_gloss(defs, limit=60):
    out = ""
    for d in defs:
        nxt = d if not out else out + "; " + d
        if len(nxt) > limit and out:
            break
        out = nxt
        if len(out) > limit * 0.6:
            break
    return out


def classifiers(defs):
    cl = []
    for d in defs:
        if d.startswith("CL:"):
            cl += re.findall(r"([一-鿿])\[", d)
    return cl


def read_curated(path):
    rows = []
    for line in Path(path).read_text().splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        while len(parts) < 5:
            parts.append("")
        rows.append(parts[:5])
    return rows


def syllabify(word, py):
    syl = syllables.split(py, len(word))
    if syl is None:
        raise ValueError(f"cannot split pinyin {py!r} for {word}")
    return syl


def written(word, nums, spaced_like=None):
    """Written pinyin for a word from numbered syllables; spaced_like keeps the curated spacing."""
    if spaced_like is not None:
        return spaced_like
    return join_syllables([num_to_mark(s) for s in nums])


def main():
    from pypinyin import Style, lazy_pinyin

    ced = load_cedict()
    comp = load_complete()
    freq = load_jieba_freq()
    jpos = load_jieba_pos()
    items = load_hsk_items()
    hsk_chars = load_hsk_chars()

    words = {}
    problems = []

    # ---------- 1. curated HSK items ----------
    rows = read_curated(SRC / "hsk_words.txt")
    if len(rows) != len(items):
        sys.exit(f"hsk_words.txt has {len(rows)} rows, syllabus has {len(items)}")
    hsk_list = []
    for it, (iid, py, pos, mw, en) in zip(items, rows):
        if iid != it["id"]:
            sys.exit(f"order mismatch: {iid} vs {it['id']}")
        w = it["word"]
        nums = syllabify(w, py)
        pos_l = [p for p in pos.split(",") if p]
        bad = [p for p in pos_l if p not in POS_OK]
        if bad:
            problems.append(f"{iid}: unknown pos {bad}")
        sense = {"id": iid, "py": py, "num": " ".join(nums), "en": en, "pos": pos_l,
                 "hsk": it["level"]}
        if mw:
            sense["mw"] = mw
        hsk_list.append({"id": iid, "word": w, "level": it["level"], "py": py, "en": en,
                         "alts": it["alts"]})
        e = words.get(w)
        if e is None:
            e = {"py": py, "num": " ".join(nums), "en": en, "pos": pos_l}
            if mw:
                e["mw"] = mw
            e["hsk"] = it["level"]
            e["hsk2021"] = hsk2021_level(comp.get(w, []))
            e["ids"] = [iid]
            e["src"] = "hsk"
            words[w] = e
        else:
            e["ids"].append(iid)
            e.setdefault("senses", []).append({k: v for k, v in sense.items() if k != "id"} | {"id": iid})
            e["hsk"] = min(e["hsk"], it["level"])
        for a in it["alts"]:  # 没 for 没（有）, 有点儿 for 有（一）点儿, 有时 for 有时（候）
            apy = ALT_PY[a]
            words[a] = {"py": apy, "num": " ".join(syllabify(a, apy)), "en": en, "pos": pos_l,
                        "hsk": it["level"], "hsk2021": hsk2021_level(comp.get(a, [])),
                        "ids": [iid], "src": "hsk", "variantOf": w}

    # ---------- 2. names and extra words (curated) ----------
    for fname, src in (("names.txt", "names"), ("extra_words.txt", "extra")):
        for w, py, pos, mw, en in read_curated(SRC / fname):
            nums = syllabify(w, py)
            e = words.get(w)
            if e and e.get("src") == "hsk":
                problems.append(f"{fname}: {w} is an HSK word; edit hsk_words.txt instead")
                continue
            words[w] = {"py": py, "num": " ".join(nums), "en": en,
                        "pos": [p for p in pos.split(",") if p], "hsk": None,
                        "hsk2021": hsk2021_level(comp.get(w, [])), "src": src}
            if mw:
                words[w]["mw"] = mw

    # ---------- 3. broader CC-CEDICT set ----------
    hsk_words_all = set(comp)  # every HSK 2.0 / 3.0 word (all levels)
    single_hsk = {w for w in words if len(w) == 1}
    added = 0
    for w, entries in ced.items():
        if w in words or not HAN.match(w):
            continue
        f = freq.get(w, 0)
        if len(w) > 1 and not (w in hsk_words_all or f >= FREQ_MIN):
            continue
        if len(w) == 1 and not (w in hsk_words_all or f >= FREQ_MIN):
            continue
        if w in SKIP_ALWAYS or w in FREE_PHRASES:
            continue
        if len(w) == 2 and w[0] in NEG_PREFIX and w[1] in single_hsk and w not in NEG_WORDS:
            continue
        if len(w) == 2 and w[0] in SKIP_FIRST_CHAR_PAIRS and w[1] in single_hsk:
            continue
        if len(w) == 3 and w[0] == w[2] and w[1] in "不没一":
            continue  # 是不是, 看一看: built by the generator (shì bu shì, kàn yi kàn)
        if w[0] == "第" and len(w) > 1 and w[1] in "一二三四五六七八九十两百千":
            continue  # 第一次 -> dì-yī cì
        if len(w) >= 2 and w.endswith("了") and w not in {"为了", "除了", "算了", "罢了"}:
            continue
        if len(w) >= 2 and w[-1] in "人话" and w[:-1] in words and "name" in words[w[:-1]]["pos"]:
            continue  # 美国人 -> Měiguó rén (GB/T), built from its parts
        # choose a reading: lowercase (common word) first, then the one pypinyin agrees with
        pp = " ".join(lazy_pinyin(w, style=Style.TONE3, neutral_tone_with_five=True)).replace("ü", "v")

        def key(e):
            n = e["num"].lower()
            loose = re.sub(r"\d", "", n) == re.sub(r"\d", "", pp)
            bad = all(d.startswith(("variant", "old variant", "surname", "see ", "used in"))
                      for d in e["defs"])
            return (bad, e["num"][:1].isupper(), n != pp, not loose)

        cands = sorted(entries, key=key)
        best = cands[0]
        defs = clean_defs(best["defs"])
        if not defs:
            continue
        nums = best["num"].split()
        if len(nums) != len(w) or any(not re.match(r"^[A-Za-z]+[1-5]$", s) for s in nums):
            continue
        proper = best["num"][:1].isupper()
        jp = JIEBA_POS.get(jpos.get(w, ""), "")
        e = {"py": join_syllables([num_to_mark(s) for s in nums]), "num": " ".join(nums),
             "en": short_gloss(defs), "pos": ["name"] if proper else ([jp] if jp else []), "hsk": None,
             "hsk2021": hsk2021_level(comp.get(w, [])), "src": "cedict"}
        cl = classifiers(best["defs"])
        if cl:
            e["mw"] = cl[0]
        alts = []
        for o in cands[1:]:
            od = clean_defs(o["defs"])
            if o["num"] != best["num"] and od and len(o["num"].split()) == len(w):
                alts.append({"py": join_syllables([num_to_mark(s) for s in o["num"].split()]),
                             "en": short_gloss(od, 40)})
        if alts:
            e["alt"] = alts[:3]
        words[w] = e
        added += 1

    # ---------- 4. frequencies (for segmentation) ----------
    floor = {"hsk": 2000, "names": 50000, "extra": 50000, "cedict": 0}
    for w, e in words.items():
        e["f"] = max(freq.get(w, 0), floor[e["src"]])

    # ---------- 5. character readings ----------
    dec = {}
    for fpath in glob.glob(str(Path.home() / "projects/hanzi-decoder/build/d/*.json")):
        dec.update(json.loads(Path(fpath).read_text()))
    # every character of the lexicon, the HSK lists, and every simplified character Dong Chinese
    # describes (so text outside the lexicon still gets a reading or a clear ambiguity error)
    chars_needed = set("".join(words)) | set(hsk_chars) | {c for c, e in dec.items() if e.get("p")}
    chars = {}
    for c in sorted(chars_needed):
        rd = []
        if c in dec and dec[c].get("p"):
            rd = [p for p, pct in dec[c]["p"] if pct >= 1]
        for e in ced.get(c, []):
            if e["num"][:1].islower():
                m = num_to_mark(e["num"])
                if m not in rd and e["num"][-1] != "5":
                    if not all(d.startswith(("variant", "old variant", "see ", "used in")) for d in e["defs"]):
                        rd.append(m)
        if not rd:
            rd = [num_to_mark(s) for s in lazy_pinyin(c, style=Style.TONE3)]
        chars[c] = rd

    # ---------- 6. checks: every HSK syllable is a known reading of its character ----------
    def toneless(s):
        return syllables.strip_marks(s).lower().replace("ü", "v")

    for it in hsk_list:
        w = it["word"]
        e = words[w]
        num_list = e["num"].split() if e["py"] == it["py"] else syllabify(w, it["py"])
        for c, s in zip(w, num_list):
            if s == "r5" and c == "儿":
                continue
            m = num_to_mark(s.lower())
            known = [r.lower() for r in chars.get(c, [])]
            if m not in known and not (s.endswith("5") and toneless(m) in {toneless(k) for k in known}):
                if not (c in "一不" and toneless(m) in ("yi", "bu")):
                    problems.append(f"{it['id']}: {c} read {m}, known {known}")

    out = {"_about": {
        "description": "Course lexicon: HSK 2026 levels 1-3 (curated), course names, and a broader "
                       "CC-CEDICT set for segmentation and glosses. Built by tools/lexicon/build_lexicon.py.",
        "fields": {"py": "written pinyin (citation tones, lexical neutral tones; 一/不 citation yī/bù - "
                         "the generator applies display sandhi)",
                   "num": "numbered syllables, one per character (儿化 儿 = r5)",
                   "en": "short learner gloss (US English)", "pos": "parts of speech",
                   "mw": "usual measure word (nouns)", "hsk": "2026 syllabus level (1-3) or null",
                   "hsk2021": "GF 0025-2021 level (1-6, 7 = 7-9) or null",
                   "ids": "HSK syllabus item ids", "senses": "further HSK senses of the same form",
                   "alt": "other CC-CEDICT readings", "f": "jieba frequency (segmentation weight)",
                   "src": "hsk | names | extra | cedict"},
        "licence": "CC-CEDICT-derived glosses: CC BY-SA 4.0 (see data/raw/SOURCES.md)"},
        "words": dict(sorted(words.items(), key=lambda kv: (kv[1]["src"] != "hsk", -kv[1]["f"], kv[0]))),
        "chars": chars}
    (ROOT / "data" / "lexicon.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))

    # ---------- 7. hsk2026.json (lists the other tools read) ----------
    gram = []
    for lv in (1, 2, 3):
        g = json.loads((ROOT / "data/raw/krmanik" / f"grammar2025-hsk{lv}.json").read_text())
        for i, x in enumerate(g, 1):
            gram.append({"code": f"G{lv}-{i:02d}", "level": lv, "type": x["类别"], "category": x["类别名称"],
                         "detail": x["细目"], "content": x["语法内容"]})
    hw = load_handwriting()
    hsk = {"_about": "HSK 2026 syllabus (新版HSK考试大纲, CLEC 2025) levels 1-3: words (with course pinyin and "
                     "glosses), characters, handwriting characters, grammar points (G codes per SYLLABUS.md).",
           "words": hsk_list,
           "chars": [{"char": c, "level": lv, "handwriting": c in hw} for c, lv in hsk_chars.items()],
           "grammar": gram}
    (ROOT / "data" / "hsk2026.json").write_text(json.dumps(hsk, ensure_ascii=False, indent=1))

    print(f"words: {len(words)} (hsk forms {sum(1 for e in words.values() if e['src']=='hsk')}, "
          f"cedict {added}); chars: {len(chars)}")
    print(f"{len(problems)} problems")
    for p in problems:
        print("  ", p)


if __name__ == "__main__":
    main()
