"""Turn data/plan/assignment_src.txt into data/plan/assignment.json and report problems.

  python3 tools/lexicon/assign.py          # writes the JSON, prints per-lesson loads
Every HSK 2026 level 1-3 word item must be assigned exactly once; characters are taught in the
lesson of the first taught word that contains them.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from sources import ROOT, load_handwriting, load_hsk_chars, load_hsk_items  # noqa: E402

LESSONS = ["0-1", "0-2", "1-1", "1-2", "1-3", "2-1", "2-2", "2-3", "3-1", "3-2", "3-3", "4-1", "4-2",
           "4-3", "5-1", "6-1", "6-2", "6-3", "7-1", "7-2", "7-3", "8-1", "8-2", "8-3", "9-1", "9-2",
           "9-3", "10-1", "11-1", "11-2", "11-3", "12-1", "12-2", "12-3", "13-1", "13-2", "13-3",
           "14-1", "14-2", "14-3", "15-1", "15-2", "15-3", "16-1"]
REVIEW = {"5-1", "10-1", "16-1"}
# SYLLABUS §1 targets: new words per content lesson ~23 / 17 / 34; characters ~18 / 10 / 19
TARGET_WORDS = {1: 23, 2: 17, 3: 34}


def lesson_level(l):
    u = int(l.split("-")[0])
    return 1 if u <= 5 else 2 if u <= 10 else 3


def main():
    items = load_hsk_items()
    by_id = {it["id"]: it for it in items}
    by_raw = {}
    for it in items:
        by_raw.setdefault(it["raw"], []).append(it)
        if it["word"] != it["raw"]:
            by_raw.setdefault(it["word"], []).append(it)
    assigned, order, early, problems = {}, {l: [] for l in LESSONS}, {}, []
    for ln, line in enumerate((ROOT / "data/plan/assignment_src.txt").read_text().splitlines(), 1):
        line = "" if line.lstrip().startswith("#") else line.strip()
        if not line:
            continue
        m = re.match(r"^(early\s+)?(\d+-\d+):(.*)$", line)
        if not m:
            problems.append(f"line {ln}: cannot parse")
            continue
        is_early, lesson, rest = bool(m.group(1)), m.group(2), m.group(3).split()
        if lesson not in order:
            problems.append(f"line {ln}: unknown lesson {lesson}")
            continue
        for tok in rest:
            if is_early:
                early.setdefault(lesson, []).append(tok)
                continue
            if re.match(r"^\d:", tok):
                it = by_id.get(tok)
                if not it:
                    problems.append(f"{lesson}: unknown id {tok}")
                    continue
            else:
                cands = by_raw.get(tok, [])
                if not cands:
                    problems.append(f"{lesson}: {tok} is not an HSK 2026 level 1-3 item")
                    continue
                if len(cands) > 1:
                    problems.append(f"{lesson}: {tok} is ambiguous, write one of {[c['id'] for c in cands]}")
                    continue
                it = cands[0]
            if it["id"] in assigned:
                problems.append(f"{lesson}: {it['id']} already assigned to {assigned[it['id']]}")
                continue
            assigned[it["id"]] = lesson
            order[lesson].append(it["id"])

    missing = [it["id"] for it in items if it["id"] not in assigned]
    for i in missing:
        problems.append(f"unassigned: {i}")

    hsk_chars = load_hsk_chars()
    hw = load_handwriting()
    char_lesson, char_order = {}, {l: [] for l in LESSONS}
    for l in LESSONS:
        for iid in order[l]:
            for c in by_id[iid]["word"]:
                if c not in char_lesson and re.match(r"[一-鿿]", c):
                    char_lesson[c] = l
                    char_order[l].append(c)
    chars_missing = [c for c in hsk_chars if c not in char_lesson]
    chars_extra = sorted(c for c in char_lesson if c not in hsk_chars)

    pulled = [{"id": i, "level": by_id[i]["level"], "lesson": l} for i, l in assigned.items()
              if lesson_level(l) < by_id[i]["level"]]
    late = [{"id": i, "level": by_id[i]["level"], "lesson": l} for i, l in assigned.items()
            if lesson_level(l) > by_id[i]["level"]]
    # early glosses: resolve to ids where possible
    early_out = {}
    for l, toks in early.items():
        for t in toks:
            c = by_raw.get(t, [])
            ent = {"word": t}
            if c:
                ent["id"] = c[0]["id"]
                ent["taughtIn"] = assigned.get(c[0]["id"])
                if ent["taughtIn"] and LESSONS.index(ent["taughtIn"]) <= LESSONS.index(l):
                    problems.append(f"early {l}: {t} is already taught in {ent['taughtIn']}")
            else:
                ent["note"] = "not an HSK 2026 level 1-3 word"
            early_out.setdefault(l, []).append(ent)

    lessons = {}
    for l in LESSONS:
        ws = order[l]
        lessons[l] = {
            "level": lesson_level(l), "review": l in REVIEW,
            "words": [by_id[i]["word"] for i in ws], "ids": ws,
            "chars": char_order[l],
            "hskChars": [c for c in char_order[l] if c in hsk_chars],
            "handwriting": [c for c in char_order[l] if c in hw],
            "glossedEarly": [e["word"] for e in early_out.get(l, [])],
            "counts": {"words": len(ws), "chars": len(char_order[l]),
                       "hskChars": len([c for c in char_order[l] if c in hsk_chars])}}
    out = {"_about": "First proposal (F2): lesson where each HSK 2026 level 1-3 word item and character is "
                     "first taught. Source: data/plan/assignment_src.txt; built by tools/lexicon/assign.py. "
                     "Lesson ids match content/course.js. Characters are taught where their first taught word "
                     "appears. The content's own `teaches` fields are authoritative once lessons exist; "
                     "tools/coverage.py compares the two.",
           "lessons": lessons,
           "wordLesson": assigned,
           "charLesson": {c: char_lesson[c] for c in hsk_chars if c in char_lesson},
           "pulledForward": pulled, "pushedLater": late, "glossedEarly": early_out,
           "unassigned": missing, "charsNotInAnyWord": chars_missing, "nonHskCharsTaught": chars_extra,
           "problems": problems}
    (ROOT / "data/plan/assignment.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))

    for l in LESSONS:
        c = lessons[l]["counts"]
        tgt = "" if l in REVIEW or l.startswith("0-") else f"(target ~{TARGET_WORDS[lesson_level(l)]})"
        print(f"{l:5} words {c['words']:3} {tgt:14} chars {c['hskChars']:3}")
    print(f"assigned {len(assigned)}/{len(items)}; chars {len(char_lesson)} (HSK {len(hsk_chars) - len(chars_missing)}/{len(hsk_chars)})")
    print(f"pulled forward: {[p['id'] + '→' + p['lesson'] for p in pulled]}")
    print(f"pushed later: {[p['id'] + '→' + p['lesson'] for p in late]}")
    print(f"HSK chars in no word: {chars_missing}")
    print(f"{len(problems)} problems")
    for p in problems:
        print("  ", p)


if __name__ == "__main__":
    main()
