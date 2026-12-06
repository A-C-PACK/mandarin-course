#!/usr/bin/env python3
"""Coverage of the HSK 2026 syllabus by the built content, forward use, and the can-do map.

  python3 tools/coverage.py              # text report
  python3 tools/coverage.py --json FILE  # also write the full report as JSON
  python3 tools/coverage.py --strict     # exit 1 on forward use (for the build / QA)

Reads (interface documented in docs/LANGUAGE_DATA.md):
  content/course.js         export const course: levels → units → lessons {id, cd, cando}, exams
  content/lessons/<id>.js   export default {teaches: {words, chars, grammar, patterns}, …}
  content/tests/uNN.js, content/tests/hsk1.js …   export default {sections: [{cando: [lesson ids], …}]}
  data/hsk2026.json, data/lexicon.json, data/plan/assignment.json, SYLLABUS.md
Chinese text is every string in a lesson/test except `teaches`: strings that are mostly Chinese
are Chinese markup; in English strings only [[…]] spans are Chinese. Markup handled:
{字|pīnyīn} (text kept), {{词|gloss}} (glossed: never forward use), ((English)) and <<pinyin>>
(dropped), ** and ^^ (dropped).
Runs on an empty or draft content set (lessons not yet written fall back to the plan in
data/plan/assignment.json, and the report says so).
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import pinyin  # noqa: E402

HAN = re.compile(r"[㐀-鿿]")
LESSON_ORDER = None


# ---------------------------------------------------------------- loading
def node_bin():
    for c in (shutil.which("node"), os.path.expanduser("~/tools/node/bin/node")):
        if c and os.path.exists(c):
            return c
    return None


def load_content():
    """{course, lessons: {id: obj}, tests: {name: obj}} via Node (content files are ES modules)."""
    cdir = Path(os.environ.get("ZH_CONTENT_DIR", ROOT / "content"))
    out = {"course": None, "lessons": {}, "tests": {}, "errors": []}
    if not cdir.exists():
        return out
    node = node_bin()
    if not node:
        out["errors"].append("node not found: content not read")
        return out
    files = {"course": str(cdir / "course.js")} if (cdir / "course.js").exists() else {}
    for sub in ("lessons", "tests"):
        for f in sorted((cdir / sub).glob("*.js")) if (cdir / sub).exists() else []:
            files[f"{sub}/{f.stem}"] = str(f)
    script = r"""
import { pathToFileURL } from 'node:url';
const files = JSON.parse(process.argv[1]); const out = {}; const errors = [];
for (const [k, f] of Object.entries(files)) {
  try { const m = await import(pathToFileURL(f).href); out[k] = k === 'course' ? (m.course ?? m.default) : m.default; }
  catch (e) { errors.push(k + ': ' + e.message); }
}
console.log(JSON.stringify({ out, errors }));
"""
    res = subprocess.run([node, "--input-type=module", "-e", script, json.dumps(files)],
                         capture_output=True, text=True, cwd=ROOT)
    if res.returncode:
        out["errors"].append(res.stderr.strip()[:500])
        return out
    data = json.loads(res.stdout)
    out["errors"] += data["errors"]
    for k, v in data["out"].items():
        if k == "course":
            out["course"] = v
        elif k.startswith("lessons/"):
            out["lessons"][k[8:]] = v
        else:
            out["tests"][k[6:]] = v
    return out


def course_lessons(course):
    """[(lesson id, unit n, level id, cd, cando)] in course order (from course.js, else the plan)."""
    rows = []
    if course:
        for lv in course.get("levels", []):
            for u in lv.get("units", []):
                for l in u.get("lessons", []):
                    rows.append((l["id"], u["n"], lv["id"], l.get("cd"), l.get("cando")))
    else:
        plan = json.loads((ROOT / "data/plan/assignment.json").read_text())
        for lid, l in plan["lessons"].items():
            rows.append((lid, int(lid.split("-")[0]), f"hsk{l['level']}", None, None))
    return rows


# ---------------------------------------------------------------- text extraction
GLOSSED = re.compile(r"\{\{([^{}|]+)(?:\|[^{}]*)?\}\}")
OVERRIDE = re.compile(r"\{([^{}|]+)\|[^{}]*\}")
EMBED = re.compile(r"\[\[(.+?)\]\]")


def strip_markup(s):
    """-> (plain Chinese text, glossed words). Names fixed with capitalized pinyin
    ({王芳|Wáng Fāng}) count as glossed: the pinyin introduces them."""
    glossed = GLOSSED.findall(s)
    glossed += [m.group(1) for m in re.finditer(r"\{([^{}|]+)\|([A-ZĀÁǍÀĒÉĚÈŌÓǑÒ][^{}]*)\}", s)]
    s = GLOSSED.sub(" ", s)
    # a name fixed with capitalized pinyin is cut out whole, so segmentation can't split it (王芳 → 王 + 芳)
    s = re.sub(r"\{([^{}|]+)\|([A-ZĀÁǍÀĒÉĚÈŌÓǑÒ][^{}]*)\}", " ", s)
    s = OVERRIDE.sub(r"\1", s)
    s = re.sub(r"\(\(.*?\)\)|<<.*?>>", " ", s)
    s = s.replace("**", "").replace("^^", "")
    return s, glossed


def chinese_spans(s):
    """Chinese parts of one content string: [(text, inside English?)]."""
    if not HAN.search(s):
        return []
    if "[[" in s:
        return [(x, True) for x in EMBED.findall(s)]
    outside = re.sub(r"\{\{.*?\}\}|\{[^{}]*\}|\(\(.*?\)\)|<<.*?>>", "", s)
    latin_words = len(re.findall(r"[A-Za-z]{2,}", outside))
    han = len(HAN.findall(outside))
    return [(s, False)] if han >= latin_words else []


# keys that hold metadata or interface labels, not lesson Chinese
SKIP_KEYS = {"teaches", "skill", "label", "draft", "image", "id", "who", "voice", "audio", "cando", "cd"}


def walk_strings(obj, top=True, test=False):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for x in obj:
            yield from walk_strings(x, False, test)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k in SKIP_KEYS or (test and top and k == "title"):
                continue
            yield from walk_strings(v, False, test)


def han_runs(text):
    return re.findall(r"[㐀-鿿]+", text)


# ---------------------------------------------------------------- analysis
def covered_by(seg, allowed, maxlen=8):
    """Can seg be written as a sequence of allowed words (or allowed single characters)?"""
    n = len(seg)
    ok = [False] * (n + 1)
    ok[0] = True
    for i in range(n):
        if not ok[i]:
            continue
        for j in range(i + 1, min(n, i + maxlen) + 1):
            if seg[i:j] in allowed:
                ok[j] = True
    return ok[n]


def main(argv):
    strict = "--strict" in argv
    json_out = argv[argv.index("--json") + 1] if "--json" in argv else None

    hsk = json.loads((ROOT / "data/hsk2026.json").read_text())
    lex = pinyin.lexicon()
    plan = json.loads((ROOT / "data/plan/assignment.json").read_text())
    content = load_content()
    rows = course_lessons(content["course"])
    order = [r[0] for r in rows]

    hsk_words = {}  # word form -> [item ids]
    for it in hsk["words"]:
        hsk_words.setdefault(it["word"], []).append(it["id"])
        for a in it.get("alts", []):
            hsk_words.setdefault(a, []).append(it["id"])
    hsk_chars = {c["char"]: c["level"] for c in hsk["chars"]}
    grammar = {g["code"]: g for g in hsk["grammar"]}
    names = {w for w, e in lex.words.items() if e.get("src") == "names"}

    # what each lesson teaches: content first, plan as a fallback
    teaches, source = {}, {}
    for lid in order:
        L = content["lessons"].get(lid)
        if L and isinstance(L.get("teaches"), dict):
            t = L["teaches"]
            teaches[lid] = {"words": list(t.get("words", [])), "chars": list(t.get("chars", [])),
                            "grammar": list(t.get("grammar", [])), "patterns": list(t.get("patterns", []))}
            source[lid] = "content (draft)" if L.get("draft") else "content"
        else:
            p = plan["lessons"].get(lid, {})
            teaches[lid] = {"words": list(p.get("words", [])), "chars": list(p.get("hskChars", [])),
                            "grammar": [], "patterns": []}
            source[lid] = "plan"

    built = [lid for lid in order if lid in content["lessons"]]

    # ---- coverage per lesson and overall (built content only)
    item_taught, char_taught, gram_taught = {}, {}, {}
    per_lesson = []
    for lid in order:
        if lid not in content["lessons"]:
            continue
        t = teaches[lid]
        new_items = []
        for w in t["words"]:
            for iid in hsk_words.get(w, []):
                if iid not in item_taught:
                    item_taught[iid] = lid
                    new_items.append(iid)
        new_chars = [c for c in t["chars"] if c in hsk_chars and c not in char_taught]
        for c in new_chars:
            char_taught[c] = lid
        new_gram = [g for g in t["grammar"] if g in grammar and g not in gram_taught]
        for g in new_gram:
            gram_taught[g] = lid
        bad_gram = [g for g in t["grammar"] if g not in grammar]
        non_hsk = [w for w in t["words"] if w not in hsk_words]
        per_lesson.append({"lesson": lid, "source": source[lid], "hskWords": len(new_items),
                           "hskChars": len(new_chars), "grammar": new_gram, "unknownGrammarCodes": bad_gram,
                           "nonHskWordsTaught": non_hsk, "patterns": t["patterns"]})

    def pct(a, b):
        return round(100.0 * a / b, 1) if b else 0.0

    n_items, n_chars, n_gram = len(hsk["words"]), len(hsk_chars), len(grammar)
    by_level = {}
    for lv in (1, 2, 3):
        items = [it["id"] for it in hsk["words"] if it["level"] == lv]
        chars = [c for c, l in hsk_chars.items() if l == lv]
        gr = [g for g, x in grammar.items() if x["level"] == lv]
        by_level[lv] = {"words": [sum(1 for i in items if i in item_taught), len(items)],
                        "chars": [sum(1 for c in chars if c in char_taught), len(chars)],
                        "grammar": [sum(1 for g in gr if g in gram_taught), len(gr)]}

    # 2021 standard (informational): words of GF 0025-2021 levels 1-3, chars derived from them
    w2021 = {w: e["hsk2021"] for w, e in lex.words.items() if e.get("hsk2021") and e["hsk2021"] <= 3}
    taught_forms = {w for lid in built for w in teaches[lid]["words"]}
    c2021 = {c for w in w2021 for c in w}
    taught_chars_all = {c for lid in built for c in teaches[lid]["chars"]} | {c for w in taught_forms for c in w}

    # ---- forward use
    def allowed_upto(idx, inclusive=True):
        words, chars = set(), set()
        for lid in order[: idx + (1 if inclusive else 0)]:
            words |= set(teaches[lid]["words"])
            chars |= set(teaches[lid]["chars"])
        return words, chars

    forward = []
    seen_fw = set()

    def check_text(where, idx, obj, test=False):
        words, chars = allowed_upto(idx)
        allowed = words | names | set(pinyin.SURNAMES)
        glossed_all = set()
        for s in walk_strings(obj, test=test):
            if len(HAN.findall(s)) == 1 and len(s.strip()) == 1:
                continue  # a lone character or component on a character card
            for span, in_english in chinese_spans(s):
                text, glossed = strip_markup(span)
                glossed_all |= set(glossed)
                for run in han_runs(text):
                    for seg in pinyin.segment(run, lex):
                        if seg in allowed or seg in glossed_all or covered_by(seg, allowed | glossed_all):
                            continue
                        # explain the segment: which parts are untaught
                        parts = [p for p in _parts(seg, allowed) if p not in allowed]
                        for p in parts:
                            if (where, p) in seen_fw:
                                continue
                            seen_fw.add((where, p))
                            info = {"where": where, "word": p, "context": run[:30], "inEnglish": in_english}
                            if p in hsk_words:
                                iid = hsk_words[p][0]
                                info["hsk"] = iid
                                info["taughtIn"] = item_taught.get(iid) or plan["wordLesson"].get(iid)
                                info["taughtSource"] = "content" if iid in item_taught else "plan"
                            else:
                                e = lex.entry(p)
                                info["nonHsk"] = True
                                if e:
                                    info["en"] = e.get("en", "")[:40]
                            info["chars"] = [c for c in p if c not in chars and not any(c in w for w in words)]
                            forward.append(info)

    def _parts(seg, allowed):
        """Split an unexplained segment into allowed words and leftover pieces."""
        out, i = [], 0
        while i < len(seg):
            for j in range(len(seg), i, -1):
                if seg[i:j] in allowed or j == i + 1:
                    out.append(seg[i:j])
                    i = j
                    break
        # glue consecutive leftovers into one piece
        merged = []
        for p in out:
            if merged and p not in allowed and merged[-1] not in allowed:
                merged[-1] += p
            else:
                merged.append(p)
        return merged

    for lid in built:
        check_text(f"lesson {lid}", order.index(lid), content["lessons"][lid])
    unit_last = {}
    for lid, u, *_ in rows:
        unit_last[u] = order.index(lid)
    level_last = {}
    for lid, u, lvid, *_ in rows:
        level_last[lvid] = order.index(lid)
    for name, T in content["tests"].items():
        m = re.match(r"u(\d+)$", name)
        if m and int(m.group(1)) in unit_last:
            check_text(f"test {name}", unit_last[int(m.group(1))], T, test=True)
        elif name in level_last:
            check_text(f"exam {name}", level_last[name], T, test=True)
        else:
            content["errors"].append(f"tests/{name}.js: no unit or level of that name")

    # ---- can-do ↔ lesson ↔ test
    test_refs = {}
    for name, T in content["tests"].items():
        refs = set()

        def grab(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k in ("cando", "cd", "lessons") and isinstance(v, (list, str)):
                        refs.update([v] if isinstance(v, str) else [x for x in v if isinstance(x, str)])
                    grab(v)
            elif isinstance(o, list):
                for x in o:
                    grab(x)
        grab(T)
        test_refs[name] = refs
    cando_map = []
    for lid, u, lvid, cd, cando in rows:
        tests = sorted(n for n, refs in test_refs.items() if lid in refs or (cd and cd in refs))
        cando_map.append({"cd": cd, "lesson": lid, "built": lid in content["lessons"], "tests": tests,
                          "expectedTest": f"u{u:02d}" if cd and cd != "Review" else lvid})
    cd_counts = {}
    for r in cando_map:
        if r["cd"]:
            cd_counts.setdefault(r["cd"], []).append(r["lesson"])
    cd_problems = [f"{cd} is taught by {ls}" for cd, ls in cd_counts.items() if len(ls) > 1 and cd != "Review"]

    # ---- grammar planned in SYLLABUS vs the 244 points
    syl = (ROOT / "SYLLABUS.md").read_text()
    planned = set()
    for a, b in re.findall(r"G(\d-\d\d)(?:\s*[–-]\s*(?:G\d-)?(\d\d))?", syl):
        lv, n1 = a.split("-")
        if b:
            for k in range(int(n1), int(b) + 1):
                planned.add(f"G{lv}-{k:02d}")
        else:
            planned.add(f"G{a}")
    unplanned = sorted(g for g in grammar if g not in planned)

    report = {
        "content": {"lessonsBuilt": built, "tests": sorted(content["tests"]), "errors": content["errors"],
                    "teachesSource": source},
        "overall": {"words": [len(item_taught), n_items, pct(len(item_taught), n_items)],
                    "chars": [len(char_taught), n_chars, pct(len(char_taught), n_chars)],
                    "grammar": [len(gram_taught), n_gram, pct(len(gram_taught), n_gram)],
                    "byLevel": by_level},
        "vs2021": {"words": [len(taught_forms & set(w2021)), len(w2021)],
                   "chars": [len(taught_chars_all & c2021), len(c2021)],
                   "note": "GF 0025-2021 levels 1-3 word forms in complete.json; characters derived from those words"},
        "perLesson": per_lesson,
        "forwardUse": forward,
        "candoMap": cando_map, "candoProblems": cd_problems,
        "grammarNotPlannedInSyllabus": unplanned,
        "plan": {"wordsAssigned": len(plan["wordLesson"]), "unassigned": plan["unassigned"],
                 "pulledForward": plan["pulledForward"]},
    }
    if json_out:
        Path(json_out).write_text(json.dumps(report, ensure_ascii=False, indent=1))

    # ---- text report
    p = print
    p("HSK 2026 coverage (built content)")
    for e in content["errors"]:
        p(f"  ! {e}")
    p(f"  lessons built: {len(built)}/{len(order)}  tests: {', '.join(sorted(content['tests'])) or 'none'}")
    o = report["overall"]
    p(f"  words {o['words'][0]}/{o['words'][1]} ({o['words'][2]} %) · characters {o['chars'][0]}/{o['chars'][1]} "
      f"({o['chars'][2]} %) · grammar {o['grammar'][0]}/{o['grammar'][1]} ({o['grammar'][2]} %)")
    for lv, d in by_level.items():
        p(f"  HSK {lv}: words {d['words'][0]}/{d['words'][1]}, chars {d['chars'][0]}/{d['chars'][1]}, grammar {d['grammar'][0]}/{d['grammar'][1]}")
    v = report["vs2021"]
    p(f"  vs 2021 lists (informational): words {v['words'][0]}/{v['words'][1]}, chars {v['chars'][0]}/{v['chars'][1]}")
    p("Per lesson (new HSK items taught)")
    for r in per_lesson:
        extra = f"  non-HSK taught: {' '.join(r['nonHskWordsTaught'])}" if r["nonHskWordsTaught"] else ""
        bad = f"  UNKNOWN grammar codes: {r['unknownGrammarCodes']}" if r["unknownGrammarCodes"] else ""
        p(f"  {r['lesson']:5} [{r['source']}] words {r['hskWords']:3} chars {r['hskChars']:3} grammar {' '.join(r['grammar']) or '-'}{extra}{bad}")
    p(f"Forward use (used before taught, no gloss): {sum(1 for f in forward if not f['inEnglish'])} in Chinese text, "
      f"{sum(1 for f in forward if f['inEnglish'])} inside English explanations")
    for f in forward:
        if "hsk" in f and f["taughtIn"] == f["where"].split()[-1]:
            why = f"HSK {f['hsk']}: planned for this lesson but missing from its teaches"
        elif "hsk" in f:
            why = f"HSK {f['hsk']} → {f['taughtIn'] or 'never'} ({f['taughtSource']})"
        else:
            why = f"not HSK 2026{': ' + f['en'] if f.get('en') else ''}"
        tag = " (in English text)" if f["inEnglish"] else ""
        p(f"  {f['where']:14} {f['word']:6} {why}   «{f['context']}»{tag}")
    p("Can-do ↔ lesson ↔ test")
    for r in cando_map:
        if not r["cd"]:
            continue
        status = ", ".join(r["tests"]) if r["tests"] else ("NO TEST YET" if r["built"] else "-")
        p(f"  {r['cd']:6} {r['lesson']:5} {'built' if r['built'] else 'not built':9} tests: {status}")
    for c in cd_problems:
        p(f"  ! {c}")
    p(f"Grammar points not cited in SYLLABUS.md: {', '.join(unplanned) or 'none'}")
    return 1 if strict and any(not f["inEnglish"] for f in forward) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
