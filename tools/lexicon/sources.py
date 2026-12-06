"""Loaders for the raw data in data/raw (stdlib only)."""
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
SRC = ROOT / "data" / "src"

CEDICT_RE = re.compile(r"^(\S+) (\S+) \[([^\]]*)\] /(.*)/$")


def load_cedict():
    """simplified -> list of {trad, num, defs}"""
    out = {}
    with gzip.open(RAW / "cedict" / "cedict.txt.gz", "rt", encoding="utf-8") as f:
        for line in f:
            if line.startswith("#"):
                continue
            m = CEDICT_RE.match(line.strip())
            if not m:
                continue
            trad, simp, num, defs = m.groups()
            out.setdefault(simp, []).append(
                {"trad": trad, "num": num.replace("u:", "v"), "defs": defs.split("/")})
    return out


def load_complete():
    d = json.loads((RAW / "complete.json").read_text())
    idx = {}
    for e in d:
        idx.setdefault(e["simplified"], []).append(e)
    return idx


def hsk2021_level(entries):
    """Lowest 'new-N' level (GF 0025-2021) among complete.json entries; 7 = levels 7-9."""
    lv = [int(l.split("-")[1]) for e in entries for l in e["level"] if l.startswith("new-")]
    return min(lv) if lv else None


def load_hsk_items():
    """The 1,011 items of the 2026 syllabus word lists, in order: (id, level, word, alts)."""
    items = []
    for lv in (1, 2, 3):
        seen = {}
        for raw in (RAW / "krmanik" / f"words2025-hsk{lv}.txt").read_text().split():
            raw = raw.strip()
            base = re.sub(r"\d+$", "", raw)
            alts = []
            if "（" in base:
                full = base.replace("（", "").replace("）", "")
                short = re.sub(r"（[^）]*）", "", base)
                base, alts = full, [short]
            n = seen.get(raw, 0) + 1
            seen[raw] = n
            iid = f"{lv}:{raw}" + (f"#{n}" if n > 1 else "")
            items.append({"id": iid, "level": lv, "raw": raw, "word": base, "alts": alts})
    return items


def load_hsk_chars():
    out = {}
    for lv in (1, 2, 3):
        for c in (RAW / "krmanik" / f"hanzi2025-hsk{lv}.txt").read_text().split():
            out.setdefault(c, lv)
    return out


def load_handwriting():
    out = {}
    for name, lv in (("handwritten2025-hsk1-2.txt", 2), ("handwritten2025-hsk3.txt", 3)):
        for c in (RAW / "krmanik" / name).read_text().split():
            out.setdefault(c, lv)
    return out


def load_jieba_freq():
    out = {}
    with open(Path.home() / "projects/radicals-site/cache/jieba_dict.txt", encoding="utf-8") as f:
        for line in f:
            p = line.split()
            if len(p) >= 2:
                out[p[0]] = int(p[1])
    return out


def load_jieba_pos():
    out = {}
    with open(Path.home() / "projects/radicals-site/cache/jieba_dict.txt", encoding="utf-8") as f:
        for line in f:
            p = line.split()
            if len(p) >= 3:
                out[p[0]] = p[2]
    return out
