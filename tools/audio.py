"""Record, check and master every clip in audio/manifest.json (written by the build).

    PY=~/projects/curso-espanol/.venv/bin/python        # torch + whisper + pyloudnorm, read-only (D9)
    $PY tools/audio.py                      # record what's missing (or stale), check, master
    $PY tools/audio.py --manifest audio/manifest.sample.json   # another manifest
    $PY tools/audio.py --redo LEAH          # re-record one voice's clips
    $PY tools/audio.py --ids a1b2,c3d4      # re-record chosen clips
    $PY tools/audio.py --qa [--ids a,b]     # re-check existing clips (no recording)
    $PY tools/audio.py --remaster           # re-master every MP3 from its WAV master
    $PY tools/audio.py --import-trainer     # take Serena syllables/words from the Tone
                                            #   Trainer / Sixty Radicals if they pass here
    $PY tools/audio.py --verify             # exit 1 unless every manifest clip has a passing record
    $PY tools/audio.py --listen             # docs/AUDIO_LISTEN.md: pass-with-note clips to hear

MANIFEST (a JSON list; the build writes it, see VOICES.md "Manifest"):
    {"id": "3f9a0c1d2b4e",          # file name: audio/<id>.mp3
     "text": "你好！好久不见。",       # exactly what is on screen (simplified characters)
     "who": "LEAH",                 # a locked voice in voices/ref/, or SERENA
     "kind": "line",                # line | word | syllable
     "pinyin": "Hǎojiǔ bú jiàn.",   # the reading wanted, as the site shows it (word-spaced;
                                    #   used for words/syllables; part of the key for all)
     "say": "…"}                    # optional: different TTS input with the same reading

- line:      cloned from the voice's locked reference (voices/ref/<WHO>.wav); a preset voice
             (SERENA's example phrases on cards) is spoken by the preset directly;
             a leading speaker label "A：" is not spoken;
- word:      Serena (or the given preset) reads it in a carrier sentence "这个词读作：X。"
             (audio/pronounce.json "carriers" may give another sentence, or a cast voice to
             clone it in: 什么 is read by NARRATOR, D70);
             the word after the pause is cut out;
- syllable:  the same with "这个字读作：X。" (Sixty Radicals / Tone Trainer method).

CHECKS per take (a failing take is re-recorded with a new seed, up to --attempts, default 6):
- Whisper (zh) transcript vs. text, compared as pypinyin readings: lines need toneless
  >= 0.90 and toned >= 0.85 (Whisper writing 买 for 卖 costs `toned`); lines of <= 3
  syllables must match their syllables exactly; words/syllables: the carrier sentence must
  be heard with exactly the wanted syllables (any reading of each written character);
  Before comparing, the heard text is normalized (tools/transcript.py, D45): digit runs
  Whisper writes (138 2657 0418, 108) become the script's reading (幺三八…, 幺零八 /
  一百零八; a lone 2 as 两 where the script says 两), and an echo of the Whisper prompt is
  dropped. Clock times in a script (8:00—11:40) are spoken and compared as 八点到十一点四十 (D83). Proper-name rule (D45): a line
  failing only because a listed name (data/src/names.txt, audio/names.json) was heard as a
  nasal-final near-homophone (陈进 for 陈静) or a listed transliteration (卡特 for Carter)
  passes as "pass-with-note" if a second Whisper pass prompted with the name writes the name
  and meets the same thresholds; `--listen` lists these for a human ear. Records carry
  `status`: pass | pass-with-note | fail;
- tone contour: one syllable must fit its tone (Sixty Radicals' rule), two syllables are
  judged half by half (Tone Trainer's rule, 3+3 as 2+3, neutral tone by where it lands);
- pitch drift: median F0 against the voice's reference and its own running median
  (statements 0.75-1.30x, questions/exclamations 0.70-1.50x; lines of <= 6 syllables
  0.1 lower / 0.2 higher) and against its sex (a man's voice above 200 Hz and 1.45x his
  reference, or a woman's with 30 points more frames below 165 Hz than her reference, is
  a different person); flagged as low/high outliers;
- same speaker: centered x-vector similarity to the reference >= 0.5 for lines of 3 s
  or more (tts.same_speaker; own clones 0.6-0.85, other cast voices <= 0.45);
- erhua (tools/erhua.py): a line with suffix 儿 (一点儿, 哪儿) must be heard with 儿 by a
  Whisper pass prompted with the 儿 words, and the third formant must drop on that
  syllable (calibrated on no-儿 controls: voices/auditions/erhua_calibration.json). A take
  where F3 couldn't be measured passes on the prompted pass alone, so recording continues up
  to --attempts for an F3-confirmed one with a clear drop (<= 0.90, D70); `erhua.plain_er` records whether the normal
  pass wrote 儿 too (it almost never does: 2 of 54 calibration takes with 儿).
MASTERING: trim, pad 0.12/0.2 s, -16 LUFS integrated, true peak <= -1.5 dBTP, MP3 64 kb/s
mono 24 kHz; the decoded MP3 itself is measured. Record per clip: audio/qa.json, keyed by
id, with `key` = hash of who|kind|text(|pinyin|say): the build must refuse a clip whose
record is missing, not ok, or has a different key (text changed since recording).
Tempo: audio/tempo.json (`master`: atempo applied when encoding, default 1.0; `slow`: the
slow-playback rate the site offers for each voice).
"""

import sys as _sys
import pathlib as _pl
# tools/ holds other agents' modules (coverage.py, pinyin.py) whose names shadow packages
# torch/whisper import; keep this folder last on the path
_here = str(_pl.Path(__file__).resolve().parent)
_sys.path[:] = [p for p in _sys.path if p not in ("", _here)] + [_here]

import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

import analysis as an
import erhua
import transcript as tr
import tts

ROOT = tts.ROOT
AUDIO = ROOT / "audio"
WAV = AUDIO / "wav"
QA = AUDIO / "qa.json"
PRONOUNCE = AUDIO / "pronounce.json"
TEMPO_F = AUDIO / "tempo.json"
FFMPEG = str(pathlib.Path.home() / "tools" / "ffmpeg" / "ffmpeg")
TARGET, PEAK = -16.0, -1.5
CAST = json.loads((ROOT / "voices" / "cast.json").read_text(encoding="utf-8"))
SEEDS = [11, 23, 37, 41, 53, 67, 79, 97, 101, 131,      # --attempts up to 10 (default 6)
         149, 163, 181, 199, 211, 229, 241, 263, 283, 307,   # more seeds for --attempts 20 retakes
         311, 331, 347, 359, 373, 389, 401, 419, 433, 449,   # and up to 40 (erhua retakes, D75)
         461, 479, 491, 509, 521, 541, 557, 571, 587, 601]
SAME = 0.5              # centered x-vector similarity to the reference (tts.same_speaker);
                        # auditions: own clones 0.59-0.83 (usable candidates), other cast voices <= 0.45
ER_CLEAR = 0.90         # erhua: a clear F3 drop (calibration takes heard with 儿: median 0.87; pass <= 0.972)
SERENA_MID = 1.8        # middle of Serena's voice, semitones re 200 Hz (Tone Trainer)
TRAINERS = [ROOT.parent / "tone-trainer" / "src" / "audio", ROOT.parent / "radicals-site" / "src" / "audio"]
MARKS = {"āēīōūǖ": 1, "áéíóúǘ": 2, "ǎěǐǒǔǚ": 3, "àèìòùǜ": 4}
PLAIN_V = dict(zip("āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ", "aaaaeeeeiiiioooouuuuüüüü"))
# read alone these come out in their other reading, so a same-sound stand-in is spoken
# (Sixty Radicals' SPOKEN_AS); audio/pronounce.json "syllables" adds more
SPOKEN_AS = {"缝": "逢", "厦": "霎", "长": "掌", "鲭": "青", "艮": "亘", "杆": "竿",
             # keyed "char|pinyin": a polyphone read alone takes its other reading
             # (Serena said 还 as huán on 3 of 4 seeds), so a same-sound character stands in
             "还|hái": "孩", "还|huán": "环", "长|cháng": "常", "长|zhǎng": "掌", "行|xíng": "形",
             "行|háng": "航", "觉|jué": "决", "觉|jiào": "叫", "得|dé": "德",
             "重|zhòng": "众", "重|chóng": "虫", "乐|lè": "勒", "乐|yuè": "月", "好|hào": "号",
             "了|liǎo": "蓼", "为|wèi": "未", "为|wéi": "围", "地|dì": "弟",
             "要|yāo": "腰", "教|jiāo": "交", "教|jiào": "叫", "便|pián": "骈", "都|dū": "督"}
LETTERS = {"T": {"ti"}, "B": {"bi"}}      # Whisper writes a lone tī / bì as a letter


def load(p, default):
    p = pathlib.Path(p)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def save(p, obj):
    pathlib.Path(p).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")


TEMPO = load(TEMPO_F, {})


def key(line):
    raw = "|".join(str(line.get(k, "")) for k in ("who", "kind", "text", "pinyin", "say"))
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]


def kind(line):
    return line.get("kind", "line")


# ------------------------------------------------------------------ readings wanted
def syl(p):
    """'xiǎng' -> ('xiang', 3); no mark = neutral tone 5."""
    tone = next((t for marks, t in MARKS.items() if any(c in marks for c in p)), 5)
    return "".join(PLAIN_V.get(c, c) for c in p.lower()), tone


_SYLS = []


def valid_syllables():
    if not _SYLS:
        from pypinyin.pinyin_dict import pinyin_dict
        _SYLS.append({syl(p)[0] for v in pinyin_dict.values() for p in v.split(",")} | {"r"})
    return _SYLS[0]


def split_pinyin(py, n):
    """'Zhōngguó' / 'nǐ hǎo' / "xī'ān" -> [(syllable, tone)] with exactly n syllables (the
    build writes word-spaced pinyin, D5), or None if it can't be split that way."""
    toks = re.findall(r"[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüv]+", py.lower().replace("v", "ü"))
    plain = ["".join(PLAIN_V.get(c, c) for c in t) for t in toks]
    ok = valid_syllables()
    best = {}

    def seg(t, i, k):          # split token t from i into exactly k syllables (longest first)
        if i == len(t):
            return [] if k == 0 else None
        if k == 0:
            return None
        key = (t, i, k)
        if key not in best:
            best[key] = None
            if i > 0 and t[i] in "aoe":     # pinyin writes an apostrophe before a/o/e inside a word
                return None                  # (Jiānádà is jiā ná dà, not jiān á dà)
            for j in range(min(len(t), i + 6), i, -1):
                if t[i:j] in ok:
                    rest = seg(t, j, k - 1)
                    if rest is not None:
                        best[key] = [(i, j)] + rest
                        break
        return best[key]

    def spread(m, ts):         # syllables per token, summing to n
        if not ts:
            return [] if m == 0 else None
        for k in range(1, m + 1):
            sp = seg(ts[0], 0, k)
            if sp is not None:
                rest = spread(m - k, ts[1:])
                if rest is not None:
                    return [sp] + rest
        return None

    parts = spread(n, plain)
    if parts is None:
        # erhua: the text's 儿 is dropped before counting (an.norm_zh), so drop its r too
        toks = [t[:-1] if t.endswith("r") and len(t) > 2 else t for t in toks]
        plain = ["".join(PLAIN_V.get(c, c) for c in t) for t in toks]
        parts = spread(n, plain)
    if parts is None:
        return None
    out = []
    for t, sp in zip(toks, parts):
        for a, b in sp:
            out.append(syl(t[a:b]))
    return out


def wanted(line):
    """[(syllable, tone)] for a word or syllable: from its pinyin field (the course writes
    一/不 with their spoken tones and leaves 3+3 unmarked, D5), else pypinyin with only
    一/不 sandhi."""
    t = an.norm_zh(line["text"])
    if line.get("pinyin"):
        got = split_pinyin(line["pinyin"], len(t))
        if got:
            return got
    from pypinyin import Style, lazy_pinyin
    plain = lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True)
    sandhi = lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True, tone_sandhi=True, v_to_u=True)
    toned = [s if c in "一不" else p for c, p, s in zip(t, plain, sandhi)]
    return [(p[:-1], int(p[-1])) if p[-1].isdigit() else (p, 5) for p in toned]


def heard_matches(said, want):
    """Did Whisper hear exactly these syllables? Any reading of each written character counts."""
    said = an.norm_zh(said) if not any(c in LETTERS for c in said) else said
    chars = [c for c in said if "㐀" <= c <= "鿿" or c in LETTERS]
    return len(chars) == len(want) and all(w in (LETTERS.get(c) or an.readings(c)) for c, w in zip(chars, want))


# ------------------------------------------------------------------ cutting carrier takes
def last_segment(a, sr, gap=0.10, pad=(0.05, 0.12)):
    """The speech after the last pause of `gap` s or more (0.10 for a syllable; 0.16 for a
    word, since a stop inside a word is a short silence too)."""
    fr = int(0.01 * sr)
    rms = np.array([np.sqrt(np.mean(a[i:i + fr] ** 2)) for i in range(0, len(a) - fr, fr)])
    loud = rms >= 0.02 * rms.max() + 1e-4
    end = int(np.flatnonzero(loud)[-1]) + 1
    need = int(gap * 100)
    i, quiet = end - 1, 0
    while i > 0 and quiet < need:
        i -= 1
        quiet = 0 if loud[i] else quiet + 1
    start = i + quiet if quiet >= need else 0
    cut = a[max(0, start * fr - int(pad[0] * sr)):min(len(a), end * fr + int(pad[1] * sr))].copy()
    n = int(0.02 * sr)
    cut[:n] *= np.linspace(0, 1, n)
    cut[-n:] *= np.linspace(1, 0, n)
    return cut, start > 0


# ------------------------------------------------------------------ checks
def statement(text):
    t = text.strip()
    return not any(c in t for c in "？?！!")


def drift_check(who, text, prof, ref, median):
    """-> (drift flag, 'low'/'high'/None). The base is the voice's running median of passing
    lines once it has 20, else its reference clip."""
    if not prof:
        return False, None
    n = len(an.norm_zh(text))
    sex = CAST.get(who, {}).get("sex")
    f0 = prof["f0"]
    rf0, rlow = (ref["f0"], ref["low"]) if ref else (None, None)
    # a different person: a man's voice far up in the female range, a woman's voice
    # dropping into the male range much more than her reference does
    if sex == "m" and rf0 and f0 > 200 and f0 > 1.45 * rf0:
        return True, "high"
    if sex == "f" and rlow is not None and prof["low"] > max(0.35, rlow + 0.30):
        return True, "low"
    base = median or rf0
    if not base:
        return False, None
    lo, hi = (0.75, 1.30) if statement(text) else (0.70, 1.50)
    if n <= 6:                      # short lines and exclamations swing further
        lo, hi = lo - 0.1, hi + 0.2
    if f0 < lo * base:
        return True, "low"
    if f0 > hi * base:
        return True, "high"
    return False, None


_NAMES = None


def names():
    global _NAMES
    if _NAMES is None:
        _NAMES = tr.load_names(ROOT)
    return _NAMES


def match_ok(text, m):
    if len(an.syllables(text, False)) <= 3:
        return m["toneless"] == 1.0
    return m["toneless"] >= 0.90 and m["toned"] >= 0.85


def transcribe_prompted(wav, prompt):
    return an.whisper_model().transcribe(str(wav), language="zh", temperature=0.0,
                                         initial_prompt=prompt, condition_on_previous_text=False)


def name_check(text, wav, heard):
    """The proper-name rule (D45, tools/transcript.py): -> (ok, info). A transcript that fails
    only by a listed name's near-homophone (陈进 for 陈静, 卡特 for Carter) passes when a second
    Whisper pass, prompted with the name, writes the name itself and meets the normal thresholds."""
    cn, latin = names()
    fixed, notes = tr.name_substitute(text, heard, cn, latin)
    if not notes or not match_ok(text, an.reading_match(text, fixed)):
        return False, {}
    want = [n for n in cn if n in text] + [w for w, _ in tr.latin_names(text)]
    prompt = an.PROMPT + "人名：" + "、".join(want) + "。"
    heard2 = transcribe_prompted(wav, prompt)["text"].strip()
    h2 = tr.normalize_heard(text, heard2)
    m2 = an.reading_match(text, h2)
    written = all(w.lower() in h2.lower() for w in want)
    ok = written and match_ok(text, m2)
    return ok, {"name_note": notes, "heard_prompted": heard2, "prompted_match": m2, "name_written": written}


def check_line(line, wav, ref, median, xref):
    text = tr.spoken_times(line["text"])          # 8:00—11:40 is read 八点到十一点四十 (D83)
    r = an.transcribe(wav)
    heard = r["text"].strip()
    norm = tr.normalize_heard(text, heard)       # digits as the script reads them (D45)
    m = an.reading_match(text, norm)
    status = "pass"
    named = {}
    words_ok = match_ok(text, m)
    if not words_ok:
        words_ok, named = name_check(text, wav, norm)
        if words_ok:
            status = "pass-with-note"
    prof = an.pitch_profile(wav)
    drift, side = drift_check(line["who"], text, prof, ref, median)
    data, sr = an.read_mono(wav)
    sim = None
    if len(data) / sr >= 3.0 and xref is not None:
        sim = round(tts.same_speaker(xref, tts.xvector(wav)), 3)
    same = sim is None or sim >= SAME
    info = {"heard": heard, **m, "diff": an.diffs(text, norm), "f0": round(prof["f0"]) if prof else None,
            "low": round(prof["low"], 2) if prof else None, "drift": drift, "outlier": side, "sim": sim}
    if norm != heard:
        info["heard_norm"] = norm
    info.update(named)
    er_ok = True
    if erhua.needs_check(text):          # 一点儿, 哪儿 …: Whisper drops 儿, so check the -r itself
        er = erhua.measure(wav, text, who=line["who"])
        er_ok = er["ok"]
        info["erhua"] = {k: er[k] for k in ("ok", "f3_ratio", "prompted", "prompted_er", "threshold")}
        # also heard by the normal (unprompted) pass? Recorded for the listening list; it can't
        # be required: on the 54 calibration takes with 儿 that pass wrote it twice (D70)
        info["erhua"]["plain_er"] = heard.count("儿") >= len(erhua.positions(text))
    info["fail"] = [k for k, bad in (("transcript", not words_ok), ("pitch", drift), ("speaker", not same),
                                     ("erhua", not er_ok)) if bad]
    info["status"] = "fail" if info["fail"] else status
    return not info["fail"], info


def light_last_ok(path, before):
    """3+ syllable words ending in a light syllable (小朋友 xiǎopéngyou, D75): the last quarter of
    the voiced frames stands for the light syllable, the quarter before it for the end of the
    syllable it follows, judged by the Tone Trainer's light-tone rule (analysis.light_fits)."""
    f0, _ = an.st_track(path)
    v = [x for x in f0 if x is not None]
    if len(v) < 20:
        return False, {"why": "no pitch"}
    q = len(v) // 4
    last, prev = an.contour5(v[-q:]), an.contour5(v[-2 * q:-q])
    ok = bool(last and prev and an.light_fits(before, last, prev, SERENA_MID))
    return ok, {"light_contours": [prev, last], "light_fits": ok}


def check_carrier(line, full, cut, found, carrier=None):
    """A Serena word or syllable: the carrier heard right, the cut heard right (words), the tones fit."""
    want = wanted(line)
    k = kind(line)
    carrier = an.norm_zh(carrier) if carrier else ("这个字读作" if k == "syllable" else "这个词读作")
    said = tr.normalize_heard(carrier + line["text"], an.transcribe(full)["text"].strip())   # prompt echo dropped
    from pypinyin import Style, lazy_pinyin
    cw = [(s, 0) for s in lazy_pinyin(carrier, style=Style.NORMAL)]
    data, sr = an.read_mono(cut)
    secs = len(data) / sr
    info = {"heard": said, "seconds": round(secs, 3), "pinyin": [f"{s}{t}" for s, t in want]}
    fail = []
    if not found:
        fail.append("cut")
    if not heard_matches(said, [s for s, _ in cw + want]):
        fail.append("transcript")
    if len(want) >= 2:
        cut_said = tr.normalize_heard(line["text"], an.transcribe(cut)["text"].strip())
        info["heard_cut"] = cut_said
        if not heard_matches(cut_said, [s for s, _ in want]):
            fail.append("transcript_cut")
    lo, hi = (0.25, 1.1) if len(want) == 1 else (0.4, 0.75 * len(want) + 0.2)
    if not lo <= secs <= hi:
        fail.append("length")
    ok, notes = an.word_tones_ok(cut, [t for _, t in want], SERENA_MID)
    if ok is None and len(want) >= 3 and want[-1][1] == 5:
        ok, notes = light_last_ok(cut, want[-2][1])
    info.update(notes)
    if ok is False:
        fail.append("tone")
    info["tone_checked"] = ok is not None
    info["fail"] = fail
    info["status"] = "fail" if fail else "pass"
    return not fail, info


# ------------------------------------------------------------------ mastering
def trim(data, rate, thresh_db=-45):
    w = int(0.01 * rate)
    env = np.convolve(np.abs(data), np.ones(w) / w, "same")
    on = np.where(env > 10 ** (thresh_db / 20) * np.max(np.abs(data)))[0]
    if not len(on):
        return data
    a, b = max(0, on[0] - int(0.03 * rate)), min(len(data), on[-1] + int(0.06 * rate))
    return data[a:b]


def master(src, dst, tempo=1.0):
    """Trim, pad, set loudness, limit peaks, encode; returns (lufs, tp, dur) of the decoded MP3."""
    import pyloudnorm
    data, rate = an.read_mono(src)
    data = trim(data, rate)
    data = np.concatenate([np.zeros(int(0.12 * rate)), data, np.zeros(int(0.2 * rate))])
    lufs = pyloudnorm.Meter(rate).integrated_loudness(np.concatenate([data, np.zeros(rate)]))
    gain = 10 ** ((TARGET - lufs) / 20) if np.isfinite(lufs) else 1.0
    with tempfile.TemporaryDirectory() as td:
        tmp, dec = pathlib.Path(td) / "a.wav", pathlib.Path(td) / "d.wav"
        ceiling = 0.74          # limiter at -2.6 dBFS leaves room for MP3 overshoot
        for _ in range(10):
            sf.write(tmp, (data * gain).astype(np.float32), rate, subtype="FLOAT")
            af = (f"atempo={tempo}," if tempo != 1.0 else "") + \
                f"alimiter=limit={ceiling:.3f}:attack=1:release=40:level=false,aresample=24000"
            subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(tmp), "-af", af,
                            "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", str(dst)], check=True)
            subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(dst), str(dec)], check=True)
            loud = an.loudness(dec)
            peak_ok, level_ok = loud["tp"] <= PEAK, abs(loud["lufs"] - TARGET) <= 0.3
            if peak_ok and level_ok:
                break
            if not peak_ok:
                ceiling *= 0.92
            if not level_ok:
                gain *= 10 ** ((TARGET - loud["lufs"]) / 20)
        d, r = an.read_mono(dec)
    return loud["lufs"], loud["tp"], len(d) / r


def master_ok(rec):
    return abs(rec["lufs"] - TARGET) <= 0.5 and rec["tp"] <= PEAK


def set_status(rec):
    """pass | pass-with-note (the name rule, D45: listed in docs/AUDIO_LISTEN.md) | fail."""
    if not rec.get("ok"):
        rec["status"] = "fail"
    elif rec.get("status") != "pass-with-note" or rec.get("fail"):
        rec["status"] = "pass"


# ------------------------------------------------------------------ recording
class Voices:
    """Locked references, their pitch and x-vectors, loaded on first use."""
    def __init__(self, qa):
        self.qa, self._ref, self._x = qa, {}, {}

    @staticmethod
    def ref_wav(who):
        """The locked reference, or for a preset voice (SERENA) its anchor clip."""
        p = tts.REF / f"{who}.wav"
        if not p.exists() and "preset" in CAST.get(who, {}):
            p = ROOT / "voices" / "auditions" / "_anchors" / f"{CAST[who]['preset']}.wav"
        return p if p.exists() else None

    def ref(self, who):
        if who not in self._ref:
            p = self.ref_wav(who)
            self._ref[who] = an.pitch_profile(p) if p else None
        return self._ref[who]

    def x(self, who):
        if who not in self._x:
            p = self.ref_wav(who)
            self._x[who] = tts.xvector(p) if p else None
        return self._x[who]

    def median(self, who):
        f = [v["f0"] for v in self.qa.values() if v.get("who") == who and v.get("ok") and v.get("f0")
             and v.get("kind") == "line" and len(an.norm_zh(v.get("text", ""))) > 3]
        return float(np.median(f)) if len(f) >= 20 else None


PLAIN = "像汉语老师一样，用标准普通话清楚、自然地朗读。"


def tts_text(line, fixes):
    text = line.get("say") or line["text"]
    text = re.sub(r"^\s*[A-Z][：:]\s*", "", text)     # "A：你叫什么名字？" (speaker labels in examples)
    for a, b in fixes.get("lines", {}).items():
        text = text.replace(a, b)
    return tr.spoken_times(text)


def record(line, qa, voices, fixes, attempts):
    who, cid, k = line["who"], line["id"], kind(line)
    WAV.mkdir(parents=True, exist_ok=True)
    best = None
    for n, seed in enumerate(SEEDS[:attempts]):
        tmp = WAV / f"{cid}.try{n}.wav"
        if k == "line":
            if who not in CAST:
                raise SystemExit(f"{cid}: unknown voice '{who}' (voices/cast.json)")
            if "preset" in CAST[who]:      # Serena's example phrases on cards: the preset itself
                tts.custom(tts_text(line, fixes), CAST[who]["preset"], seed, tmp, instruct=PLAIN)
            else:
                tts.clone(tts_text(line, fixes), who, tmp, seed=seed)
            ok, info = check_line(line, tmp, voices.ref(who), voices.median(who), voices.x(who))
        else:
            item = line.get("say") or line["text"]
            if k == "syllable":
                table = {**SPOKEN_AS, **fixes.get("syllables", {})}
                item = table.get(f"{item}|{line.get('pinyin', '')}", table.get(item, item))
            speaker = CAST.get(who, {}).get("preset", "serena")
            full = WAV / f"{cid}.full{n}.wav"
            alt = fixes.get("carriers", {}).get(line["text"])    # audio/pronounce.json: another carrier
            if alt and alt.get("clone"):                        # another cast voice reads it (什么, D70):
                tts.clone(alt["text"].format(item), alt["clone"], full, seed=seed)
            elif alt:                                           # for a word read as a question (什么)
                tts.custom(alt["text"].format(item), speaker, seed, full, instruct=alt.get("instruct", tts.INSTRUCT_WORD),
                           attempts=1, bounded=False)
            else:
                tts.carrier(item, k, seed, full, speaker=speaker)
            a, sr = sf.read(full, dtype="float32")
            a = a.mean(axis=1) if a.ndim > 1 else a
            cut, found = last_segment(a, sr, gap=0.10 if k == "syllable" else 0.16)
            sf.write(tmp, cut, sr)
            ok, info = check_carrier(line, full, tmp, found, alt["text"].rsplit("：", 1)[0] if alt else None)
            if alt and alt.get("clone"):
                info["spoken_by"] = alt["clone"]
            full.unlink()
        info.update(seed=seed, attempt=n)
        # erhua lines: a passing take whose F3 drop was actually measured (not left to the prompted
        # pass alone, when too few voiced frames) and is clear (<= ER_CLEAR, the median of the
        # calibration takes Whisper heard with 儿) is preferred; recording goes on (up to
        # --attempts) for one (D70)
        er = info.get("erhua", {})
        f3_seen = not er or er.get("f3_ratio") is not None
        clear = not er or (er.get("f3_ratio") or 9) <= ER_CLEAR
        plain_er = er.get("plain_er", True)
        score = (ok, f3_seen, clear, plain_er, -len(info["fail"]), info.get("toned", 1), info.get("sim") or 1)
        if best is None or score > best[0]:
            best = (score, tmp, info)
        print(f"   {cid} seed {seed}: {'ok' if ok else 'FAIL ' + ','.join(info['fail'])}"
              f"{'' if f3_seen else ' (no F3 measure)'}{'' if clear or not f3_seen else ' (F3 drop small)'}"
              f"  heard {info['heard']}", flush=True)
        if ok and clear:
            break
    score, path, info = best
    final = WAV / f"{cid}.wav"
    path.replace(final)
    for f in WAV.glob(f"{cid}.try*.wav"):
        f.unlink()
    lufs, tp, dur = master(final, AUDIO / f"{cid}.mp3", TEMPO.get("master", {}).get(who, 1.0))
    rec = {"who": who, "kind": k, "text": line["text"], "key": key(line), **info,
           "lufs": round(lufs, 2), "tp": round(tp, 2), "dur": round(dur, 2),
           "tries": info["attempt"] + 1, "date": datetime.date.today().isoformat()}
    rec["ok"] = bool(score[0]) and master_ok(rec)
    set_status(rec)
    qa[cid] = rec
    return rec


# ------------------------------------------------------------------ trainer clips
def trainer_clip(line):
    """(wav path, their record) for a Serena syllable/word the Tone Trainer or Sixty
    Radicals already made and checked with the same reading, else None."""
    t = line["text"]
    want = wanted(line)
    for d in TRAINERS:
        for name in ("singles.json", "words.json", "clips.json"):
            rec = load(d / name, {}).get(t)
            if not rec or rec.get("speaker") != "serena":
                continue
            p = rec.get("pinyin")
            tones = rec.get("tones") or [rec.get("tone")]
            pins = p if isinstance(p, list) else [p]
            if len(want) == 1 and isinstance(p, str):
                pins = [p]
            if [(s, tt) for s, tt in zip(pins, tones)] != [(s, tt) for s, tt in want]:
                continue
            for src in (d / "wav" / f"{t}.wav", TRAINERS[1] / "wav" / f"{t}.wav"):
                if src.exists():
                    return src, rec
            mp3 = d / "mp3" / f"{t}.mp3"
            if mp3.exists():
                return mp3, rec
    return None


def import_trainer(manifest, qa):
    n = 0
    for line in manifest:
        if kind(line) not in ("word", "syllable") or line["who"] != "SERENA":
            continue
        if qa.get(line["id"], {}).get("ok") and qa[line["id"]].get("key") == key(line):
            continue
        found = trainer_clip(line)
        if not found:
            continue
        src, theirs = found
        WAV.mkdir(parents=True, exist_ok=True)
        final = WAV / f"{line['id']}.wav"
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(src), "-ac", "1", str(final)], check=True)
        want = wanted(line)
        ok, notes = an.word_tones_ok(final, [t for _, t in want], SERENA_MID)
        if ok is None and len(want) >= 3 and want[-1][1] == 5:
            ok, notes = light_last_ok(final, want[-2][1])
        info = {"heard": theirs.get("heard"), "pinyin": [f"{s}{t}" for s, t in want], **notes,
                "source": str(src.relative_to(ROOT.parent)), "seed": theirs.get("seed"),
                "fail": [] if ok is not False else ["tone"], "tone_checked": ok is not None}
        lufs, tp, dur = master(final, AUDIO / f"{line['id']}.mp3")
        rec = {"who": "SERENA", "kind": kind(line), "text": line["text"], "key": key(line), **info,
               "lufs": round(lufs, 2), "tp": round(tp, 2), "dur": round(dur, 2), "tries": 0,
               "date": datetime.date.today().isoformat()}
        rec["ok"] = ok is not False and master_ok(rec)
        set_status(rec)
        if not rec["ok"]:                     # not good enough here: record it ourselves instead
            (AUDIO / f"{line['id']}.mp3").unlink(missing_ok=True)
            final.unlink(missing_ok=True)
            print(f"   {line['id']} {line['text']}: trainer clip fails here ({info['fail']}); will record", flush=True)
            continue
        qa[line["id"]] = rec
        n += 1
    print(f"imported {n} trainer clips")


# ------------------------------------------------------------------ re-check
def recheck(manifest, qa, voices):
    for line in manifest:
        cid = line["id"]
        wav = WAV / f"{cid}.wav"
        mp3 = AUDIO / f"{cid}.mp3"
        if not mp3.exists():
            continue
        with tempfile.TemporaryDirectory() as td:
            dec = pathlib.Path(td) / "d.wav"
            subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(mp3), str(dec)], check=True)
            loud = an.loudness(dec)
            rec = qa.setdefault(cid, {"who": line["who"], "kind": kind(line), "text": line["text"]})
            rec.update(lufs=round(loud["lufs"], 2), tp=round(loud["tp"], 2))
            if kind(line) == "line":
                ok, info = check_line(line, wav if wav.exists() else dec, voices.ref(line["who"]),
                                      voices.median(line["who"]), voices.x(line["who"]))
                rec.update(info)
            elif wav.exists() or "source" not in rec:
                want = wanted(line)
                ok, notes = an.word_tones_ok(wav if wav.exists() else dec, [t for _, t in want], SERENA_MID)
                if ok is None and len(want) >= 3 and want[-1][1] == 5:
                    ok, notes = light_last_ok(wav if wav.exists() else dec, want[-2][1])
                fail = [f for f in rec.get("fail", []) if f != "tone"] + ([] if ok is not False else ["tone"])
                rec.update(notes, fail=fail)
            rec["ok"] = not rec.get("fail") and master_ok(rec) and rec.get("key") == key(line)
            set_status(rec)
        print(f"{'ok ' if rec['ok'] else 'BAD'} {cid} {line['who']:<9} {rec['lufs']:6.1f} LUFS {rec['tp']:5.1f} dBTP  {line['text'][:30]}  {rec.get('fail')}", flush=True)


# ------------------------------------------------------------------ listening list
LISTEN = ROOT / "docs" / "AUDIO_LISTEN.md"


def write_listen(manifest, qa, waived=None):
    """docs/AUDIO_LISTEN.md: every pass-with-note clip, with a link that plays the MP3 from
    the local checkout (relative path), for a human ear (D45)."""
    rows = []
    for l in manifest:
        r = qa.get(l["id"], {})
        if r.get("ok") and r.get("status") == "pass-with-note":
            rows.append((l, r))
    out = ["# Clips to check by ear",
           "",
           "Written by `tools/audio.py --listen` (Decision D45). These clips passed the audio QA only",
           "under the proper-name rule: Whisper wrote a listed name as its nearest common word",
           "(陈静 *Chén Jìng* as 陈进 *Chén Jìn*, Carter as 卡特), and a second Whisper pass prompted",
           "with the name wrote the name itself. A machine can't tell a clear *-ing* from *-in*, so",
           "please listen: if a name sounds wrong, note the clip id and re-record it with",
           "`$PY tools/audio.py --ids <id>`.",
           "",
           "Open this file from the checkout (VS Code preview or any Markdown viewer); each link plays",
           "`audio/<id>.mp3` on this machine.",
           "",
           f"**{len(rows)} clip{'s' if len(rows) != 1 else ''}**" + (" — nothing to check." if not rows else ""),
           ""]
    if rows:
        out += ["| Play | Voice | Line | Whisper heard | Prompted pass | Note |", "|---|---|---|---|---|---|"]
        for l, r in rows:
            esc = lambda x: str(x).replace("|", "\\|")
            out.append(f"| [▶ {l['id']}](../audio/{l['id']}.mp3) | {l['who']} | {esc(l['text'])} | {esc(r.get('heard', ''))}"
                       f" | {esc(r.get('heard_prompted', ''))} | {esc('; '.join(r.get('name_note', [])))} |")
    wl = [(l, waived[l["id"]]) for l in manifest if l["id"] in (waived or {})]
    if wl:
        out += ["", "## Waived clips", "",
                "These never passed a machine check (audio/qa_waivers.json gives the reason); the site uses",
                "the best take. Please listen and say whether each is acceptable.", "",
                "| Play | Voice | Text | Why waived |", "|---|---|---|---|"]
        for l, w in wl:
            out.append(f"| [▶ {l['id']}](../audio/{l['id']}.mp3) | {l['who']} | {l['text']} | {w.get('reason', w) if isinstance(w, dict) else w} |")
    LISTEN.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{LISTEN.relative_to(ROOT)}: {len(rows)} pass-with-note clips")


# ------------------------------------------------------------------ main
def arg(args, name, default=None):
    return args[args.index(name) + 1] if name in args else default


def main():
    args = sys.argv[1:]
    mpath = ROOT / arg(args, "--manifest", "audio/manifest.json")
    manifest = load(mpath, [])
    for line in manifest:
        assert {"id", "text", "who"} <= set(line), f"manifest entry without id/text/who: {line}"
        assert kind(line) in ("line", "word", "syllable"), f"unknown kind: {line}"
    qa = load(QA, {})
    fixes = load(PRONOUNCE, {})
    voices = Voices(qa)
    attempts = int(arg(args, "--attempts", 6))

    def stale(l):
        r = qa.get(l["id"])
        return not (AUDIO / f"{l['id']}.mp3").exists() or not r or r.get("key") != key(l)

    waived = load(AUDIO / "qa_waivers.json", {})
    if "--verify" in args:
        bad = [l["id"] for l in manifest if l["id"] not in waived and (stale(l) or not qa[l["id"]].get("ok"))]
        noted = [l["id"] for l in manifest if l["id"] not in bad and qa[l["id"]].get("status") == "pass-with-note"]
        nw = sum(1 for l in manifest if l["id"] in waived)
        print(f"{len(manifest) - len(bad)}/{len(manifest)} clips have a passing QA record or a waiver"
              f" ({len(noted)} pass-with-note, {nw} waived; docs/AUDIO_LISTEN.md)" + (f"; missing or failing: {','.join(bad[:40])}" if bad else ""))
        sys.exit(1 if bad else 0)
    if "--listen" in args:
        write_listen(manifest, qa, waived)
        return
    if "--qa" in args:                   # with --ids: only those clips
        only = set((arg(args, "--ids") or "").split(",")) - {""}
        recheck([l for l in manifest if not only or l["id"] in only], qa, voices)
        save(QA, qa)
        return
    if "--remaster" in args:
        who = arg(args, "--who")
        for line in manifest:
            wav = WAV / f"{line['id']}.wav"
            if wav.exists() and (who is None or line["who"] == who):
                lufs, tp, dur = master(wav, AUDIO / f"{line['id']}.mp3", TEMPO.get("master", {}).get(line["who"], 1.0))
                rec = qa.setdefault(line["id"], {})
                rec.update(lufs=round(lufs, 2), tp=round(tp, 2), dur=round(dur, 2))
                rec["ok"] = not rec.get("fail") and master_ok(rec) and rec.get("key") == key(line)
                print(f"{line['id']} {lufs:6.1f} LUFS {tp:5.1f} dBTP", flush=True)
        save(QA, qa)
        return
    if "--import-trainer" in args:
        import_trainer(manifest, qa)
        save(QA, qa)
        return
    redo_who, ids = arg(args, "--redo"), set((arg(args, "--ids") or "").split(",")) - {""}
    if redo_who or ids:
        todo = [l for l in manifest if l["who"] == redo_who or l["id"] in ids]
    else:
        todo = [l for l in manifest if stale(l)]
    print(f"{len(todo)} clips to record ({mpath.name})", flush=True)
    for i, line in enumerate(todo, 1):
        r = record(line, qa, voices, fixes, attempts)
        flag = "" if r["ok"] else f"  << CHECK {r['fail']} heard '{r['heard']}'"
        print(f"[{i}/{len(todo)}] {line['who']:<9} {r['lufs']:6.1f} LUFS {r['tp']:5.1f} dBTP  try {r['tries']}  {line['text'][:40]}{flag}", flush=True)
        if i % 10 == 0:
            save(QA, qa)
    save(QA, qa)
    used = {l["id"] for l in manifest}
    bad = [k for k, v in qa.items() if k in used and not v.get("ok")]
    print(f"done; {len(bad)} clips need a look" + (f": {','.join(bad)}" if bad else ""))


if __name__ == "__main__":
    main()
