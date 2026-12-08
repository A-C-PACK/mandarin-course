"""Record a tone-drill line such as 妈、麻、马、骂。 (Decisions D57, D70).

    PY=~/projects/curso-espanol/.venv/bin/python
    $PY tools/tone_drill.py ID --joined [--seeds 12]   # D70: one syllable per take, joined
    $PY tools/tone_drill.py ID [--seeds 30]            # D57: whole line, waived

--joined (D70, the default way now): each syllable is recorded on its own in the line's voice
(cloned from its locked reference) in the syllable carrier 这个字读作：X。 and cut out, as
Serena's syllable cards are, and must pass the same checks (the carrier heard with that
syllable, a cut of 0.25-1.1 s, Sixty Radicals' single-syllable tone rule) and one more:
Whisper must write the very character (麻, not 妈 or 马), so the transcript confirms the tone
too. The syllables are joined with 0.45 s pauses into the line, which then gets the normal
line checks, with two changes: the toned transcript of the joined line is not required
(alone, a *ma* is written by frequency, so it can't confirm 麻 or 骂; each syllable's own
carrier transcript already did), only the toneless one; and same speaker is measured on the
four whole carrier takes (about 6 s of the voice), since four lone syllables give the speaker
embedding too little to go on (0.37-0.47 for LEAH's and OLDER_F's). Such a clip passes (`ok`,
method `joined_syllables`) and is not waived.

Without --joined (D57, kept for the record): Whisper writes a lone "ma" by frequency (almost always 妈), so these lines can't pass the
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
import itertools
import re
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


PAUSE = 0.45
KEEP = 3          # passing takes kept per syllable; their combinations are tried for the line checks


def joined(line, nseeds):
    """D70: each syllable in its own carrier take in the line's voice, checked as a syllable card,
    then joined with pauses; -> (record, wav) or None."""
    import numpy as np
    import soundfile as sf
    who, text = line["who"], line["text"]
    cid = line["id"]
    chars = [c for c in text if an.HAN.match(c)]
    tones = [int(s[-1]) if s[-1].isdigit() else 5 for s in an.syllables(text)]
    pys = [p for p in re.findall(r"[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+", line.get("pinyin", "").lower())]
    if len(pys) != len(chars):
        pys = [None] * len(chars)
    takes, sr0 = [], None          # up to KEEP passing takes per syllable
    for k, (ch, tone) in enumerate(zip(chars, tones)):
        syl_line = {"id": f"{cid}_s{k}", "who": who, "kind": "syllable", "text": ch,
                    "pinyin": pys[k] or ""}
        got = []
        for seed in (au.SEEDS * 2)[:nseeds]:
            full = au.WAV / f"{cid}.s{k}.full.wav"
            cut = au.WAV / f"{cid}.s{k}.wav"
            tts.clone(tts.CARRIER_SYL.format(ch), who, full, seed=seed)
            a, sr = sf.read(full, dtype="float32")
            a = a.mean(axis=1) if a.ndim > 1 else a
            c, found = au.last_segment(a, sr, gap=0.10)
            sf.write(cut, c, sr)
            ok, info = au.check_carrier(syl_line, full, cut, found)
            heard_ch = [x for x in info["heard"] if an.HAN.match(x)]
            if ok and (not heard_ch or heard_ch[-1] != ch):   # stricter than a card: the very character,
                ok = False                                   # so Whisper confirms the tone too (麻 not 马)
                info["fail"] = ["character"]
            full.unlink()
            cut.unlink()
            print(f"   {ch} tone {tone} seed {seed}: {'ok' if ok else 'FAIL ' + ','.join(info['fail'])}"
                  f"  heard {info['heard']}  contour {info.get('contour')}", flush=True)
            if ok:
                sr0 = sr0 or sr
                got.append((c, a, {"char": ch, "seed": seed, "heard": info["heard"], "contour": info.get("contour"),
                                "seconds": info["seconds"]}))
                if len(got) >= KEEP:
                    break
        if not got:
            print(f"no take of {ch} passes")
            return None
        takes.append(got)
    gap = np.zeros(int(PAUSE * sr0), dtype="float32")
    qa = au.load(au.QA, {})
    voices = au.Voices(qa)
    want = an.syllables(text, False)
    wav = au.WAV / f"{cid}.joined.wav"
    best = None
    for combo in itertools.product(*[range(len(t)) for t in takes]):   # first takes first
        out = []
        for k, j in enumerate(combo):
            out += ([gap] if k else []) + [takes[k][j][0].astype("float32")]
        sf.write(wav, np.concatenate(out), sr0)
        ok, info = au.check_line(line, wav, voices.ref(who), voices.median(who), voices.x(who))
        heard = an.syllables(info.get("heard_norm", info["heard"]), False)
        # same speaker: four lone "ma" give the speaker embedding too little to go on (LEAH's
        # joined takes 0.37-0.46), so the check runs on the four whole carrier takes the
        # syllables were cut from (about 6 s of the voice), with the same 0.5 threshold
        both = au.WAV / f"{cid}.carriers.wav"
        sf.write(both, np.concatenate([takes[k][j][1].astype("float32") for k, j in enumerate(combo)]), sr0)
        info["sim_joined"] = info.get("sim")
        info["sim"] = round(tts.same_speaker(voices.x(who), tts.xvector(both)), 3)
        both.unlink()
        fail = [f for f in info["fail"] if f not in ("transcript", "speaker")] + \
            ([] if heard == want else ["transcript"]) + ([] if info["sim"] >= au.SAME else ["speaker"])
        info.update(fail=fail, status="fail" if fail else "pass", method="joined_syllables",
                    syllables=[takes[k][j][2] for k, j in enumerate(combo)], pause=PAUSE,
                    transcript_note="toneless transcript must match every syllable; Whisper can't tell 妈 麻 马 骂 "
                                    "apart alone, so each syllable's tone is checked on its own take (D70)")
        print("joined", combo, "ok" if not fail else f"FAIL {fail}", "heard", info["heard"], "sim", info.get("sim"), flush=True)
        if not fail:
            return info, wav
    return None


def main():
    cid = sys.argv[1]
    nseeds = int(sys.argv[sys.argv.index("--seeds") + 1]) if "--seeds" in sys.argv else 30
    man = {l["id"]: l for l in au.load(au.ROOT / "audio" / "manifest.json", [])}
    line = man[cid]
    who, text = line["who"], line["text"]
    tones = [int(s[-1]) if s[-1].isdigit() else 5 for s in an.syllables(text)]
    if "--joined" in sys.argv:
        au.WAV.mkdir(parents=True, exist_ok=True)
        got = joined(line, int(sys.argv[sys.argv.index("--seeds") + 1]) if "--seeds" in sys.argv else 12)
        if not got:
            print("nothing kept")
            sys.exit(1)
        info, wav = got
        final = au.WAV / f"{cid}.wav"
        wav.replace(final)
        lufs, tp, dur = au.master(final, au.AUDIO / f"{cid}.mp3", au.TEMPO.get("master", {}).get(who, 1.0))
        rec = {"who": who, "kind": "line", "text": text, "key": au.key(line), **info,
               "lufs": round(lufs, 2), "tp": round(tp, 2), "dur": round(dur, 2),
               "date": datetime.date.today().isoformat()}
        rec["ok"] = au.master_ok(rec)
        au.set_status(rec)
        qa = au.load(au.QA, {})
        qa[cid] = rec
        au.save(au.QA, qa)
        if rec["ok"]:
            wf = au.AUDIO / "qa_waivers.json"
            w = au.load(wf, {})
            if w.pop(cid, None):
                au.save(wf, w)
                print("waiver removed")
        print("kept", cid, rec["status"])
        return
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
