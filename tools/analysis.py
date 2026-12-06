"""Measurements shared by the audition and audio-QA tools (Mandarin).

Run on the Spanish course's venv (torch + whisper + pyloudnorm, used read-only, Decision
D9); pypinyin and librosa (installed --no-deps, reusing that venv's numpy/scipy/numba)
come from this project's small `.venv-audio` (see `_extra_path`).

- pitch: frame autocorrelation F0 (the CDMX / Spanish-course method, so numbers compare
  across projects), plus a timed track for contours and per-syllable tone checks;
- loudness: integrated LUFS (BS.1770 via pyloudnorm) and true peak (4x oversampled);
- Whisper (large-v3-turbo, language zh, a simplified-Chinese prompt so it writes
  simplified characters): transcripts with word timestamps, language probabilities
  (the accent-drift proxy: zh vs. yue / en / ja);
- reading match: script and transcript are both turned into pinyin with pypinyin, so the
  comparison is about what was *said*. `toneless` = same syllables; `toned` = same
  syllables and tones (Whisper writing 买 for 卖 lowers `toned` only). Polyphones that
  keep their character (还 hái/huán, 得 de/děi, 觉 jué/jiào) can't be told apart this way;
- tone contour fit for single syllables and two-syllable words, ported from Sixty Radicals
  and the Mandarin Tone Trainer (`fits`, `tone_fits`, `light_fits`), measured with the
  same pYIN settings they use (`st_track`);
- a rough per-syllable tone agreement for running speech (Whisper timestamps + F0
  slope/height per character), used only to compare voices with each other.
"""

import difflib
import pathlib
import re
import statistics
import sys


def _extra_path():
    root = pathlib.Path(__file__).resolve().parent.parent
    for sp in sorted((root / ".venv-audio" / "lib").glob("python3*/site-packages")):
        if str(sp) not in sys.path:
            sys.path.append(str(sp))


_extra_path()


def _numba_first():
    """numba (under whisper and librosa) runs `import coverage` when it loads; the course's
    own tools/coverage.py must not be the one it finds, so numba is loaded once with
    tools/ off the path."""
    here = str(pathlib.Path(__file__).resolve().parent)
    saved = sys.path[:]
    sys.path[:] = [p for p in sys.path if p not in ("", here)]
    mod = sys.modules.pop("coverage", None)
    try:
        import numba  # noqa: F401
    finally:
        sys.path[:] = saved
        if mod is not None:
            sys.modules["coverage"] = mod


_numba_first()

import numpy as np                                     # noqa: E402
import pyloudnorm                                      # noqa: E402
import soundfile as sf                                 # noqa: E402
from pypinyin import Style, lazy_pinyin, pinyin        # noqa: E402
from scipy.signal import find_peaks, resample_poly     # noqa: E402

SPLIT = 165.0           # rough split between typical men's and women's speaking pitch
PROMPT = "以下是普通话的句子，使用简体中文。"
_whisper = None
HAN = re.compile(r"[㐀-鿿]")


# ------------------------------------------------------------------ audio + pitch
def read_mono(path):
    data, rate = sf.read(str(path), dtype="float64", always_2d=True)
    return data.mean(axis=1), rate


def _frames(data, rate):
    """[(time, f0 or None)] every 10 ms."""
    data = data / (np.max(np.abs(data)) or 1.0)
    frame, hop = int(0.04 * rate), int(0.01 * rate)
    lo, hi = int(rate / 450), int(rate / 65)
    quiet = 0.3 * np.sqrt(np.mean(data ** 2))
    out = []
    for start in range(0, len(data) - frame, hop):
        t = (start + frame / 2) / rate
        x = data[start:start + frame]
        if np.sqrt(np.mean(x ** 2)) < quiet:
            out.append((t, None))
            continue
        x = x - x.mean()
        ac = np.correlate(x, x, "full")[frame - 1:]
        if ac[0] <= 0:
            out.append((t, None))
            continue
        seg = ac[lo:hi] / ac[0]
        peaks, _ = find_peaks(seg)
        if not len(peaks) or seg[peaks].max() < 0.45:
            out.append((t, None))
            continue
        lag = lo + peaks[np.argmax(seg[peaks] >= 0.9 * seg[peaks].max())]
        out.append((t, rate / lag))
    return out


def pitch_track(path):
    data, rate = read_mono(path)
    if rate > 16000:
        data, rate = resample_poly(data, 16000, rate), 16000
    track = _frames(data, rate)
    return _smooth(track)


def _smooth(track):
    """Drop octave jumps: a frame more than 7 semitones off the median of its neighbours."""
    f = [v for _, v in track]
    out = []
    for i, (t, v) in enumerate(track):
        if v is None:
            out.append((t, None))
            continue
        near = [x for x in f[max(0, i - 5):i + 6] if x]
        med = statistics.median(near)
        out.append((t, v if abs(12 * np.log2(v / med)) <= 7 else None))
    return out


def pitch_profile(path):
    """{f0: median Hz, low: share of frames < 165 Hz, range: 10-90 % spread in semitones}."""
    f = np.array([v for _, v in pitch_track(path) if v])
    if len(f) < 10:
        return None
    st = 12 * np.log2(f / np.median(f))
    return {"f0": float(np.median(f)), "low": float((f < SPLIT).mean()),
            "range": float(np.percentile(st, 90) - np.percentile(st, 10)), "frames": int(len(f))}


def semitones(hz, ref=200.0):
    return 12 * np.log2(hz / ref)


# ------------------------------------------------------------------ loudness
def loudness(path):
    data, rate = sf.read(str(path), dtype="float64", always_2d=True)
    lufs = pyloudnorm.Meter(rate).integrated_loudness(data)
    if lufs < -60:          # shorter than one 400 ms gating block: pad with silence
        pad = np.zeros((rate, data.shape[1]))
        lufs = pyloudnorm.Meter(rate).integrated_loudness(np.concatenate([pad, data, pad]))
    over = resample_poly(data, 4, 1, axis=0)
    peak = np.max(np.abs(over)) or 1e-9
    return {"lufs": float(lufs), "tp": float(20 * np.log10(peak))}


# ------------------------------------------------------------------ Whisper
def whisper_model():
    global _whisper
    if _whisper is None:
        import os
        # numba (under whisper) tries `import coverage`; tools/coverage.py (the course's
        # coverage report) must not be found then, so import with tools/ off the path
        here = str(pathlib.Path(__file__).resolve().parent)
        saved = sys.path[:]
        sys.path[:] = [p for p in sys.path if p not in ("", here)]
        try:
            import whisper
        finally:
            sys.path[:] = saved
        os.environ["PATH"] = os.path.expanduser("~/tools/ffmpeg") + ":" + os.environ["PATH"]
        _whisper = whisper.load_model("large-v3-turbo", device="cuda",
                                      download_root=os.path.expanduser("~/tools/whisper-models"))
    return _whisper


def transcribe(path, words=False):
    return whisper_model().transcribe(str(path), language="zh", word_timestamps=words,
                                      temperature=0.0, initial_prompt=PROMPT,
                                      condition_on_previous_text=False)


def language_probs(path):
    import whisper
    m = whisper_model()
    audio = whisper.pad_or_trim(whisper.load_audio(str(path)))
    mel = whisper.log_mel_spectrogram(audio, n_mels=m.dims.n_mels).to(m.device)
    _, probs = m.detect_language(mel)
    return {k: float(probs.get(k, 0)) for k in ("zh", "yue", "en", "ja")}


# ------------------------------------------------------------------ text + pinyin
DIGITS = "零一二三四五六七八九"


def _num_zh(m):
    s = m.group(0)
    if len(s) > 4 or s.startswith("0"):
        return "".join(DIGITS[int(c)] for c in s)
    n, out = int(s), ""
    units = [(1000, "千"), (100, "百"), (10, "十")]
    zero = False
    for u, ch in units:
        d = n // u
        n %= u
        if d:
            if zero:
                out += "零"
            out += ("" if (u == 10 and d == 1 and not out) else DIGITS[d]) + ch
            zero = False
        elif out:
            zero = True
    if n:
        out += ("零" if zero else "") + DIGITS[n]
    return out or "零"


def norm_zh(s):
    """Only the Han characters of a line, Arabic numerals spoken out (Whisper writes 3)."""
    s = re.sub(r"\d+", _num_zh, s.replace("%", "百分之"))
    # erhua: Whisper writes 一会儿 as 一会 and 这儿 as 这; the course text keeps 儿
    s = re.sub(r"(?<=[\u3400-\u9fff])(?<![女婴幼健])儿(?![子童女])", "", s)
    return "".join(HAN.findall(s))


def syllables(text, tone=True):
    """Pinyin of a line, one item per Han character (pypinyin picks polyphone readings from
    its phrase dictionary). Toned items look like 'hao3'; neutral tone is '5'."""
    t = norm_zh(text)
    if not t:
        return []
    if tone:
        return [p for p in lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True)]
    return lazy_pinyin(t, style=Style.NORMAL, v_to_u=True)


def readings(ch):
    return set(pinyin(ch, style=Style.NORMAL, heteronym=True, v_to_u=True)[0])


def reading_match(script, heard):
    """{toneless, toned, chars}: 0-1 similarity of the pinyin (and character) sequences."""
    a0, b0 = syllables(script, False), syllables(heard, False)
    a1, b1 = syllables(script), syllables(heard)
    ca, cb = norm_zh(script), norm_zh(heard)
    r = lambda x, y: difflib.SequenceMatcher(None, x, y, autojunk=False).ratio() if (x or y) else 1.0
    return {"toneless": round(r(a0, b0), 3), "toned": round(r(a1, b1), 3), "chars": round(r(ca, cb), 3)}


def diffs(script, heard):
    """Where the toned pinyin differs: ['mai4→mai3', ...] (for the QA record)."""
    a, b = syllables(script), syllables(heard)
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op != "equal":
            out.append(" ".join(a[i1:i2]) + "→" + " ".join(b[j1:j2]))
    return out


# ------------------------------------------------------------------ tone contours
def contour5(values):
    v = np.array(values, dtype=float)
    return [round(float(np.median(c)), 1) for c in np.array_split(v, 5)] if len(v) >= 5 else []


def fits(tone, st):
    """Sixty Radicals' rule: does a five-point contour (semitones) look like this tone,
    for a syllable said on its own (citation form)?"""
    if len(st) < 5:
        return False
    lo, at = min(st), st.index(min(st))
    if tone == 1:
        return max(st) - lo <= 3.5
    if tone == 2:
        return st[-1] - min(st[:3]) >= 3.5 and st[-1] >= st[0]
    if tone == 3:
        return 1 <= at <= 3 and st[0] - lo >= 1.5
    if tone == 4:
        return st[0] - st[-1] >= 4 or max(st[:2]) - st[-1] >= 4
    return max(st) - lo <= 5


def tone_fits(tone, c, mid, first, frames, other_frames):
    """Mandarin Tone Trainer's rule for one half of a two-syllable word; heights are
    measured from the middle of the speaker's own voice (semitones re 200 Hz)."""
    if len(c) < 5:
        return False
    med = statistics.median(c)
    if tone == 1:
        return max(c) - min(c) <= 4.5 and med >= mid + 1.0
    if tone == 2:
        return c[-1] - min(c[:3]) >= 2.0
    if tone == 3:
        if first:
            return med <= mid - 1.5 and c[-1] - c[0] <= 2.0
        return med <= mid - 1.5 or (min(c) <= mid - 2.5 and fits(3, c))
    if tone == 4:
        return max(c[:2]) - c[-1] >= (2.0 if first else 3.0) and max(c[:2]) >= mid + 1.0
    return frames <= other_frames * 1.2


def light_fits(before, c, first, mid):
    med = statistics.median(c)
    if before == 3:
        return med >= min(first) + 2.0
    if c[-1] - c[0] > 1.5 and max(c) > mid - 1.5:
        return False
    return med <= statistics.median(first) - 1.5 if before == 1 else c[-1] <= mid + 2.0 if before == 2 else med <= min(first[-2:]) + 2.0


def spoken_tones(tones):
    """Tones as said in a two-syllable word: 3+3 is said 2+3; 一/不 sandhi is in the
    pinyin the caller passes (the course writes 一/不 with their spoken tones, D5)."""
    return [2, 3] if tones == [3, 3] else tones


def split_halves(f0, rms):
    """Cut a word's pitch track between its syllables (Mandarin Tone Trainer's `split`)."""
    voiced = [i for i, v in enumerate(f0) if v is not None]
    if len(voiced) < 12:
        return None
    a, b = voiced[0], voiced[-1]
    lo, hi = a + (b - a) // 4, a + (b - a) * 3 // 4
    best, i = None, lo
    while i <= hi:
        if f0[i] is None:
            j = i
            while j <= b and f0[j] is None:
                j += 1
            if best is None or j - i > best[1] - best[0]:
                best = (i, j)
            i = j
        else:
            i += 1
    if best and best[1] - best[0] >= 2:
        cut = (best[0] + best[1]) // 2
    else:
        smooth = np.convolve(rms, np.ones(3) / 3, mode="same")
        cut = min(range(lo, hi + 1), key=lambda k: smooth[k])
    return [f0[k] for k in range(a, cut) if f0[k] is not None], [f0[k] for k in range(cut, b + 1) if f0[k] is not None]


def st_track(path):
    """(semitone track re 200 Hz, None where unvoiced; rms per frame), 10 ms frames, by
    librosa's pYIN with the Tone Trainer's exact settings, so its tone rules and Serena's
    measured middle (+1.8 st) apply unchanged. (librosa lives in .venv-audio.)"""
    import librosa
    y, sr = librosa.load(str(path), sr=16000)
    f0, _, _ = librosa.pyin(y, fmin=80, fmax=500, sr=sr, frame_length=1024, hop_length=160)
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=160)[0]
    return ([None if np.isnan(v) else round(float(12 * np.log2(v / 200)), 1) for v in f0],
            [round(float(v), 4) for v in rms])


def word_tones_ok(path, tones, mid):
    """Single syllable: Sixty Radicals' `fits`. Two syllables: the trainer's half-by-half
    judgment. Longer: not checked here (returns None)."""
    f0, rms = st_track(path)
    if len(tones) == 1:
        c = contour5([v for v in f0 if v is not None])
        return fits(tones[0], c), {"contour": c}
    if len(tones) == 2:
        t = spoken_tones(tones)
        halves = split_halves(f0, rms)
        if not halves:
            return False, {"why": "no pitch"}
        c = [contour5(h) for h in halves]
        if not all(c):
            return False, {"why": "short half", "contours": c}
        ok = [tone_fits(t[k], c[k], mid, k == 0, len(halves[k]), len(halves[1 - k])) for k in (0, 1)]
        if t[1] == 5:
            ok[1] = ok[1] and light_fits(t[0], c[1], c[0], mid)
        return all(ok), {"contours": c, "fits": ok}
    return None, {}


# ------------------------------------------------------------------ running speech
def sandhi_tones(text):
    """Expected surface tones per Han character, with 3+3 → 2+3 inside a word and 一/不
    sandhi (pypinyin's tone_sandhi)."""
    t = norm_zh(text)
    return [int(p[-1]) if p[-1].isdigit() else 5
            for p in lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True, tone_sandhi=True)]


def tone_agreement(path, result):
    """Rough share of syllables whose F0 shape fits the expected tone in running speech.
    Each Whisper word's time span is shared evenly between its characters; tone 1 =
    level and not low, 2 = clear rise, 3 = low, 4 = clear fall; neutral tones are skipped.
    Coarticulation makes this noisy, so it ranks voices against each other, never gates."""
    words = [w for seg in result.get("segments", []) for w in seg.get("words", [])]
    track = pitch_track(path)
    voiced = [v for _, v in track if v]
    if not words or len(voiced) < 20:
        return None
    mid = float(np.median(semitones(np.array(voiced))))
    chars = []
    for w in words:
        cs = HAN.findall(w["word"])
        if not cs:
            continue
        step = (w["end"] - w["start"]) / len(cs)
        for k, c in enumerate(cs):
            chars.append((c, w["start"] + k * step, w["start"] + (k + 1) * step))
    heard = "".join(c for c, _, _ in chars)
    tones = sandhi_tones(heard)
    good = n = 0
    for (c, a, b), tone in zip(chars, tones):
        if tone == 5:
            continue
        v = [semitones(f) for t, f in track if f and a <= t <= b]
        if len(v) < 5:
            continue
        k = max(1, len(v) // 4)
        start, end, med = np.mean(v[:k]), np.mean(v[-k:]), np.median(v)
        ok = {1: abs(end - start) < 2.5 and med > mid - 1.0,
              2: end - start > 1.0,
              3: med < mid + 0.0 or min(v) < mid - 2.0,
              4: start - end > 1.5}[tone]
        good += ok
        n += 1
    return round(good / n, 3) if n >= 5 else None
