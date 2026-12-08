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


def main():
    verbose = "-v" in sys.argv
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
    return 1 if fails or jfails else 0


if __name__ == "__main__":
    sys.exit(main())
