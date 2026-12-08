"""Erhua (儿化) check: does a clip say the -r of 一点儿, 哪儿, 这儿 …? (Decision in PROGRESS.md)

    PY=~/projects/curso-espanol/.venv/bin/python
    $PY tools/erhua.py clip.wav "我会说一点儿英语。"      # measure one file
    $PY tools/erhua.py --calibrate                        # controls with and without 儿 per voice
    $PY tools/erhua.py --manifest [--ids a,b]             # every manifest line with erhua

Whisper often writes 一点儿 as 一点 (its training text drops the 儿), so a passing transcript
says nothing about the -r. Two independent signals, both measured on the 儿 syllable:

1. F3 drop (acoustic). Retroflexion pulls the third formant down hard (to about 0.6-0.75 of
   the speaker's usual F3); a plain -an / -a final keeps F3 where it is. The host syllable
   (点 in 一点儿) is located with Whisper's word times, F1-F3 are tracked with Praat's Burg
   method (parselmouth in .venv-audio; 25 ms windows, 10 ms steps) on voiced frames, and the score is
   `f3_ratio` = the 25th percentile of F3 over the syllable's last 60 % / the median F3 of
   all the clip's other voiced frames.
2. Prompted Whisper. A second pass with the 儿 words in the prompt ("…注意儿化音：一点儿。", the
   character before the host included since D79: 有点儿, 面条儿):
   on 54 no-儿 controls (the same lines said with 一点 / 哪里 by six cast voices, three seeds)
   it wrote 儿 0 times; on the 54 儿 takes it wrote 儿 in 39, and those 39 have clearly lower
   F3 (median ratio 0.87) than the 15 it didn't (0.97, the same as the controls), so the
   misses look like real missing -r (mostly sentence-final 一点儿。).

Rule (`--calibrate`, voices/auditions/erhua_calibration.json): a clip passes when the
prompted pass writes every suffix 儿 AND f3_ratio is not above the controls' median (0.972).
F3 alone overlaps too much to decide (formants on 0.2 s syllables are noisy), so it
only vetoes a "heard" 儿 whose F3 didn't move. tools/audio.py runs this on every line with
erhua and fails the take ("erhua") otherwise, so a failing clip is re-recorded on another seed.
"""

import sys as _sys
import pathlib as _pl
_here = str(_pl.Path(__file__).resolve().parent)
_sys.path[:] = [p for p in _sys.path if p not in ("", _here)] + [_here]

import difflib
import json
import pathlib
import sys

import numpy as np
from scipy.signal import resample_poly

import analysis as an

ROOT = pathlib.Path(__file__).resolve().parent.parent
CAL = ROOT / "voices" / "auditions" / "erhua_calibration.json"
# 儿 as a full syllable ér, not a suffix
FULL_ER = ("儿子", "女儿", "儿童", "婴儿", "幼儿", "孤儿", "儿女", "健儿", "胎儿", "儿科", "男儿", "儿歌", "儿媳")
F3_RATIO_MAX = 0.97        # default until --calibrate writes one (see CAL)
TAIL_PAD = 0.05            # s: Whisper's word end often falls before the -r is finished


def positions(text):
    """Indexes of the host characters of suffix 儿 (点 in 一点儿) in text."""
    out = []
    for i, c in enumerate(text):
        if c != "儿" or i == 0 or not an.HAN.match(text[i - 1]):
            continue
        if any(w in text[max(0, i - 1):i + 2] for w in FULL_ER):
            continue
        out.append(i - 1)
    return out


def needs_check(text):
    return bool(positions(text))


def formant_track(data, rate, ceiling=5500):
    """[(t, f0 or None, [F1, F2, F3] or None)] every 10 ms: Praat's Burg formants
    (parselmouth; ceiling 5500 Hz for women, 5000 for men) on frames Praat finds voiced."""
    import parselmouth
    snd = parselmouth.Sound(np.asarray(data, dtype="float64"), sampling_frequency=rate)
    pitch = snd.to_pitch(time_step=0.01, pitch_floor=65, pitch_ceiling=450)
    form = snd.to_formant_burg(time_step=0.01, max_number_of_formants=5, maximum_formant=ceiling,
                               window_length=0.025, pre_emphasis_from=50)
    out = []
    for t in pitch.xs():
        f0 = pitch.get_value_at_time(t)
        if not f0 or np.isnan(f0):
            out.append((t, None, None))
            continue
        fs = [form.get_value_at_time(k, t) for k in (1, 2, 3)]
        out.append((t, f0, None if any(np.isnan(f) for f in fs) else fs))
    return out


def ceiling_for(who):
    try:
        cast = json.loads((ROOT / "voices" / "cast.json").read_text(encoding="utf-8"))
        return 5000 if cast.get(who, {}).get("sex") == "m" else 5500
    except Exception:
        return 5500


def _char_times(result):
    """Heard characters with (start, end), each word's time split evenly over its characters."""
    chars = []
    for seg in result.get("segments", []):
        for w in seg.get("words", []):
            hz = [c for c in w["word"] if an.HAN.match(c)]
            if not hz:
                continue
            step = (w["end"] - w["start"]) / len(hz)
            for k, c in enumerate(hz):
                chars.append((c, w["start"] + k * step, w["start"] + (k + 1) * step))
    return chars


def _spans(text, chars):
    """script index of each host char -> (start, end) of its syllable (+ a heard 儿 after it)."""
    script = [(i, c) for i, c in enumerate(text) if an.HAN.match(c)]
    a = "".join(c for _, c in script)
    b = "".join(c for c, _, _ in chars)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    amap = {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            amap[blk.a + k] = blk.b + k
    pos = {i: n for n, (i, _) in enumerate(script)}
    out = {}
    for h in positions(text):
        n = pos.get(h)
        if n is None or n not in amap:
            out[h] = None
            continue
        j = amap[n]
        s, e = chars[j][1], chars[j][2]
        if j + 1 < len(chars) and chars[j + 1][0] == "儿":
            e = chars[j + 1][2]
        out[h] = (s, e)
    return out


def _prompt(text):
    # the 儿 word with the character before its host (一点儿, 有点儿, 面条儿, 在哪儿): with only the
    # host (点儿, 条儿) the prompted pass missed clear -r takes (F3 0.59) of 面条儿 and 有点儿 (D79)
    ws = [text[h - 1:h + 2] if h > 0 and an.HAN.match(text[h - 1]) else text[h:h + 2] for h in positions(text)]
    return an.PROMPT + "注意儿化音：" + "、".join(dict.fromkeys(ws)) + "。"


def measure(wav, text, threshold=None, who=None):
    """-> {ok, f3_ratio (worst host), per: [...], prompted: heard text, prompted_er: bool}"""
    thr = threshold or load_threshold()
    m = an.whisper_model()
    r = m.transcribe(str(wav), language="zh", word_timestamps=True, temperature=0.0,
                     initial_prompt=_prompt(text), condition_on_previous_text=False)
    heard = r["text"].strip()
    spans = _spans(text, _char_times(r))
    data, rate = an.read_mono(wav)
    track = formant_track(data, rate, ceiling_for(who))
    per = []
    inside = np.zeros(len(track), bool)
    for h, sp in spans.items():
        if sp:
            for k, (t, _, _) in enumerate(track):
                if sp[0] <= t <= sp[1]:
                    inside[k] = True
    base = [fs[2] for k, (t, f0, fs) in enumerate(track) if fs and not inside[k]]
    f3_ref = float(np.median(base)) if len(base) > 10 else None
    for h, sp in spans.items():
        item = {"at": h, "word": text[max(0, h - 1):h + 2], "span": [round(sp[0], 2), round(sp[1], 2)] if sp else None}
        if sp and f3_ref:
            s, e = sp[0], sp[1] + TAIL_PAD
            tail = [fs[2] for t, f0, fs in track if fs and s + 0.4 * (e - s) <= t <= e]
            if len(tail) >= 2:
                item["f3_end"] = round(float(np.percentile(tail, 25)))
                item["f3_ratio"] = round(item["f3_end"] / f3_ref, 3)
        per.append(item)
    ratios = [p["f3_ratio"] for p in per if "f3_ratio" in p]
    worst = max(ratios) if ratios else None
    n_er = text.count("儿") - sum(text.count(w) for w in FULL_ER)
    prompted_er = heard.count("儿") >= n_er
    ok = prompted_er and (worst is None or worst <= thr)
    return {"ok": ok, "f3_ratio": worst, "f3_ref": round(f3_ref) if f3_ref else None,
            "threshold": thr, "per": per, "prompted": heard, "prompted_er": prompted_er}


def load_threshold():
    try:
        return json.loads(CAL.read_text(encoding="utf-8"))["threshold"]
    except Exception:
        return F3_RATIO_MAX


# ------------------------------------------------------------------ calibration
CAL_LINES = [("我会说一点儿英语。", "我会说一点英语。"),
             ("你是美国哪儿人？", "你是美国哪里人？"),     # 哪里 as the no-r control of 哪儿
             ("我也会说一点儿。", "我也会说一点。")]
CAL_SEEDS = [11, 23, 37]


def calibrate(voices):
    import tts
    d = ROOT / "voices" / "auditions" / "_erhua"
    d.mkdir(parents=True, exist_ok=True)
    rows = []
    for who in voices:
        for li, (er, plain) in enumerate(CAL_LINES):
            for seed in CAL_SEEDS:
                for tag, text in (("er", er), ("no", plain)):
                    f = d / f"{who}_{li}_{tag}_{seed}.wav"
                    if not f.exists():
                        if who == "SERENA":      # card example phrases: the preset itself (tools/audio.py PLAIN)
                            tts.custom(text, "serena", seed, f, instruct="像汉语老师一样，用标准普通话清楚、自然地朗读。")
                        else:
                            tts.clone(text, who, f, seed=seed)
                    res = measure_control(f, er, text, who)
                    rows.append({"who": who, "line": li, "seed": seed, "er": tag == "er", **res})
                    print(who, li, tag, seed, res.get("f3_ratio"), res.get("prompted_er"), res.get("prompted"), flush=True)
    summary = summarize(rows)
    CAL.write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "rows"}, ensure_ascii=False))


def summarize(rows):
    """Threshold and rates from calibration rows. The prompted pass decides (it never wrote 儿
    on a no-儿 control); F3 must not stay at or above the controls' median, which is where a
    syllable without -r sits."""
    def q(v, p):
        return round(float(np.percentile(v, p)), 3) if len(v) else None
    groups = {"er_heard": [r for r in rows if r["er"] and r["prompted_er"]],
              "er_not_heard": [r for r in rows if r["er"] and not r["prompted_er"]],
              "no": [r for r in rows if not r["er"]]}
    out = {}
    for g, rs in groups.items():
        v = [r["f3_ratio"] for r in rs if r.get("f3_ratio") is not None]
        out[g] = {"n": len(rs), "f3_p10": q(v, 10), "f3_median": q(v, 50), "f3_p90": q(v, 90)}
    out["prompted_er_rate"] = {"er": round(float(np.mean([r["prompted_er"] for r in rows if r["er"]])), 3),
                               "no": round(float(np.mean([r["prompted_er"] for r in rows if not r["er"]])), 3)}
    thr = out["no"]["f3_median"]
    return {"threshold": thr, "rule": "pass = the prompted Whisper pass writes every suffix 儿 AND f3_ratio <= threshold "
            "(the median F3 ratio of the no-儿 controls); f3_ratio missing (too few voiced frames) leaves the prompted pass to decide",
            **out, "rows": rows}


def measure_control(wav, er_text, said, who=None):
    """Measure a take of `said` at the host syllable of `er_text` (the controls have no 儿,
    so the script for alignment is what was said, with the host found by position)."""
    if said == er_text:
        return measure(wav, er_text, threshold=9, who=who)
    # map the host: 一点儿 -> 一点 (same host char), 哪儿 -> 哪里 (host 哪, span of 哪 + 里)
    m = an.whisper_model()
    r = m.transcribe(str(wav), language="zh", word_timestamps=True, temperature=0.0,
                     initial_prompt=_prompt(er_text), condition_on_previous_text=False)
    heard = r["text"].strip()
    chars = _char_times(r)
    script = [c for c in said if an.HAN.match(c)]
    b = "".join(c for c, _, _ in chars)
    sm = difflib.SequenceMatcher(None, "".join(script), b, autojunk=False)
    amap = {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            amap[blk.a + k] = blk.b + k
    host = er_text[positions(er_text)[0]]
    n = "".join(script).find(host)
    data, rate = an.read_mono(wav)
    track = formant_track(data, rate, ceiling_for(who))
    if n < 0 or n not in amap:
        return {"f3_ratio": None, "prompted": heard, "prompted_er": "儿" in heard}
    j = amap[n]
    s, e = chars[j][1], chars[j][2] + TAIL_PAD
    base = [fs[2] for t, f0, fs in track if fs and not (s <= t <= e)]
    f3_ref = float(np.median(base))
    tail = [fs[2] for t, f0, fs in track if fs and s + 0.4 * (e - s) <= t <= e]
    ratio = round(float(np.percentile(tail, 25)) / f3_ref, 3) if len(tail) >= 2 else None
    return {"f3_ratio": ratio, "f3_ref": round(f3_ref), "prompted": heard, "prompted_er": "儿" in heard}


def main():
    args = sys.argv[1:]
    if "--summarize" in args:          # recompute the summary from the stored rows
        rows = json.loads(CAL.read_text(encoding="utf-8"))["rows"]
        CAL.write_text(json.dumps(summarize(rows), ensure_ascii=False, indent=1), encoding="utf-8")
        print(json.dumps({k: v for k, v in summarize(rows).items() if k != "rows"}, ensure_ascii=False))
        return
    if "--calibrate" in args:
        voices = [a for a in args if not a.startswith("--")] or \
            sorted(p.stem for p in (ROOT / "voices" / "ref").glob("*.wav"))
        calibrate(voices)
        return
    if "--manifest" in args:
        ids = set((args[args.index("--ids") + 1] if "--ids" in args else "").split(",")) - {""}
        man = json.loads((ROOT / "audio" / "manifest.json").read_text(encoding="utf-8"))
        for l in man:
            if l.get("kind", "line") != "line" or not needs_check(l["text"]) or (ids and l["id"] not in ids):
                continue
            wav = ROOT / "audio" / "wav" / f"{l['id']}.wav"
            if not wav.exists():
                wav = ROOT / "audio" / f"{l['id']}.mp3"
            res = measure(wav, l["text"], who=l["who"])
            print(json.dumps({"id": l["id"], "who": l["who"], "text": l["text"], **res}, ensure_ascii=False), flush=True)
        return
    wav, text = args[0], args[1]
    print(json.dumps(measure(wav, text), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
