"""Record a tone-drill line such as 妈、麻、马、骂。 (Decision D57).

    PY=~/projects/curso-espanol/.venv/bin/python
    $PY tools/tone_drill.py ID [--seeds 30]

Whisper writes a lone "ma" by frequency (almost always 妈), so these lines can't pass the
transcript check whatever the voice says. A take is kept instead when, split at its pauses
into one voiced stretch per syllable, every syllable fits its tone by Sixty Radicals'
single-syllable rule (analysis.fits on a five-point contour, semitones re 200 Hz), and it
passes the normal pitch-drift and speaker checks, and Whisper hears exactly as many
syllables as the line has. The record stays `ok: false` with
`syllable_tones_fit`; audio/qa_waivers.json gets the reason, and `--listen` lists it.
"""
import sys as _sys
import pathlib as _pl
_here = str(_pl.Path(__file__).resolve().parent)
_sys.path[:] = [p for p in _sys.path if p not in ("", _here)] + [_here]

import datetime
import sys

import analysis as an
import audio as au
import tts

REASON = ("Tone drill {text} ({py}). Whisper writes a lone \"ma\" by frequency, almost always 妈, so no take can "
          "pass the transcript check. The kept take was chosen instead by splitting it at its pauses and requiring "
          "each syllable to fit its tone by Sixty Radicals' single-syllable rule, measured from the voice's own pitch, "
          "plus the normal pitch-drift and speaker checks and the right number of syllables heard (record field syllable_tones_fit; tools/tone_drill.py). "
          "Listed in docs/AUDIO_LISTEN.md for a human ear.")


def stretches(path, n):
    """The n longest voiced stretches (semitone lists), in time order."""
    f0, _ = an.st_track(path)
    runs, cur = [], []
    for i, v in enumerate(f0 + [None]):
        if v is None:
            if len(cur) >= 5:
                runs.append(cur)
            cur = []
        else:
            cur.append((i, v))
    if len(runs) < n:
        return None
    runs = sorted(sorted(runs, key=len, reverse=True)[:n], key=lambda r: r[0][0])
    return [[v for _, v in r] for r in runs]


def main():
    cid = sys.argv[1]
    nseeds = int(sys.argv[sys.argv.index("--seeds") + 1]) if "--seeds" in sys.argv else 30
    man = {l["id"]: l for l in au.load(au.ROOT / "audio" / "manifest.json", [])}
    line = man[cid]
    who, text = line["who"], line["text"]
    tones = [int(s[-1]) if s[-1].isdigit() else 5 for s in an.syllables(text)]
    qa = au.load(au.QA, {})
    voices = au.Voices(qa)
    au.WAV.mkdir(parents=True, exist_ok=True)
    for seed in (au.SEEDS * 2)[:nseeds]:
        tmp = au.WAV / f"{cid}.drill.wav"
        tts.clone(text, who, tmp, seed=seed)
        ok, info = au.check_line(line, tmp, voices.ref(who), voices.median(who), voices.x(who))
        runs = stretches(tmp, len(tones))
        fit = [an.fits(t, an.contour5(r)) for t, r in zip(tones, runs)] if runs else [False] * len(tones)
        others = [f for f in info["fail"] if f != "transcript"]
        if len(an.syllables(info["heard"])) != len(tones):     # Whisper must hear as many syllables
            others.append("count")
        print(seed, fit, others, info["heard"], flush=True)
        if all(fit) and not others:
            final = au.WAV / f"{cid}.wav"
            tmp.replace(final)
            lufs, tp, dur = au.master(final, au.AUDIO / f"{cid}.mp3")
            rec = {"who": who, "kind": "line", "text": text, "key": au.key(line), **info,
                   "syllable_tones_fit": fit, "lufs": round(lufs, 2), "tp": round(tp, 2), "dur": round(dur, 2),
                   "seed": seed, "date": datetime.date.today().isoformat(), "ok": False}
            qa[cid] = rec
            au.save(au.QA, qa)
            wf = au.AUDIO / "qa_waivers.json"
            w = au.load(wf, {})
            w[cid] = {"text": text, "who": who, "date": rec["date"],
                      "reason": REASON.format(text=text, py=line.get("pinyin", ""))}
            au.save(wf, w)
            print("kept seed", seed)
            return
    print("no take fits; nothing kept")
    sys.exit(1)


if __name__ == "__main__":
    main()
