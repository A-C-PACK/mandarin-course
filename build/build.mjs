// Build the whole site into dist/:  node build/build.mjs  (or: npm run build / npm run draft)
// Reads content/ (course map, lessons, tests, patterns, tone gym), renders static HTML for every
// page, subsets the CJK fonts to the characters used, copies assets, writes audio/manifest.json.
// A full build fails on: missing audio or images, draft content, any Chinese the lexicon can't
// read, any choice item without whyWrong, unbalanced answer keys. --draft relaxes audio, images,
// draft content and lexicon gaps (warnings), never whyWrong.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { ROOT, esc, md, plain, person, audio, audioManifest, missingAudio, isMissing, icon, writeFile, setDry, OUT_DIR, pySpan } from "./lib.mjs";
import { zh, zhs, zhBare, plainZh, pinyinLine, setZhContext, setDraft, zhProblems, lexicon, LEXICON_SOURCE, wordsOf, hanChars, isHan, wordEntry } from "./zh.mjs";
import { course, allUnits, allLessons } from "../content/course.js";
import { renderLesson, lessonMinutes, stepName, STEPS, isHandwriting, formula } from "./lesson.mjs";
import { renderTest, testMinutes } from "./test.mjs";
import { contentErrors, balance, hwUsed, play, tonePic } from "./exercises.mjs";
import { ensureStrokeData } from "./hanzi.mjs";
import { buildFonts } from "./fonts.mjs";

const DRAFT = process.argv.includes("--draft");
setDraft(DRAFT);
const DIST = OUT_DIR();
const VERSION = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
const t0 = Date.now();

// ---------- load content ----------
async function load(rel) {
  const f = path.join(ROOT, "content", rel);
  if (!fs.existsSync(f)) return null;
  return (await import(pathToFileURL(f).href + "?v=" + Date.now())).default;
}
const lessons = {};
for (const l of allLessons()) {
  const data = await load(`lessons/${l.id}.js`);
  if (data) lessons[l.id] = { ...l, ...data, id: l.id, title: l.title, en: l.en, cando: l.cando, cd: l.cd, scales: data.scales || l.scales };
}
const tests = {};
for (const u of allUnits()) {
  const t = await load(`tests/u${String(u.n).padStart(2, "0")}.js`);
  if (t) tests[`u${u.n}`] = { ...t, unit: u.n, level: u.level };
}
for (const lv of course.levels) {
  const t = await load(`tests/${lv.exam.id}.js`);
  if (t) tests[lv.exam.id] = { ...t, id: lv.exam.id, level: lv.id, exam: true };
}
const patterns = (await load("patterns.js")) || [];
const gymExtra = (await load("tonegym/sandhi.js")) || {};
const trainer = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "tonegym", "trainer.json"), "utf8"));

const errors = [], warnings = [];
for (const L of Object.values(lessons)) if (L.draft) (DRAFT ? warnings : errors).push(`lesson ${L.id} is marked draft: true (placeholder content can't be published)`);
for (const [k, t] of Object.entries(tests)) if (t.draft) (DRAFT ? warnings : errors).push(`test ${k} is marked draft: true`);

const builtUnits = new Set(allUnits().filter((u) => u.lessons.some((l) => lessons[l.id])).map((u) => u.n));
const firstLesson = allLessons().find((l) => lessons[l.id]);

// stroke data (Hanzi Writer) for every character card and write-it item, fetched once into src/vendor
{
  const need = new Set();
  for (const L of Object.values(lessons)) { (L.chars?.cards || []).forEach((c) => need.add(c.ch)); (L.chars?.write || []).forEach((c) => need.add(c)); }
  for (const t of Object.values(tests)) for (const s of t.sections) for (const ex of s.tasks || []) if (ex.type === "write") ex.chars.forEach((c) => need.add(c));
  const miss = await ensureStrokeData([...need]);
  if (miss.length) warnings.push(`no stroke data for ${miss.join(" ")} (Show strokes / Write it hidden for them)`);
}

// ---------- shell ----------
export function rel(depth) { return typeof depth === "string" ? depth : depth ? "../".repeat(depth) : ""; }
// 404.html is served at whatever URL was missed (/lesson/x/y.html), so its links are root-relative (Audit 02 §7).
// SITE_BASE is the path the site is published under: "/" by default; a project site sets e.g. SITE_BASE=/kaikou-shuo/.
const SITE_BASE = (process.env.SITE_BASE || "/").replace(/\/?$/, "/");
const NAV = [
  ["index.html", "map", "Course", null, "home"],
  ["review.html", "cards", "Review", "复习", "review"],
  ["patterns.html", "blocks", "Patterns", "句型", "patterns"],
  ["tones.html", "wave", "Tones", "声调", "tones"],
  ["progress.html", "chart", "Progress", null, "progress"],
];
function topbar(depth, current) {
  const r = rel(depth);
  const link = ([href, ic, label, z, key], cls) => `<a href="${r}${href}"${current === key ? ' aria-current="page"' : ""}${cls ? ` class="${cls}"` : ""}>${icon(ic)}<span class="nav-text">${z ? `<span lang="zh-Hans" class="nav-zh">${zhBare(z)}</span> ` : ""}<span class="nav-en">${key === "progress" ? '<span class="long">My progress</span><span class="short">Progress</span>' : label}</span></span>${key === "review" ? '<span class="badge" data-due hidden></span>' : ""}</a>`;
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="topbar"><div class="wrap">
  <a class="brand" href="${r}index.html" aria-label="Kāikǒu shuō, Chinese out loud: course map">
    ${brandMark()}
    <span class="brand-text"><span lang="zh-Hans" class="brand-zh serif">${zhBare("开口说")}</span><small><span lang="zh-Latn-pinyin">Kāikǒu shuō</span> · HSK 1–3</small></span>
  </a>
  <nav class="nav" aria-label="Main">
    ${NAV.map((n) => link(n)).join("\n    ")}
  </nav>
  <div class="pyset">
    <button class="pyset-btn" type="button" aria-expanded="false" aria-controls="pyset-panel" data-pyset-toggle>${icon("settings")}<span><span lang="zh-Latn-pinyin">Pīnyīn</span>: <b data-pyset-label>All</b></span></button>
    <div class="pyset-panel" id="pyset-panel" hidden>
      <fieldset><legend>Show pinyin over Chinese</legend>
        <label><input type="radio" name="pyset" value="all"> All words</label>
        <label><input type="radio" name="pyset" value="new"> New words only</label>
        <label><input type="radio" name="pyset" value="off"> Off</label>
      </fieldset>
      <label class="pyset-tc"><input type="checkbox" data-tonecolors> Tone colors on pinyin</label>
      <p class="small muted">Saved in this browser. Lessons start with the setting for their level: all at HSK 1, new words at HSK 2 and 3.</p>
    </div>
  </div>
</div></header>
<nav class="tabbar" aria-label="Main (phone)">${NAV.map((n) => link(n)).join("")}</nav>`;
}
function brandMark() {
  return `<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="8" fill="#B3261E"/><path d="M8 12.5h16M10 12.5v9h12v-9" stroke="#FAF7F2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M8.5 7.5c3 1.4 5 1.4 7.5 0s4.5-1.4 7.5 0" stroke="#D9A441" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`;
}
function footer(depth) {
  const r = rel(depth);
  return `<footer class="footer"><div class="wrap">
  <nav aria-label="Footer"><ul>
    <li><a href="${r}index.html">Course map</a></li>
    <li><a href="${r}review.html"><span lang="zh-Hans">复习</span> Review</a></li>
    <li><a href="${r}patterns.html"><span lang="zh-Hans">句型</span> Patterns</a></li>
    <li><a href="${r}tones.html"><span lang="zh-Hans">声调</span> Tone gym</a></li>
    <li><a href="${r}progress.html">My progress</a></li>
    <li><a href="${r}how-it-works.html">How it works</a></li>
    <li><a href="${r}credits.html">Credits</a></li>
  </ul></nav>
  <p>A self-study course in Mandarin Chinese from zero to HSK 3: Mainland Putonghua, simplified characters and pinyin. Your progress is saved in this browser only; export it from <a href="${r}progress.html">My progress</a> to keep a copy.</p>
</div></footer>`;
}
export function crumbs(depth, items) {
  const r = rel(depth);
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([label, href], i) =>
    i === items.length - 1 ? `<li><span aria-current="page">${label}</span></li>` : `<li><a href="${r}${href}">${label}</a></li>`).join("")}</ol></nav>`;
}
const PY_DEFAULT = { hsk1: "all", hsk2: "new", hsk3: "new" };
// Slow playback per voice (F12): audio/tempo.json "slow" gives each voice's rate; a page carries the
// rates of its own clips that differ from the default, as window.SLOW = {d, r: {id: rate}}.
const TEMPO = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "audio", "tempo.json"), "utf8")).slow || {}; } catch { return {}; } })();
const SLOW_DEFAULT = TEMPO.default || 0.8;
function slowScript(body) {
  const r = {};
  for (const m of body.matchAll(/data-(?:audio|player|line|card)="([^"]+)"/g)) {
    for (const id of m[1].split(",")) {
      const e = audioManifest.get(id);
      if (!e) continue;
      const v = TEMPO[e.who];
      if (v && v !== SLOW_DEFAULT) r[id] = v;
    }
  }
  return `<script>window.SLOW=${JSON.stringify({ d: SLOW_DEFAULT, r })}</script>`;
}
// the script bundle a page type loads (see "Script bundles" below)
const bundleOf = (page) => (["lesson", "test", "review", "patterns", "tones"].includes(page) ? `app-${page}.js` : "app.js");
function layout({ title, depth = 0, page, current, body, desc = "", data = {}, level = "", hw = false, extraScripts = [] }) {
  const r = rel(depth);
  const dataAttrs = Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  return `<!doctype html>
<html lang="en" data-level="${level || "hsk1"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Kāikǒu shuō</title>
<meta name="description" content="${esc(desc || "A complete self-study Mandarin Chinese course from zero to HSK 3: listening, reading, speaking and writing, with tones, characters and spaced review.")}">
<meta name="theme-color" content="#FAF7F2">
<link rel="preload" href="${r}fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin>
__SANS400__
<link rel="stylesheet" href="${r}assets/app.css?v=${VERSION}">
${extraScripts.map((s) => `<script src="${r}${s}?v=${VERSION}" defer></script>\n`).join("")}<script src="${r}assets/${bundleOf(page)}?v=${VERSION}" defer></script>
<link rel="icon" href="${r}assets/icon.svg" type="image/svg+xml">
<link rel="manifest" href="${r}manifest.webmanifest">
<script>(function(){var d=document.documentElement,s={};d.classList.add("js");try{s=(JSON.parse(localStorage.getItem("kks-progress-v1"))||{}).settings||{}}catch(e){}var p=s.py||${JSON.stringify(PY_DEFAULT)}[d.getAttribute("data-level")]||"all";d.classList.add("py-"+p);if(s.tc===false)d.classList.add("tc-off")})()</script>
</head>
<body data-page="${page}" data-root="${r}"${dataAttrs}>
${topbar(depth, current)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(depth)}
<div class="toast" role="status" aria-live="polite" hidden></div>
${slowScript(body)}
</body>
</html>
`;
}

const statusIcons = `<template id="st-icons"><span data-k="done">${icon("done")}</span><span data-k="doing">${icon("half")}</span><span data-k="new">${icon("circle")}</span></template>`;
const missingImages = new Set();
// alt text of hero and unit covers comes from the scene list (art/scenes.json), written to match each accepted render
const SCENE_ALT = (() => { try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, "art", "scenes.json"), "utf8"))).map(([k, v]) => [k, v.alt || ""])); } catch { return {}; } })();
function img(id, alt, depth, { eager = false, sizes = "(min-width: 1100px) 760px, 100vw" } = {}) {
  const r = rel(depth);
  if (!fs.existsSync(path.join(ROOT, "src", "img", `${id}-640.webp`))) {
    missingImages.add(id);
    return alt ? `<div class="img-missing" role="img" aria-label="${esc(alt)}"><span aria-hidden="true">${icon("people")}<span>Illustration to come</span></span></div>` : `<div class="img-missing" aria-hidden="true"></div>`;
  }
  // a 400 px version for phones at 1x (A3-C10: half the bytes of the 640 on the throttled load)
  const w400 = fs.existsSync(path.join(ROOT, "src", "img", `${id}-400.webp`)) ? `${r}img/${id}-400.webp 400w, ` : "";
  return `<img src="${r}img/${id}-1200.webp" srcset="${w400}${r}img/${id}-640.webp 640w, ${r}img/${id}-1200.webp 1200w" sizes="${sizes}" width="1344" height="768" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

// ---------- 复习 deck ----------
const deck = {};
// `say`: what the card's sound button plays when it isn't z itself (a character read in a word, 兴 in 高兴).
export function card(z, en, src, kind = "word", voice = "SERENA", { say, ...extra } = {}) {
  const id = crypto.createHash("sha1").update(kind + "|" + plainZh(z)).digest("hex").slice(0, 10);
  if (!deck[id]) deck[id] = { z: plainZh(z), py: extra.py ?? deckPinyin(z, kind), en: plain(en), a: audio(voice, say || z, kind === "char" || kind === "word" ? "word" : "line"), src, k: kind, ...extra };
  return id;
}

// A word card reads as a dictionary entry (míngzi, Zhōngguó: capitals only where the word has them, no
// final period); a sentence card keeps its capital and its period. The leading comma stops the sentence capital.
function deckPinyin(z, kind) {
  const p = plainZh(z);
  if (/[。！？]$/.test(p) || kind === "pattern") return pinyinLine(z);
  const src = kind === "tone" && wordEntry(p) ? p : z;
  return pinyinLine("，" + src).replace(/^,\s*/, "").replace(/[.!?]$/, "");
}

// "new" words for the New pinyin setting: the unit's words
function setNewWords(L) {
  const u = allUnits().find((x) => x.n === L.unit);
  const set = new Set();
  for (const l of u.lessons) {
    const x = lessons[l.id];
    if (!x) continue;
    (x.teaches?.words || []).forEach((w) => set.add(w));
    (x.words || []).forEach((g) => g.items.forEach(([z]) => set.add(plainZh(z))));
  }
  setZhContext({ newWords: set });
}
function wordsWith(ch, upTo) {
  const out = [];
  for (const l of allLessons()) {
    const L = lessons[l.id];
    if (L) for (const g of L.words) for (const [z] of g.items) { const p = plainZh(z); if (p.includes(ch) && p !== ch && !out.includes(p)) out.push(p); }
    if (l.id === upTo) break;
  }
  return out;
}

// ---------- home ----------
function home() {
  setZhContext({});
  const statusSpan = (key) => `<span class="st st-new" data-status="${key}">${icon("circle")}<span class="st-text">New</span></span>`;
  const levels = course.levels.map((lv) => {
    const units = lv.units.filter((u) => builtUnits.has(u.n)).map((u) => {
      const lessonsHtml = u.lessons.filter((l) => lessons[l.id]).map((l) => `<li><a href="lesson/${l.id}.html" data-lesson="${l.id}"><span class="n">${l.id.replace("-", ".")}</span><span class="t"><span class="zh" lang="zh-Hans">${zh(l.title)}</span><small>${esc(l.en)} · ${lessonMinutes(lessons[l.id])} min</small></span>${statusSpan(l.id)}</a></li>`).join("");
      const soonL = u.lessons.filter((l) => !lessons[l.id]).map((l) => `<li class="soon-row"><span class="n">${l.id.replace("-", ".")}</span><span class="t"><span lang="zh-Hans">${zhBare(l.title)}</span><small>${esc(l.en)} · coming soon</small></span></li>`).join("");
      const t = tests[`u${u.n}`];
      const ex = u.review && tests[lv.exam.id];
      const testRow = !u.review && t ? `<li><a href="test/unit-${u.n}.html" data-test="u${u.n}"><span class="n">${icon("target")}</span><span class="t">Unit ${u.n} test<small>${testMinutes(t)} min</small></span>${statusSpan("test-u" + u.n)}</a></li>`
        : ex ? `<li><a href="test/${lv.exam.id}.html" data-test="${lv.exam.id}"><span class="n">${icon("target")}</span><span class="t">${esc(lv.exam.en)}<small>${testMinutes(ex)} min</small></span>${statusSpan("test-" + lv.exam.id)}</a></li>` : "";
      const built = u.lessons.filter((l) => lessons[l.id]);
      return `<article class="unit-card${u.review ? " review" : ""}" data-unit="${u.n}" data-lessons="${built.map((l) => l.id).join(",")}">
  <div class="thumb">${img(u.image, "", 0, { sizes: "(min-width: 1100px) 360px, (min-width: 700px) 50vw, 100vw" })}</div>
  <div class="body">
    <span class="kicker">Unit ${u.n} · ${esc(u.place)}</span>
    <h3><a href="unit/${u.n}.html"><span class="zh serif" lang="zh-Hans">${zhBare(u.title)}</span> <span class="unit-en">${esc(u.en)}</span></a></h3>
    <ul class="lesson-list">${lessonsHtml}${soonL}${testRow}</ul>
    <div class="foot"><div class="progressbar" role="presentation"><span data-unit-bar="${u.n}"></span></div><span data-unit-count="${u.n}">0 of ${built.length} ${built.length === 1 ? "lesson" : "lessons"}</span></div>
  </div>
</article>`;
    }).join("\n");
    const soon = lv.units.filter((u) => !builtUnits.has(u.n));
    const soonHtml = soon.length ? `<div class="soon"><h3>Coming soon</h3><ul>${soon.map((u) => `<li><span class="n">Unit ${u.n}</span> <span lang="zh-Hans">${zhBare(u.title)}</span> <span class="muted">· ${esc(u.en)}</span></li>`).join("")}</ul></div>` : "";
    const exam = tests[lv.exam.id] ? `<p style="margin-top:var(--s5)"><a class="btn btn-secondary btn-sm" href="test/${lv.exam.id}.html">${icon("target")} ${esc(lv.exam.en)}</a></p>` : "";
    return `<section class="level level-${lv.id}" aria-labelledby="lv-${lv.id}">
  <div class="level-head"><span class="pill solid lvl-${lv.id}">${lv.label}</span><h2 id="lv-${lv.id}"><span class="zh serif" lang="zh-Hans">${zhBare(lv.name)}</span> ${esc(lv.en)}</h2><span class="muted">CEFR ${lv.cefr}</span><p>${esc(lv.blurb)}</p></div>
  ${units ? `<div class="units">${units}</div>` : ""}
  ${soonHtml}
  ${exam}
</section>`;
  }).join("\n");
  const start = firstLesson ? `lesson/${firstLesson.id}.html` : "how-it-works.html";
  const body = `<div class="wrap">
<section class="hero"><div class="hero-grid">
  <div>
    <h1><span class="zh serif hero-zh" lang="zh-Hans">${zh("开口说")}</span><span class="hero-en">Chinese out loud, from your first <span lang="zh-Hans">${zhBare("你好")}</span> to HSK&nbsp;3.</span></h1>
    <p class="lead">Mainland Mandarin with simplified characters and pinyin. Real conversations from a year in Chengdu, tones trained by ear, characters taught part by part, and spaced review that keeps it all.</p>
    <div class="continue-card" data-continue hidden>
      <span class="kicker">Continue where you left off</span>
      <strong data-continue-label></strong>
      <a class="btn btn-primary" data-continue-link href="${start}">Continue ${icon("arrowR")}</a>
    </div>
    <div class="btn-row" data-start>
      <a class="btn btn-primary" href="${start}">${firstLesson ? `Start lesson ${firstLesson.id.replace("-", ".")}` : "Start here"} ${icon("arrowR")}</a>
      <a class="btn btn-ghost" href="how-it-works.html">How the course works</a>
    </div>
  </div>
  <div class="hero-img">${fs.existsSync(path.join(ROOT, "src", "img", "hero-640.webp")) ? img("hero", SCENE_ALT.hero || "Illustration: Leah and her neighbors on a leafy street in Chengdu.", 0, { eager: true, sizes: "(min-width: 900px) 520px, 100vw" }) : heroArt()}</div>
</div>
<ol class="how">
  <li><h2>${icon("ear")} Listen first</h2><p>Every lesson starts with a real conversation, then shows you how it works: grammar in plain English, tones you can see.</p></li>
  <li><h2>${icon("brush")} Read and write</h2><p>Characters are taught part by part, with stroke order. Pinyin fades as you learn them, at your pace.</p></li>
  <li><h2>${icon("repeat")} Keep it</h2><p><span lang="zh-Hans">复习</span> Review brings words, characters and patterns back just before you forget them.</p></li>
</ol>
</section>
<h2 class="visually-hidden">Course map</h2>
${levels}
</div>${statusIcons}`;
  writeFile("index.html", layout({ title: "Course map", page: "home", current: "home", body }));
}
// Until the hero illustration exists, a typographic panel: four tone contours behind 你好.
function heroArt() {
  return `<div class="hero-art" aria-hidden="true"><span class="hero-char kai" lang="zh-Hans">${zhBare("说")}</span><div class="hero-tones">${tonePic([1], { guides: false })}${tonePic([2], { guides: false })}${tonePic([3], { guides: false })}${tonePic([4], { guides: false })}</div></div>`;
}

// ---------- unit page ----------
function unitPage(u, lv) {
  setZhContext({});
  const depth = 1;
  const cards = u.lessons.map((l) => {
    const L = lessons[l.id];
    if (!L) return `<article class="lesson-card soon"><div class="num">${l.id.replace("-", ".")}</div><div><h3><span lang="zh-Hans">${zhBare(l.title)}</span> <span class="muted">${esc(l.en)}</span></h3><p>${md(l.cando)}</p><div class="meta"><span>Coming soon</span></div></div></article>`;
    return `<article class="lesson-card"><div class="num">${l.id.replace("-", ".")}</div><div>
  <h3><a href="../lesson/${l.id}.html"><span class="zh" lang="zh-Hans">${zh(l.title)}</span> <span class="lc-en">${esc(l.en)}</span></a></h3>
  <p>${md(l.cando)}</p>
  <div class="meta"><span>${icon("clock")}${lessonMinutes(L)} min</span><span class="status" data-status="${l.id}"></span></div>
</div></article>`;
  }).join("\n");
  const t = tests[`u${u.n}`];
  const testCard = t ? `<article class="lesson-card test"><div class="num">${icon("target", ' style="width:24px;height:24px"')}</div><div>
  <h3><a href="../test/unit-${u.n}.html">Unit ${u.n} test</a></h3>
  <p>Listening, tones, reading, language, characters, writing and speaking for every can-do in this unit. Missed items go to <span lang="zh-Hans">复习</span> Review.</p>
  <div class="meta"><span>${icon("clock")}${testMinutes(t)} min</span><span class="status" data-status="test-u${u.n}"></span></div>
</div></article>` : "";
  const ex = u.review && tests[lv.exam.id];
  const examCard = ex ? `<article class="lesson-card test"><div class="num">${icon("target", ' style="width:24px;height:24px"')}</div><div>
  <h3><a href="../test/${lv.exam.id}.html">${esc(lv.exam.en)}</a></h3>
  <p>${md(ex.cardText || "A timed sample paper in the format of the HSK, scored like the real exam. Missed items go to [[复习]] Review.")}</p>
  <div class="meta"><span>${icon("clock")}${testMinutes(ex)} min</span><span class="status" data-status="test-${lv.exam.id}"></span></div>
</div></article>` : "";
  const facts = u.lessons.map((l) => lessons[l.id]).filter(Boolean);
  const list = (k) => [...new Set(facts.flatMap((L) => L.summary?.[k] || []))];
  const body = `<div class="wrap col">${crumbs(depth, [["Course", "index.html"], [lv.label, `index.html#lv-${lv.id}`], [`Unit ${u.n}`]])}
<header class="page-head">
  <div class="kicker"><span class="pill solid lvl-${lv.id}">${lv.label}</span><span>Unit ${u.n} · ${esc(u.place)}</span></div>
  <h1 class="zh-title" lang="zh-Hans">${zh(u.title)}</h1>
  <p class="sub">${esc(u.en)}</p>
  <div class="banner">${img(u.image, SCENE_ALT[u.image] || `Illustration for unit ${u.n}: ${u.place}.`, depth, { eager: true })}</div>
</header>
<h2>In this unit</h2>
<div class="cards">${cards}${testCard}${examCard}</div>
<div class="facts">
  <section class="fact"><h2>Grammar</h2><ul>${list("grammar").map((g) => `<li>${md(g)}</li>`).join("")}</ul></section>
  <section class="fact"><h2>Words</h2><ul>${list("vocab").map((g) => `<li>${md(g)}</li>`).join("")}</ul></section>
  <section class="fact"><h2>Culture</h2><ul>${list("culture").map((g) => `<li>${md(g)}</li>`).join("")}</ul></section>
</div>
<p><a class="btn btn-secondary" href="../index.html">${icon("arrowL")} Back to the course map</a></p>
</div>`;
  writeFile(`unit/${u.n}.html`, layout({ title: `Unit ${u.n}: ${plainZh(u.title)}`, depth, page: "unit", body, data: { unit: u.n }, level: lv.id }));
}

// ---------- simple pages ----------
function simple(file, title, current, inner, page = "info", opts = {}) {
  setZhContext({});
  const body = `<div class="wrap col">${crumbs(0, [["Course", "index.html"], [title]])}<div class="page-head"><h1>${title}</h1></div>${inner}</div>`;
  writeFile(file, layout({ title: plain(title.replace(/<[^>]+>/g, "")), page, current, body, ...opts }));
}

function howPage() {
  const nPat = patterns.length;
  simple("how-it-works.html", "How it works", null, `<div class="prose">
<p class="sub lead">How the course works, and how to get the most out of it.</p>
<h2>Where to start</h2>
<p>If Chinese is new to you, start with ${firstLesson ? `<a href="lesson/${firstLesson.id}.html">lesson ${firstLesson.id.replace("-", ".")}</a>` : "the first lesson"} and go in order: every lesson builds on the ones before it. If you already know some Chinese, try a unit test: if you score 70% or more, move on to the next unit.</p>
<h2>The levels</h2>
<p>The course follows the 2026 HSK syllabus for levels 1 to 3 (1,011 words, 652 characters) and the Council of Europe's <i>CEFR Companion Volume</i>. <b>HSK 1</b> covers sounds, tones and survival Chinese about yourself and your immediate world; <b>HSK 2</b> is everyday life in the city; <b>HSK 3</b> is dealing with problems, telling stories and giving opinions with reasons. Each level ends with a review unit and a mock exam in the style of the HSK.</p>
<p>Matching HSK levels to the CEFR is disputed. The course aims at B1 <i>tasks</i> by its end, using the HSK 3 word list, and doesn't claim a certified equivalence.</p>
<h2>Every lesson has nine steps</h2>
<ol class="steps-how">${STEPS.map(([k, z, en]) => `<li><b>${stepName(k, z, en)}</b>: ${HOW_STEP[k]}</li>`).join("")}</ol>
<p>Each lesson shows how long it takes before you start: usually 100–135 minutes. The header suggests where to split it into two or three sittings of about an hour each, and you can stop at any step and continue later from the same place.</p>
<h2>Pinyin and characters</h2>
<p>Pinyin (the spelling of Chinese sounds in the Latin alphabet) sits above the characters. As you learn characters, it fades: at HSK 1 you see it over everything, at HSK 2 over new words only, at HSK 3 only over glossed words. You can change this any time with the <b>Pinyin</b> button at the top: <i>All</i>, <i>New words only</i> or <i>Off</i>. Your choice is remembered.</p>
<p>Pinyin is colored by tone (1st red, 2nd amber, 3rd green, 4th blue, light gray), and always carries its tone marks, so the color is a second cue, never the only one. You can switch the colors off in the same menu.</p>
<p>Two tone changes are written the way they are said: <span lang="zh-Hans">一</span> and <span lang="zh-Hans">不</span> change tone before other syllables (<span lang="zh-Latn-pinyin">yí ge, bú shì</span>), and the course writes the changed tone. Two third tones in a row are said as second + third, but written as two third tones (<span lang="zh-Latn-pinyin">nǐ hǎo</span>), as in most textbooks; the tone focus boxes teach this.</p>
<h2>Typing and writing Chinese</h2>
<p>You'll type Chinese with a pinyin keyboard on your phone or computer (Unit 0 shows how to add one). In Units 0–2 you can also type answers in pinyin. The 248 characters the HSK syllabus expects you to write by hand get a <i>Write it</i> exercise: watch the strokes, trace them, then write from memory.</p>
<h2>Speaking practice</h2>
<p>Three ways, use whichever you like: <b>say it aloud</b> (in Chrome, Edge and Safari the course can listen and fill in what it heard, so you can correct it; elsewhere you type or reveal the answer), <b>record yourself</b> and compare with the model, and <b>practice with an AI partner</b>: copy the prompt into ChatGPT or Claude, switch to voice mode, and play the scene.</p>
<h2><span lang="zh-Hans">复习</span> Review, <span lang="zh-Hans">句型</span> Patterns and <span lang="zh-Hans">声调</span> Tones</h2>
<p>Words, characters and sentence patterns you meet come back in <a href="review.html"><span lang="zh-Hans">复习</span> Review</a> just before you're likely to forget them (after 1, 3, 7 and 16 days). Anything you miss in a test, or mark as <i>not yet</i>, comes back sooner. Ten minutes a day is enough. The <a href="patterns.html"><span lang="zh-Hans">句型</span> Patterns</a> page drills the ${nPat} sentence patterns that carry most of what you'll say, and the <a href="tones.html"><span lang="zh-Hans">声调</span> Tone gym</a> trains your ear with single syllables, tone pairs from your lessons, and the tones you mix up most.</p>
<h2>Your progress</h2>
<p>Progress is saved in this browser. To move to another device, or keep a backup, use <b>Export</b> on <a href="progress.html">My progress</a>, then <b>Import</b> on the other device.</p>
<h2>Honest expectations</h2>
<p>Working through the whole course takes about 100 hours of lessons and tests, plus ten minutes of review a day: roughly six to eight months at two lessons a week. That is still fewer than the classroom hours usually quoted for HSK 3, so the course gets you to the level's tasks and word list; fluency comes from using Chinese with people, which every lesson prepares you for.</p>
</div>`);
}
const HOW_STEP = {
  listen: "a conversation from Leah's year in Chengdu. You can slow it down and show the characters, the pinyin and the English.",
  notice: "how the language in the conversation works, explained briefly in English, and a tone focus with pitch pictures.",
  practice: "exercises that start guided and end with your own sentences. Every answer is explained.",
  words: "the lesson's vocabulary, voiced. It goes into your review deck.",
  chars: "the new characters, part by part, with stroke order and a <i>Write it</i> exercise for the ones you'll write by hand.",
  read: "a short real-world text: a chat, a profile, a menu, a notice.",
  culture: "something specific about life in Chengdu and the Chinese-speaking world.",
  turn: "a role play and a short piece of writing, with a model and a checklist.",
  check: "check yourself against the lesson's goal.",
};

function creditsPage() {
  simple("credits.html", "Credits", null, `<div class="prose">
<h2>Course</h2>
<p>Written and built for this course, after the model of <i>Español en voz alta</i>. Syllabus based on the 2026 HSK exam syllabus (<span lang="zh-Hans">新版HSK考试大纲</span>, Center for Language Education and Cooperation, 2025), the <span lang="zh-Hans">国际中文教育中文水平等级标准</span> (GF 0025—2021) and the Council of Europe's <i>CEFR Companion Volume</i> (2020).</p>
<h2>Language data</h2>
<p>HSK word, character and grammar lists from the complete-hsk-vocabulary dataset and the krmanik HSK lists (see <i>data/raw/SOURCES.md</i>). Stroke-order data: <a href="https://github.com/chanind/hanzi-writer-data">hanzi-writer-data</a>, derived from Make Me a Hanzi and the Arphic PL fonts, under the Arphic Public License. Stroke animation and writing practice: <a href="https://hanziwriter.org">Hanzi Writer</a> by David Chanin (MIT License). The tone gym adapts the Mandarin Tone Trainer and its syllable sets and word lists.</p>
<h2>Voices</h2>
<p>All voices are synthetic, generated on a local machine with Qwen3-TTS from designed or preset voices; no real person's voice was cloned. Each clip is checked by machine for the right syllables and tones. The cast and how it was chosen are documented in the project's VOICES.md.</p>
<h2>Illustrations</h2>
<p>Illustrations are made with Ideogram 4 (non-commercial license) and checked by hand, including for fake characters.</p>
<h2>Fonts</h2>
<ul>
<li>Noto Sans SC and Noto Serif SC (Google and Adobe, the Source Han family), SIL Open Font License 1.1.</li>
<li>LXGW WenKai <span lang="zh-Hans">霞鹜文楷</span> (LXGW), SIL Open Font License 1.1.</li>
<li>Source Sans 3 (Adobe) and Fraunces (Undercase Type), SIL Open Font License 1.1.</li>
</ul>
<p>Every font is subset to the characters this site uses.</p>
<h2>License</h2>
<p>For non-commercial educational use.</p>
</div>`);
}

function progressPage() {
  simple("progress.html", "My progress", "progress", `
<p class="sub lead">Your progress is saved in this browser. Export it to keep a copy or move to another device.</p>
<div class="stat-row" data-stats></div>
<div class="panel"><h2 class="h-panel">Back up or move your progress</h2>
<p>Export downloads a small file. Import merges a file into this browser, keeping whichever copy of each lesson is further along.</p>
<div class="btn-row"><button class="btn btn-primary" type="button" data-export>${icon("download")} Export progress</button>
<label class="btn btn-secondary" for="import-file">${icon("upload")} Import progress</label><input id="import-file" type="file" accept="application/json,.json" class="visually-hidden" data-import></div>
<p class="small muted" data-import-msg role="status" aria-live="polite"></p></div>
<h2 class="h-sec">Can-do statements</h2>
<p>Your own rating from the end of each lesson (<span lang="zh-Hans">我会了吗</span>).</p>
<div class="gtable-wrap on-paper" tabindex="0" role="region" aria-label="Can-do statements"><table class="cando-table"><thead><tr><th scope="col">Lesson</th><th scope="col">I can…</th><th scope="col">Rating</th></tr></thead><tbody>
${allLessons().filter((l) => lessons[l.id]).map((l) => `<tr><td><a href="lesson/${l.id}.html">${l.id.replace("-", ".")}</a></td><td>${md(l.cando)}</td><td data-cando="${l.id}"><span class="tag-none">Not rated</span></td></tr>`).join("")}
</tbody></table></div>
<h2 class="h-sec">Tests</h2>
<div class="gtable-wrap on-paper" tabindex="0" role="region" aria-label="Test scores"><table class="cando-table"><thead><tr><th scope="col">Test</th><th scope="col">Best score</th></tr></thead><tbody>
${Object.entries(tests).map(([id, t]) => `<tr><td><a href="test/${t.exam ? id : "unit-" + t.unit}.html">${t.exam ? md(t.en) : `Unit ${t.unit} test`}</a></td><td data-test-score="${id}"><span class="tag-none">Not taken</span></td></tr>`).join("")}
</tbody></table></div>
<h2 class="h-sec">Tones</h2>
<p data-gym-summary>No tone practice yet. The <a href="tones.html">tone gym</a> keeps track of which tones you hear and which you mix up.</p>
<h2 class="h-sec">Start over</h2>
<p>This deletes all progress in this browser. Export first if you want a copy.</p>
<button class="btn btn-secondary" type="button" data-reset>Reset all progress</button>`, "progress");
}

function reviewPage() {
  simple("review.html", `<span lang="zh-Hans">复习</span> Review`, "review", `
<p class="sub lead">Spaced review: words, characters and patterns come back just before you forget them.</p>
<div data-review-empty class="callout info" hidden>${icon("info")}<p>Your deck is empty for now. Words join it when you finish a lesson's <span lang="zh-Hans">词</span> Words step (its exercises, or <i>Next</i> at the bottom), characters when you finish its <span lang="zh-Hans">字</span> Characters step, and patterns when you finish the lesson. ${firstLesson ? `<a href="lesson/${firstLesson.id}.html">Start with lesson ${firstLesson.id.replace("-", ".")}</a>.` : ""}</p></div>
<div data-review>
  <div class="boxes" role="list" aria-label="Cards per box">${[1, 2, 3, 4, 5].map((b) => `<div role="listitem"><b data-box="${b}">0</b><span>Box ${b} · ${["", "today", "after 1 day", "after 3 days", "after 1 week", "after 16 days"][b]}</span></div>`).join("")}</div>
  <p style="margin-top:var(--s4)"><b data-due-count>0</b> cards due now. <span class="muted">A card you know moves up one box and comes back later (after 1, 3, 7, then 16 days); a card you miss goes back to box 1, due today.</span></p>
  <fieldset class="review-mode"><legend>How to review</legend>
    <label><input type="radio" name="rmode" value="read" checked> Read: see the Chinese, recall the meaning</label>
    <label><input type="radio" name="rmode" value="say"> Say: see the English, say it in Chinese</label>
  </fieldset>
  <div class="btn-row"><button class="btn btn-primary" type="button" data-start-review>${icon("cards")} Review due cards</button>
  <button class="btn btn-secondary" type="button" data-start-all>Practice all cards</button></div>
  <section data-session hidden style="margin-top:var(--s5)" aria-live="polite" aria-label="Review session"></section>
  <h2 class="h-sec">Your cards</h2>
  <div data-card-list></div>
</div>`, "review", { extraScripts: ["assets/deck.js"] });
}

function patternsPage() {
  setZhContext({});
  const pub = patterns.filter((p) => lessons[p.lesson]);
  const later = patterns.filter((p) => !lessons[p.lesson]);
  const inner = `
<p class="sub lead">${patterns.length} sentence patterns carry most of what you'll say at HSK 1–3. Learn the frame once, then fill it with new words.</p>
<p>Each pattern appears here once its lesson is published, and its practice unlocks when you finish that lesson. Practice turns English into Chinese: say it aloud or type it, then check.</p>
<div class="btn-row"><button class="btn btn-primary" type="button" data-pat-start>${icon("mic")} Practice unlocked patterns</button></div>
<section data-pat-session hidden style="margin-top:var(--s5)" aria-live="polite" aria-label="Pattern practice"></section>
<h2 class="h-sec">Patterns you have met</h2>
<div class="cards pat-cards">${pub.map((p) => `<article class="lesson-card pattern" id="pat-${p.n}" data-pattern="pat-${p.n}" data-lesson="${p.lesson}"><div class="num">${p.n}</div><div>
<h3><span class="pat-formula">${formulaHtml(p.formula)}</span></h3><p>${md(p.en)} · taught in <a href="lesson/${p.lesson}.html">lesson ${p.lesson.replace("-", ".")}</a> <span class="status" data-lock="${p.lesson}"></span></p>
<ul class="examples">${p.examples.slice(0, 3).map((e) => { const id = audio("LEAH", e.zh[0]); return `<li class="ex">${play(id, "Listen: " + plain(e.en))}<span><span class="zh zl" lang="zh-Hans">${zh(e.zh[0])}</span><span class="en">${md(e.en)}</span></span></li>`; }).join("")}</ul>
</div></article>`).join("")}</div>
${later.length ? `<section class="soon"><h2 class="h-sec">Coming with later lessons</h2><p>${later.length} more patterns arrive as their lessons are published: ${comingLessons(later)}.</p></section>` : ""}`;
  simple("patterns.html", `<span lang="zh-Hans">句型</span> Patterns`, "patterns", inner, "patterns", { extraScripts: ["assets/deck.js"] });
}
const formulaHtml = formula;   // one formula renderer for lessons and the Patterns page
// "lessons 2.3, 3.1 and 4.2": each lesson once, in course order (Audit 02 §6: duplicates, unsorted)
function comingLessons(list) {
  const ids = [...new Set(list.map((p) => p.lesson))].sort((a, b) => { const [x, y] = [a, b].map((s) => s.split("-").map(Number)); return x[0] - y[0] || x[1] - y[1]; });
  const names = ids.map((id) => id.replace("-", "."));
  return (names.length === 1 ? "lesson " : "lessons ") + (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
}

// ---------- 声调 tone gym ----------
const gym = { sets: [], pairs: {}, sandhi: [] };
function buildGym() {
  // one syllable: the trainer's 36 sets of four (妈 麻 马 骂)
  for (const s of trainer.singles) {
    gym.sets.push({ syl: s.syl, items: s.chars.map((c, k) => { const py = markPy(s.syl, k + 1); return { ch: c, py, en: s.means[k], a: audio("SERENA", `{${c}|${py}}`, "syllable") }; }) });
  }
  // tone pairs: starter words from the trainer, then every two-syllable word in a published lesson
  for (const [combo, list] of Object.entries(trainer.pairs)) {
    gym.pairs[combo] = list.map(([w, py, en]) => ({ w, ...gymPy(`{${w}|${py}}`), en, a: audio("SERENA", `{${w}|${py}}`, "word"), src: "" }));
    for (const [w, py, en] of list) card(`{${w}|${py}}`, en, "tones", "tone", "SERENA");   // missed gym words can join 复习
  }
  for (const l of allLessons()) {
    const L = lessons[l.id];
    if (!L) continue;
    for (const g of L.words) for (const [z, en] of g.items) {
      const p = plainZh(z);
      if ([...p].length !== 2 || ![...p].every(isHan)) continue;
      if (zhSyllables(z).some((x) => /^r$/i.test(x))) continue;   // 哪儿 is one syllable, not a 3 + light pair (Audit 04 E4)
      const tones = syllablesOf(z);
      if (!tones || tones.length !== 2) continue;
      if (/^[一不]/.test(p)) continue;   // 一/不 words go to the sandhi drills
      const combo = `${tones[0]}${tones[1]}`;
      if (!gym.pairs[combo]) continue;
      const list = gym.pairs[combo];
      if (list.some((x) => x.w === p)) { list.find((x) => x.w === p).src = l.id; continue; }
      list.push({ w: p, ...gymPy(z), en: plain(en), a: audio("SERENA", z, "word"), src: l.id });
    }
  }
  // sandhi: 一 and 不 before each tone, and 3 + 3
  for (const s of gymExtra.items || []) gym.sandhi.push({ ...s, a: audio("SERENA", s.zh, "word"), ...gymPy(s.zh), w: plainZh(s.zh) });
}
// A gym word's pinyin as written (GB/T 16159, DESIGN §4: "jīntiān", "bú kèqi", "dì-yī", "Běijīng"), sent as its
// syllables (tone colors) plus the separator before each later syllable (Audit 02 E4: the gym spelled every
// word syllable by syllable).
function gymPy(z) {
  const syls = syllPy(z);
  const wp = pinyinLine("，" + z).replace(/^,\s*/, "").replace(/[.!?]$/, "");
  const j = [];
  let pos = 0;
  const low = wp.toLowerCase();
  for (const [i, x] of syls.entries()) {
    const at = low.indexOf(x.toLowerCase(), pos);
    if (at < 0 || (i === 0 && at !== 0)) throw new Error(`tone gym: can't align «${plainZh(z)}» ${syls.join(" ")} with «${wp}»`);
    if (i) j.push(wp.slice(pos, at));
    if (!i) syls[0] = wp.slice(0, x.length);   // keep the word's own case (Běijīng)
    pos = at + x.length;
  }
  return { py: syls, j };
}
import { syllables as zhSyllables, toneOf } from "./zh.mjs";
function syllablesOf(z) { return zhSyllables(z).map(toneOf); }
function syllPy(z) { return zhSyllables(z); }
function markPy(syl, tone) {
  const M = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" };
  let at = ["a", "o", "e"].map((v) => syl.indexOf(v)).find((i) => i >= 0);
  if (syl.includes("ou")) at = syl.indexOf("o");
  if (at == null || at < 0) for (let i = 0; i < syl.length; i++) if ("iuü".includes(syl[i])) at = i;
  return syl.slice(0, at) + M[syl[at]][tone - 1] + syl.slice(at + 1);
}
function tonesPage() {
  const nWords = Object.values(gym.pairs).reduce((a, l) => a + l.filter((w) => !w.src).length, 0);
  const inner = `<p class="sub lead">Train your ear the way musicians do: hear it, name it, check, again. ${gym.sets.length} syllables in all four tones, ${nWords} starter words in 20 tone pairs (joined by the words of each lesson you finish), and the tone changes of <span lang="zh-Hans">一</span>, <span lang="zh-Hans">不</span> and two third tones.</p>
<div class="callout info" data-gym-noaudio hidden>${icon("info")}<p>The recordings for the tone gym aren't in this build yet, so the drills can't play their sounds. Everything else on the page works.</p></div>
<noscript><p class="callout warn">The tone gym needs JavaScript.</p></noscript>
<div id="gym" class="gym" data-gym></div>`;
  simple("tones.html", `<span lang="zh-Hans">声调</span> Tone gym`, "tones", inner, "tones", { extraScripts: ["assets/gym.js"] });
}

function notFound() {
  setZhContext({});
  const body = `<div class="wrap col"><div class="page-head"><h1>Page not found</h1><p class="sub"><span lang="zh-Hans">${zhBare("找不到")}</span> <span lang="zh-Latn-pinyin">zhǎo bu dào</span>: we can't find that page. It may not exist yet.</p>
<p><a class="btn btn-primary" href="${SITE_BASE}index.html">${icon("map")} Go to the course map</a></p></div></div>`;
  writeFile("404.html", layout({ title: "Page not found", depth: SITE_BASE, page: "404", body }));
}

// ---------- run ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const ctx = { lessons, tests, card, img, layout, crumbs, statusIcons, rel, DRAFT, course, setNewWords, wordsWith };

for (const lv of course.levels) {
  for (const u of lv.units) {
    if (!builtUnits.has(u.n)) continue;
    unitPage(u, lv);
    u.lessons.forEach((l) => lessons[l.id] && renderLesson(lessons[l.id], ctx));
    if (tests[`u${u.n}`]) renderTest(tests[`u${u.n}`], ctx);
  }
  if (tests[lv.exam.id]) renderTest(tests[lv.exam.id], ctx);
}
const structures = patterns.filter((p) => lessons[p.lesson]).map((p) => ({ id: "pat-" + p.n, n: p.n, f: plain(p.formula), en: plain(p.en), lesson: p.lesson,
  ex: p.examples.map((e) => ({ en: plain(e.en), zh: e.zh.map(plainZh), py: e.zh.map((x) => pinyinLine(x)), a: audio("LEAH", e.zh[0]) })) }));
for (const s of structures) card(s.ex[0].zh[0], s.ex[0].en, s.lesson, "pattern", "LEAH", { pat: s.n, f: s.f });
buildGym();
home(); howPage(); creditsPage(); progressPage(); reviewPage(); patternsPage(); tonesPage(); notFound();

const lessonIndex = allLessons().filter((l) => lessons[l.id]).map((l) => ({ id: l.id, t: plainZh(l.title), en: l.en, u: l.unit, lv: l.level, steps: STEPS.length }));
const missingList = DRAFT ? [...audioManifest.keys()].filter(isMissing) : [];
writeFile("assets/deck.js", `window.DECK=${JSON.stringify(deck)};window.STRUCTURES=${JSON.stringify(structures)};`);
writeFile("assets/gym.js", `window.GYM=${JSON.stringify(gym)};`);
const courseJs = `window.COURSE=${JSON.stringify({ lessons: lessonIndex, tests: Object.keys(tests), draft: DRAFT })};window.MISSING_AUDIO=${JSON.stringify(missingList)};`;

// assets
// shipped without comment lines and indentation (A3-C10: −3 KB gzipped on every page); the source keeps them
const lean = (src) => src.split("\n").filter((l) => !/^\s*\/\//.test(l)).map((l) => l.trimStart()).join("\n");
// Script bundles by page type (A3-C10: a lesson no longer downloads the tone gym's, review's and patterns' code, 15 KB
// gzipped). Every bundle has the shared files; a page type's own files are added, and the init functions of the files
// left out are null (90-init.js skips them).
const JS_CORE = ["01", "02", "03", "20", "90"];
const JS_OWN = { lesson: ["10", "11"], test: ["10", "60"], review: ["40"], patterns: ["40", "50"], tones: ["40", "55"] };
const JS_INIT = { "11": "initLesson", "40": "initReview", "50": "initPatterns", "55": "initGym", "60": "initTest" };
const jsFiles = fs.readdirSync(path.join(ROOT, "src", "js")).filter((f) => f.endsWith(".js")).sort();
for (const f of jsFiles) if (![...JS_CORE, ...Object.values(JS_OWN).flat()].includes(f.slice(0, 2))) throw new Error(`src/js/${f}: add it to JS_CORE or JS_OWN in build/build.mjs`);
for (const [type, own] of [["", []], ...Object.entries(JS_OWN)]) {
  const take = jsFiles.filter((f) => [...JS_CORE, ...own].includes(f.slice(0, 2)));
  const stubs = Object.entries(JS_INIT).filter(([k]) => !own.includes(k)).map(([, fn]) => fn);
  const src = take.map((f) => fs.readFileSync(path.join(ROOT, "src", "js", f), "utf8")).join("\n");
  writeFile(`assets/${type ? "app-" + type : "app"}.js`, `(function(){"use strict";\nvar ${stubs.join(" = null, ")} = null;\n${courseJs}\n${lean(src)}\n})();`);
}
fs.mkdirSync(path.join(DIST, "fonts"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "src", "fonts"))) if (f.endsWith(".woff2")) fs.copyFileSync(path.join(ROOT, "src", "fonts", f), path.join(DIST, "fonts", f));
if (fs.existsSync(path.join(ROOT, "src", "img"))) fs.cpSync(path.join(ROOT, "src", "img"), path.join(DIST, "img"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "src", "vendor", "hanzi-writer.min.js"), path.join(DIST, "assets", "hanzi-writer.min.js"));
fs.mkdirSync(path.join(DIST, "hw"), { recursive: true });
for (const c of hwUsed) fs.copyFileSync(path.join(ROOT, "src", "vendor", "hanzi-writer-data", `${c}.json`), path.join(DIST, "hw", `${c}.json`));
writeFile("assets/icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${brandMark().replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>`);
writeFile("manifest.webmanifest", JSON.stringify({ name: "开口说 Kāikǒu shuō · Chinese out loud", short_name: "开口说", start_url: "index.html", display: "standalone", background_color: "#FAF7F2", theme_color: "#B3261E", icons: [{ src: "assets/icon.svg", sizes: "any", type: "image/svg+xml" }] }));

// CJK fonts: subset to the characters the built site uses, then write the stylesheet
const fonts = await buildFonts(DIST);
const css = fonts.css + "\n" + fs.readFileSync(path.join(ROOT, "src", "styles", "app.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s+/gm, "");
writeFile("assets/app.css", css);
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith(".html")) pages.push(path.relative(DIST, p)); } })(DIST);
// each page preloads the Sans 400 chunks its own characters need (D46), and the bold, serif and WenKai chunks of what
// it shows on opening (A3-C10)
for (const p of pages) {
  const f = path.join(DIST, p);
  const r = p === "404.html" ? SITE_BASE : "../".repeat(p.split("/").length - 1);
  const links = fonts.preloadFor(p).map((n) => `<link rel="preload" href="${r}fonts/${n}" as="font" type="font/woff2" crossorigin>`).join("\n");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/__SANS400__\n?/g, links ? links + "\n" : ""));
}

// audio: copy recorded clips that are used; write the manifest of lines to record
fs.mkdirSync(path.join(DIST, "audio"), { recursive: true });
for (const id of audioManifest.keys()) {
  const f = path.join(ROOT, "audio", `${id}.mp3`);
  if (fs.existsSync(f) && !isMissing(id)) fs.copyFileSync(f, path.join(DIST, "audio", `${id}.mp3`));
}
if (DRAFT && !process.env.OUT) {
  fs.mkdirSync(path.join(ROOT, "audio"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "audio", "manifest.json"), JSON.stringify([...audioManifest.values()], null, 1));
}

// service worker: precache the shell and every page
const shell = [...pages, `assets/app.css?v=${VERSION}`, ...["", ...Object.keys(JS_OWN)].map((t) => `assets/${t ? "app-" + t : "app"}.js?v=${VERSION}`), `assets/deck.js?v=${VERSION}`, `assets/gym.js?v=${VERSION}`, "assets/hanzi-writer.min.js", "assets/icon.svg",
  "fonts/fraunces.woff2", "fonts/source-sans-3.woff2", "fonts/source-sans-3-italic.woff2", ...Object.values(fonts.files).flat().map((f) => "fonts/" + f)];
writeFile("sw.js", fs.readFileSync(path.join(ROOT, "src", "sw.js"), "utf8").replace("__VERSION__", VERSION).replace("__SHELL__", JSON.stringify(shell)));
writeFile("build.json", JSON.stringify({ draft: DRAFT, version: VERSION, lexicon: LEXICON_SOURCE }));

// reports for the data tools and QA: words and characters each lesson uses (segmented as the site shows them)
{
  const used = {};
  const walk = (o, acc) => {
    if (typeof o === "string") { if (/\p{Script=Han}/u.test(o)) { acc.w.push(...wordsOf(o.replace(/\[\[|\]\]/g, ""))); acc.c.push(...hanChars(o)); } return; }
    if (Array.isArray(o)) return o.forEach((x) => walk(x, acc));
    // teaches and write lists are bare characters (还, 得 can't be read alone); a card reads its character with its py
    if (o && typeof o === "object") for (const k in o) if (k !== "teaches" && k !== "write" && !(k === "chars" && Array.isArray(o[k]))) walk(k === "ch" && o.py ? `{${o.ch}|${o.py}}` : o[k], acc);
  };
  for (const [id, L] of Object.entries(lessons)) { const acc = { w: [], c: [] }; walk(L, acc); used[id] = { words: [...new Set(acc.w)], chars: [...new Set(acc.c)] }; }
  for (const [id, t] of Object.entries(tests)) { const acc = { w: [], c: [] }; walk(t, acc); used["test-" + id] = { words: [...new Set(acc.w)], chars: [...new Set(acc.c)] }; }
  fs.mkdirSync(path.join(ROOT, "qa", "out"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "qa", "out", "words_used.json"), JSON.stringify(used, null, 1));
}

// ---------- verdict ----------
errors.push(...contentErrors);
for (const p of zhProblems()) (DRAFT ? warnings : errors).push(`chinese: ${p}`);
{
  const byPage = {};
  for (const b of balance) { const k = b.where.split(" ")[0]; (byPage[k] ||= []).push(b.longest); }
  for (const [k, list] of Object.entries(byPage)) {
    const n = list.filter(Boolean).length;
    if (list.length >= 3 && n / list.length > 1 / 3) (DRAFT ? warnings : errors).push(`key-length balance: in ${k} the key is the longest option in ${n} of ${list.length} items (max one third)`);
  }
}
const missing = [...missingAudio];
if (!DRAFT && missing.length) errors.push(`${missing.length} clips have no recorded, QA-passed audio (run the audio pipeline, or build with --draft)`);
if (!DRAFT && missingImages.size) errors.push(`missing images: ${[...missingImages].join(", ")}`);
console.log(`built ${pages.length} pages, ${Object.keys(lessons).length} lessons, ${Object.keys(tests).length} tests, ${audioManifest.size} audio clips (${missing.length} not recorded), ${Object.keys(deck).length} deck cards, lexicon ${LEXICON_SOURCE}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`fonts: ${fonts.report}`);
if (fonts.overBudget) (DRAFT ? warnings : errors).push(`CJK fonts total ${fonts.cjkKB} KB, over the 600 KB budget`);
for (const w of warnings) console.log("warning:", w);
if (errors.length) {
  for (const e of errors) console.error("ERROR:", e);
  process.exit(1);
}
