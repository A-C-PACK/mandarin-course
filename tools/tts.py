"""Thin client for the Qwen3-TTS server in the `qwen-tts-studio` container
(http://127.0.0.1:8100; port 8200 on this machine is an LLM server, not TTS).

- design(text, instruct, seed): invent a voice from a description (auditions only);
- custom(text, speaker, instruct, seed): a built-in preset (serena, vivian, uncle_fu…);
- clone(text, who): a line in a locked cast voice, cloned from voices/ref/<WHO>.wav;
- carrier(item, seed): Serena reading a syllable or word at the end of a carrier sentence
  (the Sixty Radicals / Tone Trainer method; the caller cuts the last segment);
- xvector(wav): the model's 2048-d speaker embedding of a clip, used to measure whether
  two clips are the same person (auditions, cast distinctness).

Cloning ignores tone instructions (a model limitation), so a voice's character lives in
its reference clip. The server holds one GPU lock, so calls go one at a time.
"""

import base64
import io
import json
import pathlib
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8100"
REF = ROOT / "voices" / "ref"
LANG = "chinese"
CARRIER_SYL = "这个字读作：{}。"
CARRIER_WORD = "这个词读作：{}。"
INSTRUCT_SYL = "像汉语老师一样，用标准普通话清楚地朗读，冒号后面停顿一下，再清晰地读出那个字。"
INSTRUCT_WORD = "像汉语老师一样，用标准普通话清楚地朗读，冒号后面停顿一下，再清晰、自然地读出那个词。"
_prompts = {}


def call(path, body=None, timeout=900, tries=6):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    for k in range(tries):
        req = urllib.request.Request(BASE + path, data=data, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if isinstance(e, urllib.error.HTTPError) and e.code < 500:
                raise RuntimeError(f"{path}: {e.code} {e.read()[:300]!r}")
            if k == tries - 1:
                raise
            time.sleep(20 * (k + 1))       # the studio may be busy with someone else's job


def hanzi(text):
    return max(1, sum(1 for c in text if "㐀" <= c <= "鿿"))


def bounds(text):
    """Plausible duration window: Putonghua runs at about 3.5-6 syllables a second."""
    syl = hanzi(text)
    pauses = sum(text.count(p) for p in "，。！？；：、…,.!?")
    return max(0.5, syl / 9.0), syl / 2.4 + 0.45 * pauses + 1.5


def _save(resp, out):
    out = pathlib.Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(base64.b64decode(resp["audio_b64"]))
    return {k: resp.get(k) for k in ("duration", "seed_used", "in_bounds", "truncated")}


def design(text, instruct, seed, out, attempts=3):
    lo, hi = bounds(text)
    return _save(call("/generate", {"mode": "design", "text": text, "language": LANG, "instruct": instruct,
                                    "seed": seed, "attempts": attempts, "min_duration": lo, "max_duration": hi}), out)


def custom(text, speaker, seed, out, instruct=None, attempts=3, bounded=True):
    body = {"mode": "custom", "text": text, "language": LANG, "speaker": speaker, "seed": seed, "attempts": attempts}
    if instruct:
        body["instruct"] = instruct
    if bounded:
        body["min_duration"], body["max_duration"] = bounds(text)
    return _save(call("/generate", body), out)


def prompt_for(wav, ref_text):
    key = str(wav)
    if key not in _prompts:
        audio = base64.b64encode(pathlib.Path(wav).read_bytes()).decode("ascii")
        _prompts[key] = call("/voice/build", {"audio_b64": audio, "ref_text": ref_text})["voice_prompt_b64"]
    return _prompts[key]


def clone_from(text, wav, ref_text, out, seed=None, attempts=4):
    lo, hi = bounds(text)
    body = {"mode": "clone", "text": text, "language": LANG, "voice_prompt_b64": prompt_for(wav, ref_text),
            "attempts": attempts, "min_duration": lo, "max_duration": hi}
    if seed is not None:
        body["seed"] = seed
    return _save(call("/generate", body), out)


def locked(who):
    meta = json.loads((REF / f"{who}.json").read_text(encoding="utf-8"))
    return REF / f"{who}.wav", meta["ref_text"]


def clone(text, who, out, seed=None, attempts=4):
    wav, ref_text = locked(who)
    return clone_from(text, wav, ref_text, out, seed=seed, attempts=attempts)


def carrier(item, kind, seed, out, speaker="serena"):
    """Serena reads a syllable ('syllable') or a word ('word') after a carrier phrase."""
    text = (CARRIER_SYL if kind == "syllable" else CARRIER_WORD).format(item)
    return custom(text, speaker, seed, out, instruct=INSTRUCT_SYL if kind == "syllable" else INSTRUCT_WORD,
                  attempts=1, bounded=False)


def xvector(wav):
    """Speaker embedding (numpy, 2048-d) from the Base model's speaker encoder."""
    import numpy as np
    import soundfile as sf
    import torch
    data, sr = sf.read(str(wav), dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    if len(data) < 3.2 * sr:          # the server refuses clips under 3 s; silence adds no voice
        data = np.concatenate([data, np.zeros(int(3.2 * sr) - len(data), dtype="float32")])
    buf = io.BytesIO()
    sf.write(buf, data, sr, format="WAV", subtype="PCM_16")
    audio = base64.b64encode(buf.getvalue()).decode("ascii")
    blob = call("/voice/build", {"audio_b64": audio, "x_vector_only_mode": True})["voice_prompt_b64"]
    p = torch.load(io.BytesIO(base64.b64decode(blob)), weights_only=False, map_location="cpu")
    return np.asarray(p["items"][0]["ref_spk_embedding"].float().numpy())


def cosine(a, b):
    import numpy as np
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))


_MEAN = []


def same_speaker(a, b):
    """Centered cosine of two x-vectors: each is normalised and the mean x-vector of all
    38 audition references (voices/auditions/xmean.npy) is subtracted first. Raw cosines
    sit at 0.95-0.99 for *any* two voices; centered, a voice's own clones score 0.6-0.85
    and different cast voices -0.4-0.45, so it separates same / different person."""
    import numpy as np
    if not _MEAN:
        _MEAN.append(np.load(ROOT / "voices" / "auditions" / "xmean.npy"))
    mu = _MEAN[0]
    return cosine(a / np.linalg.norm(a) - mu, b / np.linalg.norm(b) - mu)
