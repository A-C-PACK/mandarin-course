"""The voice-audition listening page for Austin: one self-contained HTML file, clips inlined.

    PY=~/projects/curso-espanol/.venv/bin/python
    $PY tools/listen_page.py            → voices/auditions/index.html

Grouped by role: the character, every candidate's reference line and four test lines
(cloned from that reference, the way course lines are made), its measurements, the
chosen candidate marked with the reason (voices/choices.json). A last section plays the
pipeline's sample lines (audio/manifest.sample.json) with their QA numbers. Each role
has "Keep / Prefer another" buttons and a note box; "Copy my choices" makes a short text
to paste back into the chat.
"""
import sys as _sys
import pathlib as _pl
# tools/ holds other agents' modules (coverage.py, pinyin.py) whose names shadow packages
# torch/whisper import; keep this folder last on the path
_here = str(_pl.Path(__file__).resolve().parent)
_sys.path[:] = [p for p in _sys.path if p not in ("", _here)] + [_here]

import base64
import html
import json
import pathlib
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUD = ROOT / "voices" / "auditions"
FFMPEG = str(pathlib.Path.home() / "tools" / "ffmpeg" / "ffmpeg")
TESTS = [("ref", "in-character line"), ("t1", "greeting"), ("t2", "question"), ("t3", "long sentence"), ("t4", "tricky tones")]
TEST_TEXT = {
    "t1": "你好！好久不见，最近怎么样？",
    "t2": "请问，去地铁站怎么走？离这儿远不远？",
    "t3": "我昨天下班以后去了一家新开的面馆，味道还不错，就是人太多了，等了快半个小时呢。",
    "t4": "我觉得他还没睡觉。这不是一个人的问题，我们还得再等一会儿。",
}
NAMES = {"LEAH": "Leah Carter 李雅", "CHEN": "陈静 Chén Jìng", "ZHANG": "张阿姨 Zhāng āyí",
         "LIU": "刘浩 Liú Hào", "ZHOU": "周明 Zhōu Míng", "MA": "马师傅 Mǎ shīfu",
         "HUANG": "黄医生 Dr. Huáng", "NARRATOR": "Narrator 旁白", "VARIOUS_F": "Minor roles (female)",
         "VARIOUS_M": "Minor roles (male)",
         # recast after AUDIT 01 (A1-C8): new, not yet heard by Austin
         "OLDER_F": "Minor roles, older woman (胡老师, 赵阿姨)", "OLDER_M": "Minor roles, older man (孙老师)",
         "YOUNG_F": "Minor roles, young woman (王芳, 金敏)", "GAO": "高峰 Gāo Fēng", "DAWEI": "大卫 Dàwèi (foreign speaker)",
         "WULIN": "吴琳 Wú Lín (Audit 03 recast)"}
NEW = {"OLDER_F", "OLDER_M", "YOUNG_F", "GAO", "DAWEI", "WULIN"}


def mp3_b64(path, rate="40k"):
    with tempfile.TemporaryDirectory() as td:
        out = pathlib.Path(td) / "a.mp3"
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(path), "-ac", "1", "-ar", "24000",
                        "-b:a", rate, str(out)], check=True)
        return base64.b64encode(out.read_bytes()).decode()


def esc(s):
    return html.escape(str(s))


def main():
    cast = json.loads((ROOT / "voices" / "cast.json").read_text(encoding="utf-8"))
    rep = json.loads((AUD / "report.json").read_text(encoding="utf-8"))
    choices = json.loads((ROOT / "voices" / "choices.json").read_text(encoding="utf-8"))
    sections = []
    for who, name in NAMES.items():
        c, ch = cast[who], choices[who]
        cards = []
        order = [ch["pick"]] + [k for k in c["candidates"] if k != ch["pick"]]
        for cand in order:
            spec = c["candidates"][cand]
            s = rep[who][cand]["summary"]
            src = (f"preset <b>{esc(spec['preset'])}</b>" + (f" + “{esc(spec['instruct'])}”" if spec.get("instruct") else "")) \
                if "preset" in spec else f"designed, seed {spec['seed']}: “{esc(spec['design'])}”"
            clips = []
            for t, label in TESTS:
                f = AUD / who / f"{cand}_{t}.wav"
                text = c["line"] if t == "ref" else TEST_TEXT[t]
                clips.append(f'<li><button class="play" data-a="data:audio/mpeg;base64,{mp3_b64(f)}" aria-label="Play {label}">▶</button>'
                             f'<span class="lbl">{label}</span><span class="zh" lang="zh-CN">{esc(text)}</span></li>')
            picked = cand == ch["pick"]
            nums = (f"median pitch <b>{s['f0']} Hz</b> (role band {c['f0'][0]}–{c['f0'][1]}) · pitch spread over 4 lines {s['f0_spread_lines']} st, "
                    f"over 3 seeds {s['f0_spread_seeds']} st · rate {s['rate']} syll/s · transcript (toned pinyin) {s['toned']:.3f} · "
                    f"Whisper zh prob. (ref) {s['zh_ref']:.3f} · confidence {s['logprob']:+.2f} · same-speaker min {s['sim_min']:.3f}")
            cards.append(f'<div class="cand{" pick" if picked else ""}"><h3>{esc(cand)}{" <span class=badge>chosen</span>" if picked else ""}</h3>'
                         f'<p class="src">{src}</p><p class="nums">{nums}</p>'
                         f'<p class="why">{esc(ch["notes"].get(cand, ""))}</p><ul>{"".join(clips)}</ul></div>')
        new = ' <span class="badge">new</span>' if who in NEW else ""
        sections.append(f'<section id="{who}" data-who="{who}"><h2>{esc(name)}{new}</h2><p class="char">{esc(c["character"])}</p>'
                        f'<p class="reason"><b>Chosen: {esc(ch["pick"])}.</b> {esc(ch["why"])}</p>{"".join(cards)}'
                        f'<div class="vote"><button data-v="keep">Keep {esc(ch["pick"])}</button><button data-v="other">Prefer another</button>'
                        f'<input placeholder="Which one, or a note" aria-label="Note for {esc(name)}"></div></section>')
    # pipeline samples
    sample = ROOT / "audio" / "manifest.sample.json"
    qa = json.loads((ROOT / "audio" / "qa.json").read_text(encoding="utf-8")) if (ROOT / "audio" / "qa.json").exists() else {}
    if sample.exists():
        rows = []
        for l in json.loads(sample.read_text(encoding="utf-8")):
            r = qa.get(l["id"], {})
            mp3 = ROOT / "audio" / f"{l['id']}.mp3"
            if not mp3.exists():
                continue
            a = base64.b64encode(mp3.read_bytes()).decode()
            rows.append(f'<li><button class="play" data-a="data:audio/mpeg;base64,{a}" aria-label="Play">▶</button>'
                        f'<span class="lbl">{esc(l["who"])} · {esc(l.get("kind", "line"))}</span><span class="zh" lang="zh-CN">{esc(l["text"])}</span>'
                        f'<span class="qa">{"pass" if r.get("ok") else "FAIL"} · heard “<span lang="zh-CN">{esc(r.get("heard", ""))}</span>” · {r.get("lufs")} LUFS · {r.get("tp")} dBTP · try {r.get("tries")}</span></li>')
        sections.append(f'<section id="samples"><h2>Pipeline samples</h2><p class="char">Ten lines made by <code>tools/audio.py</code> with the chosen voices '
                        f'(mastered MP3s, exactly what learners would hear).</p><div class="cand"><ul>{"".join(rows)}</ul></div></section>')
    short = {"VARIOUS_F": "Minor F", "VARIOUS_M": "Minor M", "NARRATOR": "Narrator", "OLDER_F": "Older F",
             "OLDER_M": "Older M", "YOUNG_F": "Young F", "GAO": "Gāo Fēng", "DAWEI": "Dàwèi", "WULIN": "Wú Lín"}
    nav = "".join(f'<a href="#{w}">{esc(short.get(w, n.split(" ")[0]))}</a>' for w, n in NAMES.items())
    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chinese Course Voices</title><style>
:root{{--bg:#faf7f2;--card:#fff;--ink:#1d1b19;--muted:#6b645c;--accent:#b3261e;--pick:#e9f4ea;--line:#e4ddd3}}
@media (prefers-color-scheme:dark){{:root:not([data-theme=light]){{--bg:#171513;--card:#221f1c;--ink:#f1ece4;--muted:#a89f94;--accent:#ef6b5f;--pick:#1f3323;--line:#3a352f}}}}
:root[data-theme=dark]{{--bg:#171513;--card:#221f1c;--ink:#f1ece4;--muted:#a89f94;--accent:#ef6b5f;--pick:#1f3323;--line:#3a352f}}
*{{box-sizing:border-box}} body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;padding:0 16px 96px}}
main{{max-width:860px;margin:0 auto}} h1{{font-size:1.5rem;margin:24px 0 4px}} h2{{font-size:1.25rem;margin:36px 0 4px;border-bottom:2px solid var(--accent);padding-bottom:4px}}
h3{{margin:0 0 4px;font-size:1rem}} .intro,.char,.src,.nums,.why{{color:var(--muted);font-size:.9rem;margin:4px 0}}
.reason{{background:var(--card);border-left:4px solid var(--accent);padding:8px 12px;border-radius:6px}}
nav{{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}} nav a{{color:var(--accent);font-size:.9rem;text-decoration:none;border:1px solid var(--line);border-radius:14px;padding:2px 10px}}
.cand{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:10px 0}} .cand.pick{{background:var(--pick)}}
.badge{{background:var(--accent);color:#fff;border-radius:8px;padding:1px 8px;font-size:.75rem;margin-left:6px}}
ul{{list-style:none;padding:0;margin:8px 0 0}} li{{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)}}
.play{{width:40px;height:40px;border-radius:50%;border:0;background:var(--accent);color:#fff;font-size:16px;flex:none;cursor:pointer}}
.lbl{{font-size:.8rem;color:var(--muted);width:110px}} .zh{{flex:1;min-width:200px;font-size:1.05rem}} .qa{{width:100%;font-size:.8rem;color:var(--muted)}}
.vote{{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}} .vote button{{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:8px 12px;cursor:pointer}}
.vote button.on{{background:var(--accent);color:#fff}} .vote input{{flex:1;min-width:160px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}}
#bar{{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--line);padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:center}}
#bar button{{background:var(--accent);color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:600;cursor:pointer}}
</style></head><body><main>
<h1>Voices for 开口说 Kāikǒu shuō</h1>
<p class="intro">{len(NAMES)} roles, three to five candidates each. The five marked <b>new</b> were added on 2026-12-07 after the first audit found minor characters voiced outside their voice's age range; they haven't been heard by anyone yet. Every candidate reads its in-character line, then the same four test lines, cloned from that line exactly as the course's lines will be. The chosen one is first and green. I chose by machine checks only (Whisper transcript in pinyin, pitch against the role's age and sex, stability across lines and seeds, speaker similarity, Whisper's language and confidence scores); I can't hear them. Serena, your pick for single syllables and words, is unchanged. Mark anything you'd change and tap <b>Copy my choices</b>.</p>
<nav>{nav}<a href="#samples">Samples</a></nav>
{''.join(sections)}
</main><div id="bar"><button id="copy">Copy my choices</button></div>
<script>
var A=new Audio();document.addEventListener('click',function(e){{var b=e.target.closest('.play');if(b){{A.pause();A.src=b.dataset.a;A.play();}}
var v=e.target.closest('.vote button');if(v){{v.parentNode.querySelectorAll('button').forEach(function(x){{x.classList.remove('on')}});v.classList.add('on');}}}});
document.getElementById('copy').onclick=function(){{var out=[];document.querySelectorAll('section[data-who]').forEach(function(s){{var on=s.querySelector('.vote .on'),n=s.querySelector('.vote input').value;
if(on||n)out.push(s.dataset.who+': '+(on?on.textContent:'')+(n?' ('+n+')':''));}});var t='Voice review: '+(out.length?out.join('; '):'no changes');
(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){{alert('Copied. Paste it into the chat.')}},function(){{prompt('Copy this text:',t)}});}};
</script></body></html>"""
    out = AUD / "index.html"
    out.write_text(page, encoding="utf-8")
    print(out, round(len(page) / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
