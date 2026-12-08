"""Illustrations with Ideogram 4 on this machine (~/ideogram4), in the course's one style.

Run with the Spanish course's venv (Decision D9; it has Pillow):
    PY=../curso-espanol/.venv/bin/python
    $PY tools/images.py render ID [ID ...]      # caption -> art/captions/ID.json -> art/raw/ID.png
    $PY tools/images.py render --missing        # every scene with no raw render and no acceptance
    $PY tools/images.py check [ID ...]          # verify captions; size/margin checks on raw renders
    $PY tools/images.py crops ID [ID ...]       # full-size quarter crops for inspection (art/crops/)
    $PY tools/images.py accept ID "reason"      # record in art/review.json, then publish WebP
    $PY tools/images.py reject ID "reason" [--seed N]  # raw -> art/raw/ID_rejN.png, new seed, re-queue
    $PY tools/images.py retouch ID x0,y0,x1,y1 ...  # paint boxes plain (keeps ID_orig.png)
    $PY tools/images.py freckle ID x,y,r ...         # paint a cast detail (freckles) on a face (keeps ID_orig.png)
    $PY tools/images.py web ID [ID ...]         # raw PNG -> src/img/ID-{1200,640,400}.webp
    $PY tools/images.py status                  # accepted / waiting / to render / rejected

Scenes live in art/scenes.json:
    {"id": {"desc": one sentence, "background": one sentence,
            "elements": [[bbox, desc, [colors]], ...], "seed": n,
            "alt": alt text for the page, "nopeople": optional bool}}
bbox is Ideogram's [y_min, x_min, y_max, x_max] on a 0-1000 grid. {LEAH} etc. in an element
are replaced by the fixed cast descriptions below (art/cast.md is the human-readable sheet).

The fake-character procedure (DESIGN.md §7, RUBRIC criterion 6 gate): captions never contain
Chinese, names or any words meant to be painted; every scene says its signs, screens, cups,
packaging and paper are plain; and every render is inspected at full size (`crops`) before
`accept`. Any glyph-like mark, wrong hand, extra person or odd object -> `reject` (new seed
or new wording), or a documented retouch. Each verdict and its reason is kept in
art/review.json, which the build does not read; the status dashboard does.
"""

import importlib.util
import json
import os
import pathlib
import random
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
IDEO = pathlib.Path.home() / "ideogram4"
SCENES = pathlib.Path(os.environ.get("SCENES", ROOT / "art" / "scenes.json"))  # style tests: SCENES=art/style_tests.json
REVIEW = ROOT / "art" / "review.json"
CAPTIONS = ROOT / "art" / "captions"
RAW = ROOT / "art" / "raw"
CROPS = ROOT / "art" / "crops"
WEB = ROOT / "src" / "img"
FFMPEG = pathlib.Path.home() / "tools" / "ffmpeg" / "ffmpeg"
W, H = 1344, 768  # DESIGN §7

# DESIGN §7 prompt stem, split into Ideogram's style fields. The palette is the course's
# (paper, cream, cinnabar, indigo, bamboo, tea gold) plus skin, hair and shadow tones.
STYLE = {
    "aesthetics": "Flat editorial illustration for a Chinese language textbook set in contemporary Chengdu, calm and friendly mood, only the people described and nobody else, simple geometric shapes, gouache and paper texture, uncluttered composition, a full-bleed scene that fills the whole frame edge to edge with no white margins, no text, no lettering, no Chinese characters, no numbers, no signs with writing, no logos, no captions, no user interface; every sign, screen, label, cup and package is plain and blank.",
    "lighting": "Gentle daylight with soft shadows.",
    "medium": "Gouache painting on textured paper.",
    "art_style": "Flat editorial illustration made of simple geometric color shapes with no outlines, softly textured gouache fills on paper, simplified friendly faces, people seen at medium distance with their upper body in view, hands relaxed and not the focus, and a warm limited palette of cinnabar red, brocade indigo, bamboo green, tea gold and rice-paper cream.",
    "color_palette": ["#FAF7F2", "#F2EDE4", "#B3261E", "#8C1C16", "#24477A", "#3D6AA8",
                      "#2B6E4B", "#6FA27F", "#D9A441", "#F1D9A6", "#E8C3A0", "#B9825C",
                      "#6B4F2A", "#47423B", "#1C1A17", "#FFFFFF"],
}

# Recurring people, described the same way every time so they stay recognisable. No names:
# a name in a caption tends to be painted onto the picture as lettering (Spanish course).
PEOPLE = {
    "LEAH": "a white European-American woman of about twenty-seven with shoulder-length wavy light-brown hair, light skin and a few freckles across her nose, wearing an indigo-blue denim jacket over a cream T-shirt, dark trousers and a small canvas shoulder bag",
    "CHEN": "a Chinese woman of about thirty with straight black hair in a neat high ponytail, wearing a cinnabar-red cardigan over a white T-shirt and light-grey trousers",
    "ZHOU": "a tall Chinese man in his mid forties with short black hair greying at the temples and a calm square face, wearing a dark-brown zip jacket over a pale-blue collared shirt",
    "ZHANG": "a small, lively Chinese grandmother of about sixty-seven with short curly grey permed hair, wearing a plum-purple knitted cardigan over a patterned blouse and dark trousers",
    "LIU": "a slim Chinese young man of about twenty with short black hair and a fringe, wearing a bamboo-green hoodie, jeans and white sneakers",
    "MA": "a round-faced Chinese Hui man in his late fifties with a short grey beard, wearing a small round white brimless cap, a white apron over a rust-orange shirt",
    "HUANG": "a Chinese woman doctor in her early fifties with shoulder-length black hair streaked with grey and thin dark-rimmed glasses, wearing a white coat over a dark-teal sweater",
    "MIMI": "a plump grey tabby cat with a white chest and four white paws",  # Zhang's cat Mimi (Unit 2 on)
    "DRIVER": "a Chinese taxi driver in his fifties with short black hair, wearing a light-blue short-sleeved shirt",
}
# Face and hair only, for scenes where the season changes the clothes ({LEAH_LOOK}, ...).
for _k, _v in list(PEOPLE.items()):
    PEOPLE[_k + "_LOOK"] = _v.split(", wearing")[0]


def load(p, default):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def save(p, data):
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    os.replace(tmp, p)


def caption(scene):
    elements = []
    for bbox, desc, colors in scene["elements"]:
        for key, text in PEOPLE.items():
            desc = desc.replace("{" + key + "}", text)
        elements.append({"type": "obj", "bbox": bbox, "desc": desc, "color_palette": colors})
    style = dict(STYLE)
    if scene.get("nopeople"):
        style["aesthetics"] = style["aesthetics"].replace(
            "only the people described and nobody else",
            "a place with no people, figures or faces except any described")
        style["art_style"] = style["art_style"].replace(
            "simplified friendly faces, people seen at medium distance with their upper body in view, hands relaxed and not the focus, ", "")  # matches both stems
    for k, v in scene.get("style", {}).items():  # per-scene overrides (style tests)
        style[k] = v
    return {"high_level_description": scene["desc"], "style_description": style,
            "compositional_deconstruction": {"background": scene["background"],
                                             "elements": elements}}


def verifier():
    spec = importlib.util.spec_from_file_location(
        "caption_verifier", IDEO / "repo" / "src" / "ideogram4" / "caption_verifier.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.CaptionVerifier()


def write_caption(sid, scene):
    CAPTIONS.mkdir(parents=True, exist_ok=True)
    cap = CAPTIONS / f"{sid}.json"
    text = json.dumps(caption(scene), ensure_ascii=False, indent=1)
    if any(ord(c) > 127 for c in text):
        raise SystemExit(f"{sid}: caption has non-ASCII text (Chinese in a prompt invites lettering)")
    cap.write_text(text, encoding="utf-8")
    warns = verifier().verify_file(str(cap))
    if warns:
        raise SystemExit(f"{sid}: caption warnings: {warns}")
    return cap


def accepted():
    return {k for k, v in load(REVIEW, {}).items() if v.get("status") == "accepted"}


def render(ids):
    scenes = load(SCENES, {})
    if ids == ["--missing"]:
        done = accepted()
        ids = [s for s in scenes if s not in done and not (RAW / f"{s}.png").exists()]
    RAW.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, HF_HUB_CACHE=str(IDEO / "hf-cache"), HF_HUB_OFFLINE="1")  # weights are cached; the gated repo refuses lookups
    for sid in ids:
        cap = write_caption(sid, scenes[sid])
        out = RAW / f"{sid}.png"
        # tools/ideogram_lean.py = run_inference.py --no-magic-prompt --quantization nf4 with a
        # lower load-time memory peak (vLLM and TTS share the Spark's memory)
        cmd = ["/usr/bin/time", "-f", "peak RSS %M KB", str(IDEO / ".venv" / "bin" / "python"),
               str(ROOT / "tools" / "ideogram_lean.py"),
               "--prompt", cap.read_text(encoding="utf-8"), "--sampler-preset", "V4_DEFAULT_20",
               "--height", str(H), "--width", str(W),
               "--seed", str(scenes[sid].get("seed", 7)), "--output", str(out)]
        for attempt in range(12):
            t = time.time()
            res = subprocess.run(cmd, cwd=IDEO / "repo", env=env, capture_output=True, text=True)
            ok = out.exists() and res.returncode == 0
            # the GPU's memory is shared with TTS and vLLM: on out-of-memory, wait and retry
            # (never kill another process to make room)
            oom = res.returncode in (-9, 137) or "OUT_OF_MEMORY" in res.stderr or "out of memory" in res.stderr.lower()
            if ok or not oom:
                break
            print(time.strftime("%H:%M:%S"), sid, f"out of memory, retry {attempt + 1} in 3 min", flush=True)
            time.sleep(180)
        peak = next((l for l in res.stderr.splitlines()[::-1] if l.startswith("peak RSS")), "")
        print(time.strftime("%H:%M:%S"), sid, f"ok {time.time() - t:.0f}s {peak}" if ok
              else "FAILED\n" + res.stderr[-1500:], flush=True)


def check(ids):
    """Captions verify; raw renders have the right size and no white or empty margins."""
    from PIL import Image, ImageStat
    scenes = load(SCENES, {})
    ids = ids or list(scenes)
    bad = 0
    for sid in ids:
        problems = []
        try:
            write_caption(sid, scenes[sid])
        except SystemExit as err:
            problems.append(str(err))
        if not scenes[sid].get("alt"):
            problems.append("no alt text")
        p = RAW / f"{sid}.png"
        if p.exists():
            im = Image.open(p).convert("L")
            if im.size != (W, H):
                problems.append(f"size {im.size}")
            w, h = im.size
            for name, box in (("top", (0, 0, w, 8)), ("bottom", (0, h - 8, w, h)),
                              ("left", (0, 0, 8, h)), ("right", (w - 8, 0, w, h))):
                st = ImageStat.Stat(im.crop(box))
                if st.mean[0] > 246 and st.stddev[0] < 4:
                    problems.append(f"white {name} margin")
        bad += bool(problems)
        print(sid, "ok" if not problems else "; ".join(problems))
    return bad


def crops(ids):
    """Quarter crops at full resolution (plus a centre crop), for reading glyphs and hands."""
    from PIL import Image
    CROPS.mkdir(parents=True, exist_ok=True)
    for sid in ids:
        src = RAW / f"{sid}.png"
        if not src.exists():
            src = RAW / sid if (RAW / sid).exists() else src
        im = Image.open(src).convert("RGB")
        w, h = im.size
        boxes = {"tl": (0, 0, w // 2, h // 2), "tr": (w // 2, 0, w, h // 2),
                 "bl": (0, h // 2, w // 2, h), "br": (w // 2, h // 2, w, h),
                 "c": (w // 4, h // 4, 3 * w // 4, 3 * h // 4)}
        for name, box in boxes.items():
            im.crop(box).resize(((box[2] - box[0]) * 3 // 2, (box[3] - box[1]) * 3 // 2),
                                Image.LANCZOS).save(CROPS / f"{pathlib.Path(sid).stem}_{name}.png")
        print(sid, "->", CROPS)


def web(ids):
    WEB.mkdir(parents=True, exist_ok=True)
    for sid in ids:
        src = RAW / f"{sid}.png"
        # 400: a phone at 1x picks it (srcset), half the bytes of the 640 (A3-C10 load time)
        for width, q in ((1200, 74), (640, 72), (400, 56)):
            dst = WEB / f"{sid}-{width}.webp"
            subprocess.run([str(FFMPEG), "-loglevel", "error", "-y", "-i", str(src),
                            "-vf", f"scale={width}:-2:flags=lanczos", "-c:v", "libwebp",
                            "-quality", str(q), str(dst)], check=True)
        print(sid, "->", ", ".join(f"{(WEB / f'{sid}-{x}.webp').stat().st_size // 1024} KB"
                                   for x in (1200, 640, 400)))


def retouch(sid, boxes):
    """Paint glyph-like marks out: each box (x0,y0,x1,y1[,pct[,keepgreen]] in render pixels) is filled with the
    median of its lighter half (the panel's own paper color) plus faint grain, so a sign or
    board becomes plain. The untouched render is kept as art/raw/ID_orig.png; the boxes go
    into the next verdict's record."""
    import numpy as np
    from PIL import Image, ImageFilter
    src = RAW / f"{sid}.png"
    orig = RAW / f"{sid}_orig.png"
    if not orig.exists():
        os.replace(src, orig)
    a = np.asarray(Image.open(orig).convert("RGB")).copy()
    rng = np.random.default_rng(0)
    for x0, y0, x1, y1, *opt in boxes:
        # opt[0] pct (default 50): the fill is the median of the pixels above this brightness
        # percentile, i.e. the panel's paper without its marks; lower it on toned paper.
        # opt[1] = 1: keep foliage/railing green (g > r+20) inside the box, so
        # marks behind a plant or a fence can go without touching what is in front.
        pct, keep = (list(opt) + [50, 0][len(opt):])[:2]
        reg = a[y0:y1, x0:x1].reshape(-1, 3).astype(float)
        light = reg[reg.sum(1) >= np.percentile(reg.sum(1), pct)]
        fill = np.median(light, axis=0)
        noise = rng.normal(0, min(light.std(0).mean(), 4), (y1 - y0, x1 - x0, 1))
        patch = np.clip(fill + noise, 0, 255).astype(np.uint8)
        mask = np.ones((y1 - y0, x1 - x0), bool)
        if keep:
            r, g, b = (a[y0:y1, x0:x1, i].astype(int) for i in range(3))
            green = Image.fromarray((g > r + 20).astype(np.uint8) * 255)
            green = green.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
            mask = ~(np.asarray(green) > 0)
        a[y0:y1, x0:x1][mask] = patch[mask]
    im = Image.fromarray(a)
    for x0, y0, x1, y1, *opt in boxes:  # soften the patch edge by 1 px
        if (list(opt) + [50, 0][len(opt):])[1]:
            continue  # masked patches keep their green edges sharp
        m = 2
        box = (max(x0 - m, 0), max(y0 - m, 0), x1 + m, y1 + m)
        im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(0.8)), box[:2])
    im.save(src)
    print(sid, "retouched", boxes, "->", src.name, "(original", orig.name + ")")


def freckle(sid, dots):
    """Paint a few freckles (x,y,r in render pixels) onto a face, for a render that's right except for a
    cast detail the sheet fixes (art/cast.md: Leah has a few freckles across her nose). Soft round dots in
    the freckle color of the accepted renders (sampled from l1-2); the untouched render is kept as
    art/raw/ID_orig.png, and the dots go into the next verdict's record."""
    import numpy as np
    from PIL import Image
    src = RAW / f"{sid}.png"
    orig = RAW / f"{sid}_orig.png"
    if not orig.exists():
        os.replace(src, orig)
    a = np.asarray(Image.open(orig).convert("RGB")).astype(float)
    col = np.array([190, 112, 80], float)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    for x, y, r in dots:
        m = np.clip(1.15 - np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / r, 0, 1)[..., None] * 0.85
        a = a * (1 - m) + col * m
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(src)
    print(sid, "freckles", len(dots), "->", src.name, "(original", orig.name + ")")


def verdict(sid, status, reason, **extra):
    review = load(REVIEW, {})
    entry = review.setdefault(sid, {"status": None, "history": []})
    scenes = load(SCENES, {})
    entry["history"].append({"date": time.strftime("%Y-%m-%d %H:%M"), "verdict": status,
                             "seed": scenes.get(sid, {}).get("seed"), "reason": reason, **extra})
    entry["status"] = status
    save(REVIEW, review)


def accept(sid, reason):
    if check([sid]):
        raise SystemExit(f"{sid}: fails checks; fix or reject")
    verdict(sid, "accepted", reason)
    web([sid])


def reject(sid, reason, seed=None):
    src = RAW / f"{sid}.png"
    n = 1
    while (RAW / f"{sid}_rej{n}.png").exists():
        n += 1
    dst = RAW / f"{sid}_rej{n}.png"
    os.replace(src, dst)
    scenes = load(SCENES, {})
    old = scenes[sid].get("seed")
    scenes[sid]["seed"] = int(seed) if seed else random.Random(f"{sid}{n}").randrange(1, 9999)
    save(SCENES, scenes)
    verdict(sid, "rejected", reason, file=dst.name, seed=old)
    for p in (WEB / f"{sid}-1200.webp", WEB / f"{sid}-640.webp", WEB / f"{sid}-400.webp"):
        p.unlink(missing_ok=True)
    print(sid, "->", dst.name, "new seed", scenes[sid]["seed"])


def status(_):
    scenes, review = load(SCENES, {}), load(REVIEW, {})
    acc = [k for k in scenes if review.get(k, {}).get("status") == "accepted"]
    waiting = [k for k in scenes if k not in acc and (RAW / f"{k}.png").exists()]
    todo = [k for k in scenes if k not in acc and k not in waiting]
    rej = sum(1 for v in review.values() for h in v["history"] if h["verdict"] == "rejected")
    print(f"accepted {len(acc)}/{len(scenes)} · waiting for review {len(waiting)} "
          f"{waiting} · to render {len(todo)} {todo} · rejections so far {rej}")


if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "accept":
        accept(args[0], " ".join(args[1:]) or "inspected at full size")
    elif cmd == "reject":
        seed = None
        if "--seed" in args:
            i = args.index("--seed")
            seed, args = args[i + 1], args[:i] + args[i + 2:]
        reject(args[0], " ".join(args[1:]), seed)
    elif cmd == "freckle":  # freckle ID x,y,r [...]
        freckle(args[0], [tuple(float(v) for v in b.split(",")) for b in args[1:]])
    elif cmd == "retouch":  # retouch ID x0,y0,x1,y1 [...]
        retouch(args[0], [tuple(int(v) for v in b.split(",")) for b in args[1:]])
    else:
        r = {"render": render, "web": web, "check": check, "crops": crops, "status": status}[cmd](args)
        sys.exit(1 if cmd == "check" and r else 0)
