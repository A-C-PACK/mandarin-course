"""Audition, measure and lock the course's voices (decisions in VOICES.md).

    PY=~/projects/curso-espanol/.venv/bin/python      # torch + whisper, used read-only (D9)
    $PY tools/voices.py audition [WHO ...]   # every candidate's takes -> voices/auditions/<WHO>/
    $PY tools/voices.py report [WHO ...]     # measure them -> voices/auditions/report.json
    $PY tools/voices.py speaker [WHO ...]    # same-speaker similarity of each take to its ref
    $PY tools/voices.py sex [WHO ...]        # speaker-embedding sex score per candidate (report.json)
    $PY tools/voices.py stability [WHO ...]  # six varied lines per locked voice, production checks
    $PY tools/voices.py distinct             # speaker similarity between the locked voices
    $PY tools/voices.py lock WHO CAND        # make CAND the voice of WHO (voices/ref/)

Per candidate (voices/auditions/<WHO>/):
- <CAND>_ref.wav  the role's in-character line, made by VoiceDesign (description + seed) or
                  a preset speaker: this is the clip a locked voice is cloned from;
- <CAND>_t1..t4   the four common test lines (greeting, question, a long sentence with
                  particles, a line of tricky tones and polyphones), *cloned* from the ref,
                  because every course line is a clone: a voice that drifts here drifts
                  everywhere;
- <CAND>_t3s2/s3  test line 3 again with two other seeds (seed-to-seed stability).
"""

import sys as _sys
import pathlib as _pl
# tools/ holds other agents' modules (coverage.py, pinyin.py) whose names shadow packages
# torch/whisper import; keep this folder last on the path
_here = str(_pl.Path(__file__).resolve().parent)
_sys.path[:] = [p for p in _sys.path if p not in ("", _here)] + [_here]

import json
import shutil
import sys

import numpy as np

import analysis as an
import tts

ROOT = tts.ROOT
CAST_F = ROOT / "voices" / "cast.json"
AUD = ROOT / "voices" / "auditions"
TESTS = {
    "t1": "你好！好久不见，最近怎么样？",
    "t2": "请问，去地铁站怎么走？离这儿远不远？",
    "t3": "我昨天下班以后去了一家新开的面馆，味道还不错，就是人太多了，等了快半个小时呢。",
    "t4": "我觉得他还没睡觉。这不是一个人的问题，我们还得再等一会儿。",
}
SEEDS = {"": 11, "s2": 23, "s3": 37}


def cast():
    return {k: v for k, v in json.loads(CAST_F.read_text(encoding="utf-8")).items()
            if not k.startswith("_") and "candidates" in v}


def make_ref(c, spec, out):
    if "design" in spec:
        return tts.design(c["line"], spec["design"], spec["seed"], out)
    return tts.custom(c["line"], spec["preset"], spec["seed"], out, instruct=spec.get("instruct"))


def audition(names):
    roles = cast()
    for who in names or list(roles):
        c = roles[who]
        out = AUD / who
        out.mkdir(parents=True, exist_ok=True)
        for cand, spec in c["candidates"].items():
            ref = out / f"{cand}_ref.wav"
            if not ref.exists():
                make_ref(c, spec, ref)
            for t, text in TESTS.items():
                for tag, seed in SEEDS.items():
                    if tag and t != "t3":
                        continue
                    f = out / f"{cand}_{t}{tag}.wav"
                    if not f.exists():
                        tts.clone_from(text, ref, c["line"], f, seed=seed)
            print(who, cand, flush=True)


def measure(path, script, lang=False):
    r = an.transcribe(path, words=True)
    heard = r["text"].strip()
    data, rate = an.read_mono(path)
    dur = len(data) / rate
    p = an.pitch_profile(path) or {"f0": 0, "low": 0, "range": 0}
    m = {"heard": heard, **an.reading_match(script, heard), "diff": an.diffs(script, heard),
         "f0": round(p["f0"]), "low": round(p["low"], 2), "range": round(p["range"], 1),
         "rate": round(tts.hanzi(script) / dur, 2), "dur": round(dur, 2),
         "tones": an.tone_agreement(path, r),
         # Whisper's confidence in its own transcript: accented or mumbled speech scores lower
         "logprob": round(float(np.mean([sg["avg_logprob"] for sg in r["segments"]])), 3) if r["segments"] else None}
    if lang:
        m["lang"] = {k: round(v, 4) for k, v in an.language_probs(path).items()}
    return m


def report(names):
    roles = cast()
    path = AUD / "report.json"
    rep = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    for who in names or list(roles):
        c = roles[who]
        rep[who] = {}
        for cand in c["candidates"]:
            d = AUD / who
            ref = measure(d / f"{cand}_ref.wav", c["line"], lang=True)
            xref = tts.xvector(d / f"{cand}_ref.wav")
            tests = {}
            for t, text in TESTS.items():
                for tag in SEEDS:
                    if tag and t != "t3":
                        continue
                    f = d / f"{cand}_{t}{tag}.wav"
                    m = measure(f, text, lang=(t == "t3" and not tag))
                    m["sim"] = round(tts.cosine(xref, tts.xvector(f)), 3)
                    tests[t + tag] = m
            main = [tests[k] for k in TESTS]
            f0s = [m["f0"] for m in main if m["f0"]]
            seeds = [tests[k] for k in ("t3", "t3s2", "t3s3")]
            s = {
                "ref_f0": ref["f0"],
                "f0": round(float(np.median(f0s))),
                "f0_in_band": bool(c["f0"][0] <= np.median(f0s) <= c["f0"][1]),
                # pitch stability across the four lines and across three seeds (semitones)
                "f0_spread_lines": round(float(np.ptp(12 * np.log2(np.array(f0s) / np.median(f0s)))), 1),
                "f0_spread_seeds": round(float(np.ptp([12 * np.log2(m["f0"] / seeds[0]["f0"]) for m in seeds if m["f0"]])), 1),
                "clone_shift": round(float(12 * np.log2(np.median(f0s) / ref["f0"])), 1) if ref["f0"] else None,
                "low": round(float(np.mean([m["low"] for m in main])), 2),
                "range": round(float(np.mean([m["range"] for m in main])), 1),
                "rate": round(float(np.mean([m["rate"] for m in main])), 2),
                "toned": round(float(np.mean([m["toned"] for m in tests.values()])), 3),
                "toneless": round(float(np.mean([m["toneless"] for m in tests.values()])), 3),
                "toned_min": min(m["toned"] for m in tests.values()),
                "tones": round(float(np.mean([m["tones"] for m in main if m["tones"] is not None])), 3),
                "logprob": round(float(np.mean([m["logprob"] for m in tests.values() if m["logprob"] is not None])), 3),
                "logprob_ref": ref["logprob"],
                "zh_ref": ref["lang"]["zh"], "zh_t3": tests["t3"]["lang"]["zh"],
                "sim_min": min(m["sim"] for m in tests.values()),
                "sim_mean": round(float(np.mean([m["sim"] for m in tests.values()])), 3),
            }
            rep[who][cand] = {"summary": s, "ref": ref, "tests": tests}
            print(who, cand, json.dumps(s, ensure_ascii=False), flush=True)
        path.write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")


def speaker_scores(names=None):
    """Centered same-speaker similarity (tts.same_speaker) of every test take to its own
    reference: min and mean per candidate, written into report.json (only the roles named)."""
    import numpy as np
    path = AUD / "report.json"
    rep = json.loads(path.read_text(encoding="utf-8"))
    for who, cands in rep.items():
        if names and who not in names:
            continue
        for cand, r in cands.items():
            x = tts.xvector(AUD / who / f"{cand}_ref.wav")
            v = [tts.same_speaker(x, tts.xvector(AUD / who / f"{cand}_{t}.wav")) for t in r["tests"]]
            r["summary"]["csim_min"], r["summary"]["csim_mean"] = round(min(v), 3), round(float(np.mean(v)), 3)
            print(who, cand, r["summary"]["csim_min"], r["summary"]["csim_mean"], flush=True)
    path.write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")


def lock(who, cand):
    c = cast()[who]
    src = AUD / who / f"{cand}_ref.wav"
    tts.REF.mkdir(parents=True, exist_ok=True)
    shutil.copy(src, tts.REF / f"{who}.wav")
    meta = {"who": who, "candidate": cand, "ref_text": c["line"], "source": c["candidates"][cand]}
    (tts.REF / f"{who}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"locked {who} = {cand}")


def distinct():
    """Centered speaker similarity between every pair of locked voices (and Serena); a
    voice's own clones score 0.6-0.85, so a pair above ~0.5 may sound like one person."""
    refs = sorted(p.stem for p in tts.REF.glob("*.wav"))
    x = {w: tts.xvector(tts.REF / f"{w}.wav") for w in refs}
    x["SERENA"] = tts.xvector(AUD / "_anchors" / "serena.wav")
    refs.append("SERENA")
    out = {f"{a}~{b}": round(tts.same_speaker(x[a], x[b]), 3) for i, a in enumerate(refs) for b in refs[i + 1:]}
    (AUD / "distinct.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    for k, v in sorted(out.items(), key=lambda kv: -kv[1])[:12]:
        print(f"{v:.3f} {k}")


ANCHORS = {"m": ["uncle_fu", "dylan", "eric", "ryan", "aiden"], "f": ["serena", "vivian", "ono_anna", "sohee"]}
ANCHOR_LINE = "今天天气不错，我们一起去公园走走吧，顺便买点儿水果回来。"


def sex_scores(roles=None):
    """Speaker-embedding sex score for every candidate: cosine to the mean x-vector of the
    male presets minus cosine to the female presets (> 0 sounds male, < 0 female).
    Pitch alone can't tell a shouting young man from a woman; the embedding can."""
    d = AUD / "_anchors"
    d.mkdir(parents=True, exist_ok=True)
    cent = {}
    for sex, names in ANCHORS.items():
        vs = []
        for n in names:
            f = d / f"{n}.wav"
            if not f.exists():
                tts.custom(ANCHOR_LINE, n, 11, f)
            v = tts.xvector(f)
            vs.append(v / np.linalg.norm(v))
        cent[sex] = np.mean(vs, axis=0)
    path = AUD / "report.json"
    rep = json.loads(path.read_text(encoding="utf-8"))
    for who, cands in rep.items():
        if roles and who not in roles:
            continue
        for cand, r in cands.items():
            x = tts.xvector(AUD / who / f"{cand}_ref.wav")
            r["summary"]["sex"] = round(tts.cosine(x, cent["m"]) - tts.cosine(x, cent["f"]), 3)
            print(who, cand, r["summary"]["sex"], flush=True)
    path.write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")


STABILITY = [
    "好。",
    "真的吗？太好了！",
    "一共是三百四十五块，谢谢。",
    "嗯……我想想。要不我们明天下午再说吧？",
    "从这儿一直往前走，到第二个路口往左拐，再走五分钟就到了，银行就在邮局对面。",
    "你别着急，慢慢说。",
]


def stability(names):
    """Six varied lines per locked voice through the production checks (tools/audio.py)."""
    import audio as au
    out_f = AUD / "stability.json"
    res = json.loads(out_f.read_text(encoding="utf-8")) if out_f.exists() else {}
    for who in names or sorted(p.stem for p in tts.REF.glob("*.wav")):
        ref = an.pitch_profile(tts.REF / f"{who}.wav")
        x = tts.xvector(tts.REF / f"{who}.wav")
        res[who] = []
        for i, text in enumerate(STABILITY):
            f = AUD / who / f"stab{i}.wav"
            if not f.exists():
                tts.clone(text, who, f, seed=11)
            ok, info = au.check_line({"id": f"stab{i}", "who": who, "text": text, "kind": "line"}, f, ref, None, x)
            res[who].append({"text": text, "ok": ok, **{k: info[k] for k in ("heard", "toned", "f0", "outlier", "sim", "fail")}})
            print(who, i, ok, info["f0"], info["sim"], info["fail"], info["heard"], flush=True)
        out_f.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    cmd, rest = (sys.argv[1], sys.argv[2:]) if len(sys.argv) > 1 else ("", [])
    if cmd == "audition":
        audition(rest)
    elif cmd == "report":
        report(rest)
    elif cmd == "lock" and len(rest) == 2:
        lock(*rest)
    elif cmd == "speaker":
        speaker_scores(rest)
    elif cmd == "sex":
        sex_scores(rest)
    elif cmd == "stability":
        stability(rest)
    elif cmd == "distinct":
        distinct()
    else:
        print(__doc__)
