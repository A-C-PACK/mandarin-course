"""Live progress dashboard -> status/index.html (gitignored); phone snapshot -> status/snapshot.html.

    python3 tools/status.py                                   # write the dashboard once
    ../curso-espanol/.venv/bin/python tools/status.py --snapshot   # self-contained page (needs Pillow)
    tools/status_loop.sh                                      # rewrite every minute + serve (README)

Served with the repo root as web root, so the page links art/raw, src/img and the docs.
What it shows: every unit and lesson with what it still waits on (content, draft flag,
audio clips without a passing QA record, images not yet accepted, unit test), audio progress
(audio/qa.json against audio/manifest.json, plus the latest recording log), audit scores,
open fix items from PLAN.md, the illustrations (accepted / waiting for review / to render /
rejected, from art/scenes.json and art/review.json), and recent commits.
"""
import glob
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
NODE = os.path.expanduser("~/tools/node/bin")
e = html.escape


def read(p):
    return open(p, encoding="utf-8").read() if os.path.exists(p) else ""


def load(p, default):
    try:
        return json.loads(read(p)) if os.path.exists(p) else default
    except ValueError:  # being rewritten by another process
        return default


# ---------- data ----------

def course_units():
    """Units and lessons from content/course.js (plain regexes; it is a JS module)."""
    src = read("content/course.js")
    units = []
    for m in re.finditer(r'\{\s*n:\s*(\d+),\s*title:\s*"([^"]*)",\s*en:\s*"([^"]*)",\s*place:\s*"([^"]*)",\s*image:\s*"([^"]*)"(.*?)\n\s*\]\s*\}', src, re.S):  # the lessons array closes on its own line
        lessons = re.findall(r'\{\s*id:\s*"(\d+-\d+)",\s*title:\s*"([^"]*)",\s*en:\s*"([^"]*)"', m[6])
        units.append(dict(n=int(m[1]), title=m[2], en=m[3], place=m[4], image=m[5],
                          review="review: true" in m[6][:40], lessons=lessons))
    return units


def plan_rows():
    rows, section = [], ""
    for line in read("PLAN.md").splitlines():
        if line.startswith("## "):
            section = line[3:].strip()
        m = re.match(r"- \[(.)\] \*{0,2}([A-Z][\w-]*(?: \d+)?)\b\*{0,2}\s*(.*)", line)
        if m:
            rows.append(dict(st=m[1], id=m[2], text=re.sub(r"[`*]", "", m[3]).strip(" ·→:"), section=section))
    return rows


def audio():
    manifest = load("audio/manifest.json", [])
    qa = load("audio/qa.json", {})

    def key(l):
        raw = "|".join(str(l.get(k, "")) for k in ("who", "kind", "text", "pinyin", "say"))
        return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]

    ok, by_who = 0, {}
    for l in manifest:
        r = qa.get(l["id"])
        good = bool(r and r.get("ok") and r.get("key") == key(l) and os.path.exists(f"audio/{l['id']}.mp3"))
        ok += good
        w = by_who.setdefault(l["who"], [0, 0])
        w[0] += good
        w[1] += 1
    failing = [(k, r) for k, r in qa.items() if not r.get("ok")]
    logs = sorted(glob.glob("audio/*.log") + glob.glob("audio/logs/*.log") + glob.glob("voices/logs/*.log"),
                  key=os.path.getmtime)
    log = None
    if logs:
        lines = read(logs[-1]).splitlines()
        prog = [l for l in lines if re.match(r"\[\d+/\d+\]", l)]
        age = time.time() - os.path.getmtime(logs[-1])
        log = dict(path=logs[-1], running=age < 300, age=age,
                   n=prog[-1] if prog else None, recent=(prog or lines)[-6:])
    return dict(total=len(manifest), ok=ok, by_who=by_who, failing=failing, records=len(qa), log=log)


def images():
    scenes = load("art/scenes.json", {})
    review = load("art/review.json", {})
    acc = [k for k in scenes if review.get(k, {}).get("status") == "accepted" and os.path.exists(f"src/img/{k}-640.webp")]
    waiting = [k for k in scenes if k not in acc and os.path.exists(f"art/raw/{k}.png")]
    todo = [k for k in scenes if k not in acc and k not in waiting]
    rejects = []
    for k, v in review.items():
        for h in v.get("history", []):
            if h["verdict"] == "rejected":
                rejects.append((h["date"], k, h.get("file"), h["reason"]))
    rejects.sort(reverse=True)
    return dict(scenes=scenes, review=review, acc=acc, waiting=waiting, todo=todo, rejects=rejects)


def draft_build():
    """A draft build into a temp dir: per lesson page, how many clips have no passing record."""
    out = tempfile.mkdtemp(prefix="status-build-")
    env = dict(os.environ, OUT=out, PATH=NODE + ":" + os.environ.get("PATH", ""))
    r = subprocess.run(["node", "build/build.mjs", "--draft"], env=env, capture_output=True, text=True)
    missing = {}
    for p in glob.glob(f"{out}/lesson/*.html") + glob.glob(f"{out}/test/*.html"):
        s = read(p)
        missing[os.path.relpath(p, out)] = s.count("data-missing")
    summary = (r.stdout.splitlines() or [""])[0]
    errs = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith(("ERROR", "warning"))]
    subprocess.run(["rm", "-rf", out])
    return dict(ok=r.returncode == 0, summary=summary, notes=errs, missing=missing)


def audits():
    out = []
    for p in sorted(glob.glob("audits/[0-9][0-9].md")):
        scores = {}
        for line in read(p).splitlines():
            m = re.match(r"\|\s*C?(\d{1,2})\.?\s*([^|]*?)\s*\|\s*\**([1-5])\**\s*\|", line)
            if m and 1 <= int(m[1]) <= 11:
                scores[int(m[1])] = (m[2], int(m[3]))
        out.append((os.path.basename(p)[:2], scores))
    return out


def git_log():
    try:
        return subprocess.run(["git", "log", "--format=%h|%cr|%s", "-12"], capture_output=True, text=True).stdout.splitlines()
    except OSError:
        return []


CRITERIA = ["Coverage and level alignment", "Progression and recycling", "Accuracy of the Chinese",
            "Teaching design", "Assessment", "UI and visual design", "Navigation and learner experience",
            "Audio", "Accessibility", "Technical quality", "Culture and representation"]


# ---------- page ----------

def main():
    units = course_units()
    plan = plan_rows()
    au = audio()
    im = images()
    aud = audits()
    b = draft_build()

    rows = []
    done_lessons = 0
    total_lessons = sum(len(u["lessons"]) for u in units)
    for u in units:
        unit_wait = []
        if u["image"] not in im["acc"]:
            unit_wait.append(f"cover {u['image']}")
        tfile = f"content/tests/u{u['n']:02d}.js"
        has_test = os.path.exists(tfile)
        lrows = []
        for lid, title, en in u["lessons"]:
            f = f"content/lessons/{lid}.js"
            wait = []
            if not os.path.exists(f):
                wait.append("content not written")
            else:
                if re.search(r"^\s*draft:\s*true", read(f), re.M):
                    wait.append("draft content")
                miss = b["missing"].get(f"lesson/{lid}.html", 0)
                if miss:
                    wait.append(f"{miss} clips without passing audio")
            sid = "l" + lid
            if sid not in im["acc"]:
                wait.append(f"scene {sid}" + (" (no prompt yet)" if sid not in im["scenes"] else ""))
            if not wait:
                done_lessons += 1
            lrows.append((lid, title, en, wait))
        if u["n"] not in (0,) and not u["review"] and not has_test:
            unit_wait.append("unit test not written")
        elif has_test:
            t = read(tfile)
            if re.search(r"^\s*draft:\s*true", t, re.M):
                unit_wait.append("unit test is a draft")
            miss = b["missing"].get(f"test/unit-{u['n']}.html", 0)
            if miss:
                unit_wait.append(f"test: {miss} clips without passing audio")
        rows.append((u, unit_wait, lrows))

    mark = {"x": "✅ done", "~": "🟡 in progress", " ": "⬜ to do"}
    h = [f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="60">
<title>开口说 · progress</title><style>
body{{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1100px;padding:16px;color:#1c1a17;background:#faf7f2}}
h1{{margin:.2em 0}} h2{{margin-top:1.6em;border-bottom:2px solid #d9a441}} .muted{{color:#676057}}
.cards{{display:flex;flex-wrap:wrap;gap:12px}} .card{{background:#fff;border-radius:10px;padding:12px 16px;box-shadow:0 1px 3px #0002;min-width:150px;flex:1}}
.big{{font-size:28px;font-weight:700}} table{{border-collapse:collapse;width:100%;background:#fff}}
td,th{{border:1px solid #e2dacd;padding:4px 8px;text-align:left;vertical-align:top}} th{{background:#f2ede4}}
.bar{{height:10px;background:#eee;border-radius:5px;overflow:hidden}} .bar>i{{display:block;height:100%;background:#24477a}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}}
.grid figure{{margin:0;background:#fff;padding:4px;border-radius:6px}} .grid img{{width:100%;display:block;border-radius:4px}}
figcaption{{font-size:12px}} .s5{{background:#cdeccd}} .s4{{background:#fff3c4}} .slow{{background:#f8d0d0}}
.ok{{color:#2b6e4b}} .wait{{color:#8c1c16}} code{{background:#eee;padding:0 3px}} a{{color:#24477a}}
.wrap{{overflow-x:auto}} pre{{white-space:pre-wrap;font-size:12px;background:#fff;padding:8px}}
</style></head><body>
<h1>开口说 Kāikǒu shuō · progress</h1>
<p class="muted">Updated {time.strftime('%a %d %b %H:%M:%S')} ·
<a href="http://localhost:8823/">Open the draft course preview (rebuilt every 10 min)</a></p>"""]

    a_pct = 100 * au["ok"] / au["total"] if au["total"] else 0
    h.append('<div class="cards">')
    units_done = sum(1 for u, uw, lr in rows if not uw and all(not w for *_, w in lr))
    h.append(f'<div class="card"><div class="big">{units_done}/{len(rows)}</div>units complete (lessons, test, audio, images)</div>')
    h.append(f'<div class="card"><div class="big">{done_lessons}/{total_lessons}</div>lessons with nothing missing</div>')
    h.append(f'<div class="card"><div class="big">{au["ok"]}/{au["total"]}</div>audio clips passing QA'
             f'<div class="bar"><i style="width:{a_pct:.0f}%"></i></div></div>')
    h.append(f'<div class="card"><div class="big">{len(im["acc"])}/{len(im["scenes"])}</div>illustrations accepted</div>')
    h.append(f'<div class="card"><div class="big">{len(aud)}</div>independent audits</div>')
    h.append('</div>')
    h.append(f'<p class="muted">Draft build: {"ok" if b["ok"] else "FAILED"} · {e(b["summary"])}</p>')

    # units
    h.append("<h2>Units and what each waits on</h2><div class='wrap'><table><tr><th>Unit / lesson</th><th>Waiting on</th></tr>")
    for u, unit_wait, lrows in rows:
        if all("content not written" in w for *_, w in lrows):
            got = [x for x in [u["image"]] + ["l" + l[0] for l in lrows] if x in im["acc"]]
            h.append(f"<tr><td><b>Unit {u['n']} · <span lang='zh-Hans'>{e(u['title'])}</span></b> {e(u['en'])}"
                     f"<br><span class='muted'>{e(u['place'])}</span></td><td class='wait'>not started: "
                     f"{len(lrows)} lesson{'s' if len(lrows) != 1 else ''} to write{'' if u['review'] or u['n'] == 0 else ' + unit test'}"
                     f"{'; images ready: ' + ', '.join(got) if got else ''}"
                     f"{'; cover to make' if u['image'] not in im['acc'] else ''}</td></tr>")
            continue
        uw = ", ".join(unit_wait)
        h.append(f"<tr><td><b>Unit {u['n']} · <span lang='zh-Hans'>{e(u['title'])}</span></b> {e(u['en'])}"
                 f"<br><span class='muted'>{e(u['place'])}</span></td>"
                 f"<td class='{'wait' if uw else 'ok'}'>{e(uw) if uw else '✓ unit-level items ready'}</td></tr>")
        for lid, title, en, wait in lrows:
            w = "; ".join(wait)
            h.append(f"<tr><td style='padding-left:24px'>{lid} <span lang='zh-Hans'>{e(title)}</span> <span class='muted'>{e(en)}</span></td>"
                     f"<td class='{'wait' if w else 'ok'}'>{e(w) if w else '✓ ready'}</td></tr>")
    h.append("</table></div>")

    # backlog
    h.append("<h2>Backlog (PLAN.md)</h2><div class='wrap'><table><tr><th>Item</th><th>Status</th><th>Notes</th></tr>")
    for r in plan:
        if r["section"].startswith("Fixes"):
            continue
        h.append(f"<tr><td><b>{e(r['id'])}</b></td><td style='white-space:nowrap'>{mark.get(r['st'], r['st'])}</td><td>{e(r['text'][:220])}</td></tr>")
    h.append("</table></div>")

    fixes = [r for r in plan if r["section"].startswith("Fixes") and r["st"] != "x"]
    h.append(f"<h2>Open fix items ({len(fixes)})</h2>")
    if fixes:
        h.append("<div class='wrap'><table>")
        for r in fixes:
            h.append(f"<tr><td style='white-space:nowrap'>{mark.get(r['st'], r['st'])}</td><td><b>{e(r['id'])}</b></td><td>{e(r['text'])}</td></tr>")
        h.append("</table></div>")
    else:
        h.append("<p class='muted'>None open.</p>")

    # audits
    h.append("<h2>Audit scores (out of 5; passing = two audits in a row at all 5s)</h2>")
    if aud:
        h.append("<div class='wrap'><table><tr><th>Criterion</th>" + "".join(f"<th>Audit {n}</th>" for n, _ in aud) + "</tr>")
        for c in range(1, 12):
            h.append(f"<tr><td>{c}. {e(CRITERIA[c - 1])}</td>")
            for _, s in aud:
                v = s.get(c, (None, None))[1]
                h.append(f'<td class="{"s5" if v == 5 else "s4" if v == 4 else "slow"}">{v if v is not None else "–"}</td>')
            h.append("</tr>")
        h.append("</table></div>")
    else:
        h.append("<p class='muted'>No audits yet.</p>")

    # audio
    h.append(f"<h2>Audio</h2><p>{au['ok']} of {au['total']} manifest clips have a passing QA record "
             f"({au['records']} records in <code>audio/qa.json</code>, {len(au['failing'])} failing).</p>")
    if au["by_who"]:
        h.append("<div class='wrap'><table><tr><th>Voice</th><th>Passing</th><th></th></tr>")
        for who, (ok, n) in sorted(au["by_who"].items()):
            h.append(f"<tr><td>{e(who)}</td><td>{ok}/{n}</td><td style='width:50%'><div class='bar'><i style='width:{100 * ok / n:.0f}%'></i></div></td></tr>")
        h.append("</table></div>")
    if au["failing"]:
        h.append("<p>Failing clips: " + ", ".join(f"{e(r.get('who', '?'))} <span lang='zh-Hans'>{e(r.get('text', '')[:20])}</span> ({e(','.join(r.get('fail', [])))})" for _, r in au["failing"][:12]) + "</p>")
    if au["log"]:
        L = au["log"]
        h.append(f"<p class='muted'>Latest log <code>{e(L['path'])}</code> "
                 f"({'recording now' if L['running'] else f'idle {L['age'] / 60:.0f} min'}):</p><pre>{e(chr(10).join(L['recent']))}</pre>")

    # images
    h.append(f"<h2>Illustrations</h2><p>{len(im['acc'])} accepted · {len(im['waiting'])} rendered, waiting for review · "
             f"{len(im['todo'])} still to render · {len(im['rejects'])} rejections so far "
             f"(every render inspected at full size; verdicts in <code>art/review.json</code>)</p>")
    if im["waiting"]:
        h.append("<h3>Waiting for review</h3><div class='grid'>")
        h += [f'<figure><a href="/art/raw/{k}.png"><img loading="lazy" src="/art/raw/{k}.png" alt=""></a><figcaption>{k}</figcaption></figure>' for k in im["waiting"]]
        h.append("</div>")
    if im["todo"]:
        h.append("<h3>Still to render</h3><p>" + ", ".join(im["todo"]) + "</p>")
    if im["acc"]:
        h.append("<h3>Accepted</h3><div class='grid'>")
        for k in im["acc"]:
            alt = im["scenes"][k].get("alt", "")
            h.append(f'<figure><a href="/src/img/{k}-1200.webp"><img loading="lazy" src="/src/img/{k}-640.webp" alt="{e(alt)}"></a>'
                     f'<figcaption><b>{k}</b> {e(alt)}</figcaption></figure>')
        h.append("</div>")
    if im["rejects"]:
        h.append("<h3>Rejected renders (most recent first)</h3><div class='grid'>")
        for date, k, f, why in im["rejects"][:16]:
            img = f'<a href="/art/raw/{f}"><img loading="lazy" src="/art/raw/{f}" alt=""></a>' if f and os.path.exists(f"art/raw/{f}") else ""
            h.append(f"<figure>{img}<figcaption><b>{k}</b> {e(why)}</figcaption></figure>")
        h.append("</div>")

    h.append("<h2>Recent commits</h2><div class='wrap'><table>")
    for l in git_log():
        sha, when, msg = l.split("|", 2)
        h.append(f"<tr><td><code>{sha}</code></td><td class='muted' style='white-space:nowrap'>{e(when)}</td><td>{e(msg)}</td></tr>")
    h.append("</table></div>")
    docs = ["PROGRESS.md", "PLAN.md", "SYLLABUS.md", "DESIGN.md", "VOICES.md", "RUBRIC.md", "art/cast.md"] + sorted(glob.glob("audits/[0-9][0-9].md"))
    h.append('<h2>Documents</h2><p>' + " · ".join(f'<a href="/{d}">{d}</a>' for d in docs if os.path.exists(d)) + "</p>")
    h.append("</body></html>")

    os.makedirs("status", exist_ok=True)
    tmp = "status/index.html.tmp"
    open(tmp, "w", encoding="utf-8").write("\n".join(h))
    os.replace(tmp, "status/index.html")


def snapshot(out="status/snapshot.html"):
    """Self-contained copy of the dashboard (thumbnails inlined) to send to a phone."""
    import base64
    import io
    from PIL import Image
    main()
    s = read("status/index.html").replace('<meta http-equiv="refresh" content="60">', "")

    def thumb(m):
        p = m[1].lstrip("/")
        try:
            im = Image.open(p).convert("RGB")
            im.thumbnail((360, 360))
            b = io.BytesIO()
            im.save(b, "WEBP", quality=70)
            return 'src="data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode() + '"'
        except OSError:
            return m[0]
    s = re.sub(r'src="(/[^"]+\.(?:png|webp))"', thumb, s)
    s = re.sub(r'<a href="/[^"]*">(<img[^>]*>)</a>', r"\1", s)              # no dead links to the server
    s = re.sub(r'<a href="http://localhost[^"]*">[^<]*</a>', "snapshot sent by Claude", s)
    s = re.sub(r'<h2>Documents</h2>.*?</p>', "", s, flags=re.S)
    open(out, "w", encoding="utf-8").write(s)
    return out


if __name__ == "__main__":
    print(snapshot()) if "--snapshot" in sys.argv else main()
