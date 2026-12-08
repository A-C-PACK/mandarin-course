#!/usr/bin/env python3
"""Run the shared pinyin cases (tools/tests/pinyin_cases.tsv) against tools/pinyin.py and,
when Node is available, against build/pinyin.mjs.   python3 tools/test_pinyin.py [-v]"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import pinyin  # noqa: E402


def cases():
    out = []
    for line in (ROOT / "tools/tests/pinyin_cases.tsv").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            src, exp, *fills = line.split("\t")   # optional 3rd column: blank fills, comma-separated
            out.append((src, exp, fills[0].split(",") if fills else []))
    return out


def run_py(src, fills):
    try:
        return pinyin.to_line(pinyin.fill_blanks(src, fills) if fills else src)
    except pinyin.AmbiguousReading as e:
        return "ERROR:" + "".join(c for c, _, _ in e.items)


# A compound keeps the light syllables of a word inside it (朋友 péngyou → 小朋友 xiǎopéngyou, Audit 03 E2),
# except where 现代汉语词典 restores the tone (D72): these compounds are listed in light_tone.tsv with a reason.
COMPOUND_EXCEPTIONS = {"大学生", "中学生", "小学生", "留学生"}


def light_tone_checks():
    """Pinned policy readings (tools/tests/light_tone.tsv) and the compound rule, on data/lexicon.json."""
    words = json.loads((ROOT / "data/lexicon.json").read_text())["words"]
    fails = []
    for line in (ROOT / "tools/tests/light_tone.tsv").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            w, py, *_ = line.split("\t")
            got = words.get(w, {}).get("py")
            if got != py:
                fails.append(f"light_tone.tsv: {w} should be {py}, lexicon has {got}")
    curated = {w: e for w, e in words.items() if len(w) >= 2 and e["src"] in ("hsk", "extra")}
    light = lambda e: [s.endswith("5") and s != "r5" for s in e["num"].split()]
    for w, e in curated.items():
        if w in COMPOUND_EXCEPTIONS:
            continue
        for h, he in curated.items():
            if h != w and h in w:
                k = w.index(h)
                a, b = light(e)[k:k + len(h)], light(he)
                if a != b:
                    fails.append(f"compound: {w} {e['py']} doesn't keep the light tones of {h} {he['py']}")
    return fails


def main():
    verbose = "-v" in sys.argv
    lt = light_tone_checks()
    for f in lt:
        print("LIGHT FAIL", f)
    print(f"light tone: {'ok' if not lt else str(len(lt)) + ' failures'}")
    cs = cases()
    fails = 0
    for src, exp, fills in cs:
        got = run_py(src, fills)
        if got != exp:
            fails += 1
            print(f"PY FAIL  {src}\n   want {exp}\n   got  {got}")
        elif verbose:
            print(f"ok  {src} -> {got}")
    print(f"python: {len(cs) - fails}/{len(cs)} passed")
    node = shutil.which("node") or os.path.expanduser("~/tools/node/bin/node")
    js = ROOT / "build" / "pinyin.mjs"
    jfails = 0
    if js.exists() and os.path.exists(node):
        script = (
            "import {toLine, fillBlanks, AmbiguousReading} from '" + js.as_uri() + "';"
            "const cs = JSON.parse(process.argv[1]); const out = [];"
            "for (const [s, , f] of cs) { try { out.push(toLine(f.length ? fillBlanks(s, f) : s)); } catch (e) {"
            " out.push(e instanceof AmbiguousReading ? 'ERROR:' + e.items.map(x => x[0]).join('') : 'EXC:' + e.message); } }"
            "console.log(JSON.stringify(out));")
        res = subprocess.run([node, "--input-type=module", "-e", script, json.dumps(cs)],
                             capture_output=True, text=True)
        if res.returncode:
            print(res.stderr)
            return 1
        for (src, exp, _), got in zip(cs, json.loads(res.stdout)):
            if got != exp:
                jfails += 1
                print(f"JS FAIL  {src}\n   want {exp}\n   got  {got}")
        print(f"js:     {len(cs) - jfails}/{len(cs)} passed")
    else:
        print("js:     skipped (build/pinyin.mjs or node missing)")
    return 1 if fails or jfails or lt else 0


if __name__ == "__main__":
    sys.exit(main())
