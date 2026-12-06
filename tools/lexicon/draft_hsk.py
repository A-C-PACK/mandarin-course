"""Write a first draft of data/src/hsk_words.tsv from complete.json + CC-CEDICT.

The draft is then edited by hand (the .tsv is the curated source; never regenerate over it).
Usage: python3 tools/lexicon/draft_hsk.py > /tmp/draft.tsv
"""
import re
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from sources import load_cedict, load_complete, load_hsk_items  # noqa: E402

POS = {"n": "n", "vn": "v", "v": "v", "a": "adj", "an": "adj", "ad": "adj", "d": "adv",
       "q": "mw", "qv": "mw", "qt": "mw", "mq": "mw", "t": "time", "f": "place", "s": "place",
       "c": "conj", "cc": "conj", "r": "pron", "p": "prep", "m": "num", "u": "part",
       "y": "part", "e": "intj", "o": "intj", "nr": "name", "ns": "name", "nz": "name",
       "l": "phrase", "i": "phrase", "b": "adj", "z": "adj", "k": "suffix", "h": "prefix"}


def clean(defs):
    out = []
    for d in defs:
        if re.match(r"^(CL:|variant of|old variant|see |used in|abbr\.|surname|also pr\.|Taiwan pr\.|\(Tw\)|\(old\)|\(literary\)|\(archaic\))", d):
            continue
        d = re.sub(r"\[[^\]]*\]", "", d)
        d = re.sub(r"\s*\((?:coll|colloquial|literary|formal|polite)\.?\)", "", d)
        d = re.sub(r"\b([^\s|]+)\|([^\s|]+)", r"\2", d)
        d = d.strip(" ;,")
        if d and d not in out:
            out.append(d)
    return out


def main():
    ced = load_cedict()
    comp = load_complete()
    for it in load_hsk_items():
        w = it["word"]
        forms = [f for e in comp.get(w, []) for f in e["forms"]]
        pos = sorted({POS.get(p, p) for e in comp.get(w, []) for p in e["pos"]})
        readings = []
        for f in forms:
            readings.append((f["transcriptions"]["numeric"], clean(f["meanings"]), f.get("classifiers", [])))
        if not readings:
            for e in ced.get(w, []):
                cls = []
                for d in e["defs"]:
                    if d.startswith("CL:"):
                        cls += re.findall(r"([一-鿿])\[", d)
                readings.append((e["num"], clean(e["defs"]), cls))
        if not readings:
            print(f"{it['id']}\t{w}\t?\t?\t\t\t", flush=True)
            continue
        num, defs, cls = readings[0]
        other = " || ".join(f"{n}: {'; '.join(dd[:3])}" for n, dd, _ in readings[1:])
        print("\t".join([it["id"], w, num, ",".join(pos), "".join(cls[:2]), "; ".join(defs[:4]), other]))


if __name__ == "__main__":
    main()
