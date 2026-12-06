"""Build data/hanzi.json: character facts for the 652 HSK 2026 level 1-3 characters and every
other character used in a curated lexicon word or an HSK 2021 level 1-3 word.

Sources (recorded per field in _about.sources; read in place, never modified):
  readings     data/lexicon.json chars (Dong Chinese frequencies + CC-CEDICT)
  level, handwriting   data/raw/krmanik (新版HSK考试大纲)
  strokes      Dong Chinese (via ~/projects/hanzi-decoder/build/d), else Make Me a Hanzi graphics
  radical, decomposition   Make Me a Hanzi dictionary (~/projects/radicals-site/cache/dictionary.txt)
  components, phonetic, origin   Dong Chinese (via hanzi-decoder), CC BY-SA 4.0
  etym         Make Me a Hanzi etymology hint, else the first sentence of the Dong origin note
  radicalName  Sixty Radicals (~/projects/radicals-site/src/content/g1..g12.json)
  family       Sixty Radicals sound families (families.json)
  memory       Sixty Radicals example notes for that character (radical sets and families)
Nothing is invented: a field is left out when no source supports it.
Run: python3 tools/lexicon/build_hanzi.py
"""
import glob
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from sources import ROOT, load_complete, load_handwriting, load_hsk_chars  # noqa: E402

HOME = Path.home() / "projects"
MATCH_NOTE = {"same": "it sounds the same", "tone": "same syllable, different tone",
              "rhyme": "only the final matches", "initial": "only the first consonant matches",
              "far": "the hint no longer works"}
RELIABLE = {"same", "tone"}


def main():
    lex = json.loads((ROOT / "data/lexicon.json").read_text())
    hsk_chars = load_hsk_chars()
    hw = load_handwriting()
    comp = load_complete()

    mmah = {}
    for line in (HOME / "radicals-site/cache/dictionary.txt").read_text().splitlines():
        e = json.loads(line)
        mmah[e["character"]] = e
    dec = {}
    for f in glob.glob(str(HOME / "hanzi-decoder/build/d/*.json")):
        dec.update(json.loads(Path(f).read_text()))

    # Sixty Radicals: radical names, example memory notes; sound families
    six, memory = {}, {}
    for f in sorted(glob.glob(str(HOME / "radicals-site/src/content/g[0-9]*.json")), key=lambda p: int(re.search(r"/g(\d+)\.json$", p).group(1))):
        g = json.loads(Path(f).read_text())
        for r in g["radicals"]:
            info = {"name": r["name"].lower(), "cn": r.get("cn"), "cnPy": r.get("cnPinyin"),
                    "set": g["id"], "id": r["id"], "clue": r.get("clue")}
            for glyph in {r["glyph"], r.get("full") or r["glyph"]}:
                six.setdefault(glyph, info)
            for ex in r.get("ex", []):
                if len(ex) >= 4 and ex[0] not in memory:
                    memory[ex[0]] = (ex[3], f"sixty-radicals:{g['id']}/{r['id']}")
    fams = {}
    for s in json.loads((HOME / "radicals-site/src/content/families.json").read_text()):
        for fam in s["families"]:
            info = {"id": fam["id"], "part": fam["glyph"], "py": fam["pinyin"], "set": s["id"]}
            for ch in fam.get("kin", "") + fam["glyph"] + "".join(e[0] for e in fam.get("ex", [])):
                fams.setdefault(ch, info)
            for ex in fam.get("ex", []):
                if len(ex) >= 5 and ex[0] not in memory:
                    memory[ex[0]] = (ex[4], f"sixty-radicals:families/{fam['id']}")

    # which characters
    chars = list(hsk_chars)
    extra = set()
    for w, e in lex["words"].items():
        if e["src"] != "cedict" or (e.get("hsk2021") or 9) <= 3:
            extra |= set(w)
    for w, es in comp.items():
        if any(l in ("new-1", "new-2", "new-3") for x in es for l in x["level"]):
            extra |= set(w)
    chars += sorted(c for c in extra if c not in hsk_chars and re.match(r"[一-鿿]", c))

    hsk_words = [x for x in json.loads((ROOT / "data/hsk2026.json").read_text())["words"]]
    out = {}
    counts = {}
    for c in chars:
        e = {"readings": lex["chars"].get(c, [])}
        if c in hsk_chars:
            e["level"] = hsk_chars[c]
        e["handwriting"] = c in hw
        d = dec.get(c, {})
        m = mmah.get(c, {})
        if d.get("n"):
            e["strokes"] = d["n"]
        if d.get("g"):
            e["gloss"] = d["g"]
        if m.get("radical"):
            e["radical"] = m["radical"]
        if m.get("decomposition") and m["decomposition"] not in ("？",):
            e["decomposition"] = m["decomposition"]
        comps = []
        for x in d.get("c", []):
            cc = {"c": x["c"], "role": "+".join(x.get("r", []))}
            if x.get("g"):
                cc["gloss"] = x["g"]
            if x.get("p"):
                cc["py"] = x["p"]
            comps.append(cc)
            if "sound" in x.get("r", []) and x.get("m"):
                e["phonetic"] = {"part": x["c"], "py": x.get("p", ""), "match": x["m"],
                                 "reliable": x["m"] in RELIABLE}
        if comps:
            e["components"] = comps
        if d.get("k"):
            e["kind"] = {"ps": "sound+meaning", "pic": "picture", "pic2": "picture (compound)",
                         "mm": "meaning+meaning", "s": "sound part only", "one": "single form",
                         "other": "other"}[d["k"]]
        # a one-line component note, only from the roles Dong Chinese gives
        note = []
        for x in d.get("c", []):
            roles = x.get("r", [])
            g = x.get("g") or (x.get("six") or [None])[0]
            if "meaning" in roles and g:
                note.append(f"{x['c']} ({g}) gives the meaning")
            elif "iconic" in roles and g:
                note.append(f"{x['c']} ({g}) is part of the picture")
            if "sound" in roles and x.get("m"):
                py = f" ({x['p']})" if x.get("p") else ""
                note.append(f"{x['c']}{py} hints at the sound: {MATCH_NOTE[x['m']]}")
        if note:
            e["componentNote"] = "; ".join(note) + "."
        rad = e.get("radical")
        if rad and rad in six:
            s = six[rad]
            e["radicalName"] = {"name": s["name"], "cn": s["cn"], "cnPy": s["cnPy"], "set": s["set"], "id": s["id"]}
        if c in fams:
            e["family"] = fams[c]
        et = m.get("etymology") or {}
        etym = et.get("hint") if et.get("type") in ("ideographic", "pictographic") else None
        if etym:
            e["etym"] = etym
            e["etymSrc"] = "makemeahanzi"
        elif d.get("o"):
            first = re.split(r"(?<=\.)\s", d["o"])[0]
            if not first.lower().startswith(("simplified form", "phonosemantic compound", "origin unclear")):
                e["etym"] = first
                e["etymSrc"] = "dong-chinese"
        if d.get("o"):
            e["origin"] = d["o"]
        if c in memory:
            e["memory"], e["memorySrc"] = memory[c]
        ws = [x["word"] for x in hsk_words if c in x["word"] and x["word"] != c]
        if ws:
            e["hskWords"] = list(dict.fromkeys(ws))[:8]
        out[c] = e
        if c in hsk_chars:
            for k in e:
                counts[k] = counts.get(k, 0) + 1

    about = {
        "description": "Character facts for the course: the 652 HSK 2026 level 1-3 characters first, then "
                       "other characters of the lexicon's curated words and of HSK 2021 level 1-3 words. "
                       "Built by tools/lexicon/build_hanzi.py; a field is absent when no source supports it.",
        "sources": {
            "readings": "data/lexicon.json chars (Dong Chinese reading frequencies, CC-CEDICT)",
            "level, handwriting": "新版HSK考试大纲 (CLEC 2025) via krmanik/HSK-3.0",
            "strokes, gloss, components, phonetic, kind, componentNote, origin": "Dong Chinese character dump (CC BY-SA 4.0) as prepared by Character Decoder",
            "radical, decomposition": "Make Me a Hanzi dictionary (LGPL)",
            "etym": "Make Me a Hanzi etymology hint (etymSrc makemeahanzi) or first sentence of the Dong Chinese origin note (etymSrc dong-chinese)",
            "radicalName": "Sixty Radicals (Austin's site) radical names",
            "family": "Sixty Radicals sound families",
            "memory": "Sixty Radicals example notes (memorySrc names the set/radical or family)",
            "hskWords": "data/hsk2026.json"},
        "fields": {"phonetic.match": "same | tone | rhyme | initial | far (how the sound part's reading compares; reliable = same or tone)"},
        "coverageOfHsk652": counts}
    (ROOT / "data/hanzi.json").write_text(json.dumps({"_about": about, "chars": out}, ensure_ascii=False, indent=0))
    print(f"{len(out)} characters ({len(hsk_chars)} HSK)")
    for k in sorted(counts, key=lambda k: -counts[k]):
        print(f"  {k:15} {counts[k]}")


if __name__ == "__main__":
    main()
