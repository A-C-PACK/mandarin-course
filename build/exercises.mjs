// Exercise markup shared by lessons and tests, plus small shared pieces (play buttons,
// dialogues, players, transcripts, pitch pictures, stroke data).
// Types: choice, listen, gap, order, match, say, build, tone (tone ID), pychar (pinyin ↔ character), write.
import fs from "node:fs";
import path from "node:path";
import { ROOT, esc, md, plain, person, audio, icon, shuffle, isMissing } from "./lib.mjs";
import { zh, zhs, zhBare, plainZh, pinyinLine, syllables, toneOf, hanChars, tclass, wordEntry, zhProblems } from "./zh.mjs";
import { markToNum, annotate, fillBlanks as fillBlanksPy } from "./pinyin.mjs";
// 一/不 before a blank take their spoken tone from the word that fills it (the key): 我有一___哥哥 → yí
const fillBlanks = (text, fills) => { try { return fillBlanksPy(text, fills); } catch { return text; } };

// ---------- validation: every choice item explains every wrong option (RUBRIC 5; build fails without it) ----------
export const contentErrors = [];
export const balance = [];      // key-length balance records: {page, longest:boolean}
export function checkChoice(it, where) {
  const o = it.options || [];
  const err = (m) => contentErrors.push(`${where}: ${m} «${plain(String(it.q || it.text || it.zh || ""))}»`);
  if (o.length < 2) err("needs at least two options");
  if (!(Number.isInteger(it.answer) && it.answer >= 0 && it.answer < o.length)) err("answer is not an option index");
  if (!Array.isArray(it.whyWrong) || it.whyWrong.length !== o.length) err("whyWrong must have one entry per option (null for the key)");
  else it.whyWrong.forEach((w, k) => {
    if (k === it.answer && w) err("whyWrong for the key must be null");
    if (k !== it.answer && !(typeof w === "string" && w.trim().length > 8)) err(`option ${k + 1} has no whyWrong explanation`);
  });
  if (!it.why) err("needs a why (the explanation for the key)");
  if (o.length >= 3) {
    const len = (x) => plain(plainZh(String(x))).length;
    const L = o.map(len), k = L[it.answer];
    balance.push({ where, longest: L.every((x, i) => i === it.answer || x < k) });
  }
}

// ---------- shared pieces ----------
let shown = 0, exCounter = 0;
const exData = [];
export function resetShown() { shown = 0; }
export function setShown(n) { shown = n; }
export function resetExercises() { exCounter = 0; exData.length = 0; }
export function exerciseData() { return [...exData]; }

export function play(id, label = "Listen", cls = "") {
  const miss = isMissing(id);
  return `<button class="play ${cls}" type="button" data-audio="${id}"${miss ? " data-missing" : ""} aria-label="${esc(label)}"></button>`; // icon drawn by CSS (.play::before): ~130 buttons a lesson
}

export function nameLabel(p) {
  return `<span class="who"${p.nameLang !== "en" ? ` lang="${p.nameLang}"` : ""}>${esc(p.name)}</span>`;
}
export function avatar(p) {
  return `<span class="avatar av-${p.key}" aria-hidden="true" lang="zh-Hans">${zhBare(p.av)}</span>`;
}

export function dialogue(lines) {
  const ids = [];
  const items = lines.map(([who, z, en], i) => {
    const p = person(who);
    const id = audio(p.voice, z);
    ids.push(id);
    return `<li class="line" data-line="${id}">${avatar(p)}
<div>${nameLabel(p)}<span class="zh zl" lang="zh-Hans">${zh(z)}</span><span class="pyl" lang="zh-Latn-pinyin">${esc(pinyinLine(z))}</span><span class="en" lang="en">${md(en)}</span></div>${play(id, `Listen to line ${i + 1}`, "sm")}</li>`;
  }).join("\n");
  return { html: `<ol class="dialogue">${items}</ol>`, ids };
}

/** The transcript panel: every line as text (characters, full pinyin, English), for screen readers and review. */
export function transcript(lines, title = "Transcript: characters, pinyin and English") {
  return `<details class="model transcript"><summary>${esc(title)}</summary><div><dl class="tx">${lines.map(([who, z, en]) => {
    const p = person(who);
    return `<dt${p.nameLang !== "en" ? ` lang="${p.nameLang}"` : ""}>${esc(p.name)}</dt><dd><span class="tx-zh" lang="zh-Hans">${zhBare(z)}</span><span class="tx-py" lang="zh-Latn-pinyin">${esc(pinyinLine(z))}</span><span class="tx-en">${md(en)}</span></dd>`;
  }).join("")}</dl></div></details>`;
}

/** Playback speed: normal or slow. "Slow" plays each clip at its voice's rate from audio/tempo.json (F12). */
export function speedButtons() {
  return `<span class="speed" role="group" aria-label="Playback speed"><button type="button" data-rate="1" aria-pressed="true">1×</button><button type="button" data-rate="slow" aria-pressed="false" title="Slower: each voice slowed to about 3.5 syllables a second">Slow</button></span>`;
}
export function player(ids, level, { label = "Play all", zhOff = false, vocab = false } = {}) {
  return `<div class="player" data-player="${ids.join(",")}">
  <button class="btn btn-primary btn-sm" type="button" data-play-all aria-pressed="false">${icon("play")} ${label}</button>
  ${speedButtons()}
  <span class="spacer"></span>
  ${vocab ? "" : `<button class="toggle" type="button" data-toggle-zh aria-pressed="${zhOff ? "false" : "true"}">${icon("text")} Characters</button>
  <button class="toggle" type="button" data-toggle-pyl aria-pressed="false"><span lang="zh-Latn-pinyin">Pīnyīn</span> line</button>`}
  <button class="toggle" type="button" data-toggle-en aria-pressed="${vocab ? "true" : "false"}">${icon("globe")} English</button>
</div>`;
}

// ---------- pitch pictures (port of the Mandarin Tone Trainer's tonePic; plain round-ended lines, no arrowheads) ----------
const SHAPE = { 1: [[0, 5], [1, 5]], 2: [[0, 3], [0.4, 3.1], [1, 5]], 3: [[0, 2], [0.4, -0.3], [1, 4]], "3half": [[0, 2.2], [1, 1]], "3end": [[0, 2], [0.42, 0], [1, 3]], 4: [[0, 5], [1, 1]] };
const LIGHT_AT = { 1: 2, 2: 3, 3: 4, 4: 1, 0: 3 };
export function spokenShapes(tones) {
  if (tones.length === 1) return [tones[0] ? String(tones[0]) : "light3"];
  return tones.map((t, i) => {
    const nx = tones[i + 1], pv = tones[i - 1];
    if (t === 3) return i === tones.length - 1 ? "3end" : nx === 3 ? "2" : "3half";
    if (!t) return "light" + LIGHT_AT[pv ?? 0];
    return String(t);
  });
}
const DESC = { 1: "high and level", 2: "rising", 3: "low, with a dip", "3half": "low", "3end": "low, with a dip", 4: "falling" };
export const spokenDesc = (tones) => spokenShapes(tones).map((s) => DESC[s] || "short and light").join(", then ");
export function tonePic(tones, { guides = true, cls = "" } = {}) {
  const CELL = 100, PAD = 20, TOP = 14, STEP = 18, y = (l) => TOP + (5 - l) * STEP;
  const shapes = spokenShapes(tones), w = CELL * shapes.length;
  let s = `<svg viewBox="0 0 ${w} 100" class="tp${cls ? " " + cls : ""}" role="img" aria-label="Pitch: ${esc(spokenDesc(tones))}">`;
  if (guides) {
    for (let l = 1; l <= 5; l++) s += `<line x1="6" x2="${w - 6}" y1="${y(l)}" y2="${y(l)}" class="tp-guide"/>`;
    for (let i = 1; i < shapes.length; i++) s += `<line x1="${CELL * i}" x2="${CELL * i}" y1="8" y2="92" class="tp-split"/>`;
  }
  shapes.forEach((sh, i) => {
    const said = sh.startsWith("light") ? 0 : Number(sh[0]);
    const x = (f) => i * CELL + PAD + f * (CELL - 2 * PAD);
    s += `<g class="tp-syl t${said || 5}">`;
    if (!said) s += `<circle cx="${x(0.3)}" cy="${y(Number(sh.slice(5)))}" r="8" class="tp-dot"/>`;
    else {
      const p = SHAPE[sh].map(([f, l]) => `${x(f).toFixed(1)},${y(l).toFixed(1)}`);
      s += `<path d="${p.length === 2 ? `M${p[0]} L${p[1]}` : `M${p[0]} Q${p[1]} ${p[2]}`}" class="tp-line"/>`;
    }
    s += "</g>";
  });
  return s + "</svg>";
}
const TONE_NAME = { 1: "1st · high", 2: "2nd · rising", 3: "3rd · low", 4: "4th · falling", 0: "light" };
export function toneOptions(light) {
  return (light ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]).map((t) => `<button class="opt tone-opt t${t || 5}" type="button" data-tone="${t}" aria-label="${t ? "Tone " + t : "Light tone"}: ${TONE_NAME[t].split(" · ")[1] || "light"}"><span class="tone-pic" aria-hidden="true">${tonePic([t], { guides: false })}</span><span class="tone-n" aria-hidden="true">${t || "·"}</span></button>`).join("");
}

// ---------- stroke data for Hanzi Writer (vendored; Make Me a Hanzi data, Arphic Public License) ----------
const HW_DIR = path.join(ROOT, "src", "vendor", "hanzi-writer-data");
export const hwUsed = new Set();
export function hwData(ch) {
  const f = path.join(HW_DIR, `${ch}.json`);
  if (!fs.existsSync(f)) return null;
  hwUsed.add(ch);
  return JSON.parse(fs.readFileSync(f, "utf8"));
}

// ---------- the exercise renderer ----------
const KIND = { choice: "Choose", listen: "Listen and choose", gap: "Type the missing words", order: "Put the words in order", match: "Match", say: "Say it in Chinese", build: "Your own sentences", tone: "Tone ID", pychar: "Pinyin and characters", write: "Write it" };
const ORDERED = /^(yes|no|not mentioned|true|false|对|错|[A-H])$/i;
function mixOptions(it) {
  const o = it.options;
  if (it.fixed || o.length < 3 || o.some((x) => ORDERED.test(plain(x).trim())) || o.every((x) => /^[\d\s:.,¥%–-]+$/.test(plain(x)))) return it;
  let s = [...String(it.q || "") + String(it.text || "") + String(it.zh || "") + o.join("|")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
  const idx = o.map((_, k) => k);
  // mulberry32 steps: the plain LCG put the key in position B about half the time with three options
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return { ...it, options: idx.map((k) => o[k]), answer: idx.indexOf(it.answer), whyWrong: it.whyWrong ? idx.map((k) => it.whyWrong[k]) : it.whyWrong };
}
const fb = () => `<div class="fb" aria-live="polite"></div>`;

// ---------- pictures in HSK-style items (level exams) ----------
// An item's picture, a picture option or a picture in a lettered bank: a lesson or exam scene from art/scenes.json at
// 400/640 px. A scene not rendered yet shows its description in a hatched box (draft builds; a full build refuses it
// through ctx.img, which records the missing id).
export function picture(id, alt, ctx, cls = "") {
  const has = fs.existsSync(path.join(ROOT, "src", "img", `${id}-640.webp`));
  if (!has) { if (ctx.img) ctx.img(id, alt, 1); return `<span class="pic pic-missing${cls ? " " + cls : ""}" role="img" aria-label="${esc(alt)}"><span aria-hidden="true">${esc(alt)}</span></span>`; }
  const w400 = fs.existsSync(path.join(ROOT, "src", "img", `${id}-400.webp`)) ? `../img/${id}-400.webp 400w, ` : "";
  // a level exam has ~40 pictures: they load only as the learner scrolls to them (src/js/60-test.js lazyPics), so
  // the page stays inside the 3G load budget; a browser without JS falls back to the <noscript> copy
  const attrs = `class="pic${cls ? " " + cls : ""}" sizes="(min-width: 700px) 240px, 45vw" width="1344" height="768" alt="${esc(alt)}" decoding="async"`;
  if (ctx.lazyPics) return `<img ${attrs} data-src="../img/${id}-640.webp" data-srcset="${w400}../img/${id}-640.webp 640w"><noscript><img ${attrs} src="../img/${id}-640.webp"></noscript>`;
  return `<img ${attrs.replace('" sizes=', `" src="../img/${id}-640.webp" srcset="${w400}../img/${id}-640.webp 640w" sizes=`)} loading="lazy">`;
}
const picAlt = (ex, ctx, id) => {
  const a = (ex.pictures || ctx.pictures || {})[id];
  if (!a) contentErrors.push(`${ctx.lessonId}: picture ${id} has no alt text (pictures map)`);
  return a || id;
};
const LETTERS = "ABCDEFGH";
/** A lettered bank (HSK parts that match items to pictures or sentences A–F): items answer with a bank index; the
 *  bank's worked example (as on the paper) is shown and is not an option. Returns the items as ordinary choice items. */
function bankItems(ex) {
  const B = ex.bank, ids = B.items.map((_, k) => k).filter((k) => k !== B.example?.answer);
  return ex.items.map((it) => ({ ...it, fixed: true, bankIdx: ids, options: ids.map((k) => LETTERS[k]), answer: ids.indexOf(it.answer), whyWrong: ids.map((k) => (k === it.answer ? null : it.whyWrong[k])) }));
}
function bankHtml(ex, ctx) {
  const B = ex.bank;
  const cell = (x, k) => B.kind === "pic" ? picture(x, picAlt(ex, ctx, x), ctx, "bank-pic") : `<span class="zh" lang="zh-Hans">${zh(x)}</span>`;
  const exm = B.example;
  let exHtml = "";
  if (exm) {
    const said = exm.lines ? exm.lines.map(([w, z]) => { const p = person(w); return `<span class="ex-line"><b${p.nameLang !== "en" ? ` lang="${p.nameLang}"` : ""}>${esc(p.name)}:</b> <span class="zh" lang="zh-Hans">${zh(z)}</span></span>`; }).join("") : `<span class="zh" lang="zh-Hans">${zh(exm.q)}</span>`;
    const ids = exm.lines ? exm.lines.map(([w, z]) => audio(person(w).voice, z)) : [];
    exHtml = `<div class="bank-example"><span class="tag">Example</span>${ids.length ? `<span class="player mini" data-player="${ids.join(",")}"><button class="btn btn-secondary btn-sm" type="button" data-play-all aria-pressed="false" aria-label="Play the example">${icon("play")} Listen</button></span>` : ""}<span class="bank-ex-text">${said}</span> <span class="bank-ex-key">→ <b>${LETTERS[exm.answer]}</b></span></div>`;
  }
  return `<ol class="bank bank-${B.kind}" aria-label="Answers A to ${LETTERS[B.items.length - 1]}">${B.items.map((x, k) => `<li${k === exm?.answer ? ' class="used"' : ""}><span class="bank-key" aria-hidden="true">${LETTERS[k]}</span><span class="visually-hidden">${LETTERS[k]}${k === exm?.answer ? " (used in the example)" : ""}: </span>${cell(x, k)}${k === exm?.answer ? '<span class="tag bank-used-tag" aria-hidden="true">Example</span>' : ""}</li>`).join("")}</ol>${exHtml}`;
}
function cardAttr(it, ctx, fallback) {
  if (!ctx.itemCards) return "";
  const c = it.card || fallback;
  if (!c) return "";
  return ` data-card="${ctx.card(c[0], c[1], ctx.lessonId, "test", c[2] || "SERENA")}"`;
}
const optLabel = (o, lang) => (lang === "zh" ? `<span class="zh" lang="zh-Hans">${zh(o)}</span>` : lang === "py" ? `<span lang="zh-Latn-pinyin">${esc(o)}</span>` : lang === "char" ? `<span class="zh kai-opt" lang="zh-Hans">${zhBare(o)}</span>` : `<span class="opt-t">${md(o)}</span>`);
// the play control of an exam item: the recording (one line or a short dialogue) plays twice, as in the HSK
function twicePlayer(ids, i) {
  return `<span class="player mini" data-player="${ids.concat(ids).join(",")}"><button class="btn btn-secondary btn-sm" type="button" data-play-all aria-pressed="false" aria-label="${typeof i === "string" ? i : `Listen to item ${i + 1}`} (plays twice)">${icon("play")} Listen</button></span>`;
}

function choiceItems(items, { listen = false, cols = false, kind = "choice", twice = false, ex = {} }, ctx) {
  // in an exam (ctx.qbase set by build/test.mjs) items carry the paper's question numbers 1–40
  const qn = (i) => (typeof ctx.qbase === "number" ? ctx.qbase + i + 1 : null);
  const listenLabel = (i) => (qn(i) ? `Play question ${qn(i)}` : `Listen to item ${i + 1}`);
  const numTag = (i) => (qn(i) ? `<span class="q-num">${qn(i)}</span>` : "");
  return `<ol class="items">${items.map((it, i) => {
    let prompt = "";
    const pic = it.pic ? `<div class="q-pic">${picture(it.pic, picAlt(ex, ctx, it.pic), ctx)}</div>` : "";
    if (listen && it.lines) {
      // a short dialogue (HSK listening parts 3 and 4): every line voiced by its speaker, played twice
      const ids = it.lines.map(([w, z]) => audio(person(w).voice, z));
      prompt = `${pic}<div class="q">${numTag(i)}${twicePlayer(ids, listenLabel(i))}<span>${it.q ? md(it.q) : "Listen and choose."}</span></div>
<details class="model transcript"><summary>Transcript</summary><div>${it.lines.map(([w, z]) => `<p class="tx-line"><b${person(w).nameLang !== "en" ? ` lang="${person(w).nameLang}"` : ""}>${esc(person(w).name)}:</b> <span class="zh zl" lang="zh-Hans">${zh(z)}</span></p>`).join("")}</div></details>`;
    } else if (listen) {
      const p = person(it.who);
      const id = audio(p.voice, it.text);
      prompt = `${pic}<div class="q">${numTag(i)}${twice ? twicePlayer([id], listenLabel(i)) : play(id, listenLabel(i))}<span>${it.q ? md(it.q) : "Listen and choose."}</span></div>
<details class="model transcript"><summary>Transcript</summary><div><p class="tx-line"${twice ? "" : ' style="margin:0"'}><b${p.nameLang !== "en" ? ` lang="${p.nameLang}"` : ""}>${esc(p.name)}:</b> <span class="zh zl" lang="zh-Hans">${zh(it.text)}</span></p></div></details>`;   // the name and its colon in one inline label (Audit 04 C6: a lone ":" on its own line)
    } else if (kind === "pychar") {
      prompt = it.show === "zh"
        ? `<div class="q pc-q"><span class="pc-big kai" lang="zh-Hans">${zhBare(it.zh)}</span><span>${it.q ? md(it.q) : "Which pinyin?"}</span></div>`
        : `<div class="q pc-q"><span class="pc-big" lang="zh-Latn-pinyin">${esc(it.py || lowerFirst(pinyinLine(it.zh).replace(/[.?!]$/, ""), it.zh))}</span>${it.audio !== false ? play(audio("SERENA", it.zh, "word"), `Listen to item ${i + 1}`) : ""}<span>${it.q ? md(it.q) : "Which characters?"}</span></div>`;
    } else {
      const fill = it.bankIdx ? ex.bank.items[it.bankIdx[it.answer]] : it.options[it.answer];
      prompt = `${pic}<div class="q">${numTag(i)}${it.audio ? play(audio(person(it.audio).voice, it.q), listenLabel(i)) : ""}<span${it.zhq ? ' class="zh" lang="zh-Hans"' : ""}>${it.zhq ? zh(fillBlanks(it.q, [fill])) : md(it.q)}</span></div>`;
    }
    const olang = kind === "pychar" ? (it.show === "zh" ? "py" : "char") : it.lang || (listen ? "zh" : "en");
    const opts = it.options.map((o, k) => {
      // a bank letter keeps its own letter (the bank's example is not an option, so C may be the second button)
      if (it.bankIdx) { const b = ex.bank.items[it.bankIdx[k]]; return `<button class="opt opt-letter" type="button" data-opt="${k}"><span class="key" aria-hidden="true">${o}</span>${ex.bank.kind === "pic" ? `<span class="visually-hidden">${o}: ${esc(picAlt(ex, ctx, b))}</span>` : `<span class="visually-hidden">${o}: </span><span class="visually-hidden" lang="zh-Hans">${zhBare(b)}</span>`}</button>`; }
      if (olang === "pic") return `<button class="opt opt-pic" type="button" data-opt="${k}"><span class="key" aria-hidden="true">${LETTERS[k]}</span>${picture(o, picAlt(ex, ctx, o), ctx)}</button>`;
      return `<button class="opt" type="button" data-opt="${k}"><span class="key" aria-hidden="true">${LETTERS[k]}</span>${optLabel(o, olang)}</button>`;
    }).join("");
    const ref = it.ref ? ` data-ref="${[].concat(it.ref).join(",")}"` : "";
    const fallback = listen ? [it.text || (it.lines || []).map(([, z]) => z).slice(0, 1)[0], it.en || plain(it.options[it.answer])] : null;
    return `<li class="item" data-i="${i}"${ref}${cardAttr(it, ctx, fallback)}>${prompt}<div class="options${cols || olang === "char" || olang === "py" || olang === "pic" ? " cols" : ""}${olang === "pic" ? " pics" : ""}${it.bankIdx ? " letters" : ""}" role="group" aria-label="${qn(i) ? `Question ${qn(i)}: answers` : "Answers"}">${opts}</div>${fb()}</li>`;
  }).join("")}</ol>`;
}

// a character's meaning as its lesson card gives it (the first card that teaches it)
let MEANINGS = null;
// A character to write, as the engine reads it alone; a polyphone it can't settle (还 hái/huán, 得) takes the reading
// on its character card, and is voiced as {字|reading}.
function writePy(c, ctx) {
  const P = zhProblems(), n = P.length, s = syllables(c)[0];
  if (P.length === n) return { py: s, say: c };
  P.length = n;
  let py = "";
  for (const L of Object.values(ctx.lessons || {})) for (const k of L?.chars?.cards || []) if (!py && k.ch === c && k.py) py = k.py;
  return py ? { py, say: `{${c}|${py}}` } : { py: s, say: c };
}
function charMeanings(ctx) {
  if (MEANINGS) return MEANINGS;
  MEANINGS = new Map();
  for (const L of Object.values(ctx.lessons || {})) for (const c of L?.chars?.cards || []) if (c.mean && !MEANINGS.has(c.ch)) MEANINGS.set(c.ch, c.mean);
  return MEANINGS;
}

export function exercise(ex, ctx, { number = true } = {}) {
  const n = ++exCounter;
  const where = `${ctx.lessonId} «${plain(ex.title)}»`;
  const data = { type: ex.type, items: [] };
  let body = "";
  if (ex.type === "choice" || ex.type === "listen" || ex.type === "pychar") {
    const src = ex.bank ? bankItems(ex) : ex.items;
    const nb = balance.length;
    src.forEach((it, i) => checkChoice(it, `${where} item ${i + 1}`));
    if (ex.lang === "pic") balance.length = nb;   // picture options have no length to balance
    const items = src.map(mixOptions).map((it) => ({ lang: ex.lang, ...it }));
    body = (ex.intro ? `<p class="ex-intro">${md(ex.intro)}</p>` : "") + (ex.bank ? bankHtml(ex, ctx) : "") + choiceItems(items, { listen: ex.type === "listen", cols: ex.cols, kind: ex.type, twice: ex.twice, ex }, ctx);
    const olang = (it) => (ex.type === "pychar" ? (it.show === "zh" ? "py" : "zh") : it.bankIdx ? (ex.bank.kind === "pic" ? "en" : "zh") : it.lang === "pic" ? "en" : it.lang || (ex.type === "listen" ? "zh" : "en"));
    const optText = (it, o, k) => it.bankIdx ? (ex.bank.kind === "pic" ? `${o}: ${plain(picAlt(ex, ctx, ex.bank.items[it.bankIdx[k]]))}` : `${o} ${plainZh(ex.bank.items[it.bankIdx[k]])}`) : it.lang === "pic" ? plain(picAlt(ex, ctx, o)) : plain(plainZh(o));
    data.items = items.map((it) => ({ answer: it.answer, why: md(it.why || ""), whyWrong: it.whyWrong.map((w) => md(w || "")), options: it.options.map((o, k) => optText(it, o, k)), lang: olang(it) }));
    if (ex.type === "pychar") data.type = "choice";
    if (ex.type === "listen") data.type = "choice";
  } else if (ex.type === "gap") {
    body = `<ol class="items">${ex.items.map((it, i) => {
      let g = 0;
      const nG = it.text.split("___").length - 1;
      const ans = nG === 1 && !Array.isArray(it.answers[0]) ? [it.answers] : it.answers.map((a) => [].concat(a));
      const parts = fillBlanks(it.text, ans.map((a) => a[0])).split("___");
      const line = parts.map((p, k) => k < parts.length - 1 ? `${zh(p)}<input class="gap" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="zh-Hans" data-g="${g}" aria-label="Gap ${++g} of ${parts.length - 1}${it.en ? ": " + esc(plain(it.en)) : ""}" style="width:${Math.max(2, Math.max(...ans[k].map((x) => [...plainZh(x)].length))) * 1.3 + 1.6}em">` : zh(p)).join("");
      const lis = it.listen ? `<div class="q">${play(audio(person(it.listen.who).voice, it.listen.text), `Listen to item ${i + 1}`)}<span>Listen and write.</span></div><details class="model transcript"><summary>Transcript</summary><div><p class="zh zl" lang="zh-Hans" style="margin:0">${zh(it.listen.text)}</p></div></details>` : "";
      const full = it.text.replace(/___/g, (() => { let k = 0; return () => ans[k++][0]; })());
      return `<li class="item" data-i="${i}"${cardAttr(it, ctx, it.en ? [full, it.en] : null)}>${lis}<div class="gapline zh" lang="zh-Hans">${line}</div>${it.en ? `<div class="hint" lang="en">${md(it.en)}</div>` : ""}${fb()}</li>`;
    }).join("")}</ol>${ex.pinyin ? `<p class="small muted">Type characters, or pinyin with tone marks or numbers (<span lang="zh-Latn-pinyin">${esc(ex.example || "xìng")}</span> or <span lang="zh-Latn-pinyin">${esc(markToNum(ex.example || "xìng"))}</span>).</p>` : `<p class="small muted">Type in characters with your pinyin keyboard.</p>`}`;
    data.items = ex.items.map((it) => {
      const nGaps = it.text.split("___").length - 1;
      const answers = nGaps === 1 && !Array.isArray(it.answers[0]) ? [it.answers] : it.answers.map((a) => [].concat(a));
      return { answers: answers.map((a) => a.map(plainZh)), py: ex.pinyin ? answers.map((a) => a.map((x) => pinyinLine(x))) : null, why: md(it.why || ""), text: plainZh(it.text) };
    });
  } else if (ex.type === "order") {
    body = `<ol class="items">${ex.items.map((it, i) => {
      const tiles = it.tiles.concat(it.extra || []);
      const mixed = shuffle(tiles.map((t, k) => [t, k]), it.tiles.join("") + n);
      return `<li class="item" data-i="${i}"${cardAttr({ card: it.card || [it.tiles.join("") + (it.end || ""), it.en || ""] }, ctx)}>${it.en ? `<div class="q"><span>${md(it.en)}</span></div>` : ""}
<div class="answer-tiles" data-answer aria-label="Your sentence" role="group"></div>${it.end ? `<span class="tile-end zh" lang="zh-Hans">${esc(it.end)}</span>` : ""}
<div class="tiles" data-pool role="group" aria-label="Words">${mixed.map(([t]) => `<button class="tile" type="button" data-t="${esc(plainZh(t))}"><span class="zh" lang="zh-Hans">${zh(t)}</span></button>`).join("")}</div>${fb()}</li>`;
    }).join("")}</ol>`;
    data.items = ex.items.map((it) => ({ answer: it.tiles.map(plainZh), alt: (it.alt || []).map((a) => a.map(plainZh)), full: plainZh(it.tiles.join("") + (it.end || "")), why: md(it.why || "") }));
  } else if (ex.type === "match") {
    const right = shuffle(ex.pairs.map((p, i) => ({ t: p[1], i })), "m" + n + ctx.lessonId);
    body = `<div class="match" data-match><span class="col-title">Chinese</span><span class="col-title">English</span>
${ex.pairs.map((p, k) => `<button class="mbtn" type="button" data-side="L" data-id="${k}" style="grid-column:1;grid-row:${k + 2}"><span class="zh" lang="zh-Hans">${zh(p[0])}</span></button><button class="mbtn" type="button" data-side="R" data-id="${right[k].i}" style="grid-column:2;grid-row:${k + 2}">${md(right[k].t)}</button>`).join("\n")}
</div>${fb()}`;
    data.items = ex.pairs.map((p) => ({ zh: plainZh(p[0]), py: pinyinLine(p[0]), en: plain(p[1]) }));
  } else if (ex.type === "say") {
    body = `<ol class="items">${ex.items.map((it, i) => {
      const acc = [].concat(it.zh);
      const p = person(it.who || "LEAH");
      const id = audio(p.voice, acc[0]);
      const cardId = ctx.card(acc[0], it.en, ctx.lessonId, "phrase", p.voice);
      return `<li class="item say" data-i="${i}" data-card="${cardId}"><div class="prompt-en">${md(it.en)}</div>
<div class="btn-row"><button class="btn btn-secondary btn-sm mic" type="button" data-mic hidden>${icon("mic")} Say it</button>
<input type="text" lang="zh-Hans" autocomplete="off" spellcheck="false" aria-label="Type it in Chinese: ${esc(plain(it.en))}" placeholder="…or type it" style="flex:1;min-width:10ch">
<button class="btn btn-ghost btn-sm" type="button" data-check-say>Check</button></div>
<div class="heard" aria-live="polite"></div>
<div class="answer" hidden><div class="ex">${play(id, "Listen to the answer")}<span><span class="zh zl" lang="zh-Hans">${zh(acc[0])}</span><span class="pyl show" lang="zh-Latn-pinyin">${esc(pinyinLine(acc[0]))}</span></span></div>${it.note ? `<p class="small muted" style="margin:6px 0 0">${md(it.note)}</p>` : ""}</div>
<button class="btn btn-ghost btn-sm" type="button" data-reveal>Show answer</button>${fb()}</li>`;
    }).join("")}</ol><p class="small muted say-note" data-say-note>Where your browser supports it, <i>Say it</i> listens in Chinese and writes what it heard in the box, so you can correct it.</p>`;
    data.items = ex.items.map((it) => ({ zh: [].concat(it.zh).map(plainZh), py: [].concat(it.zh).map((x) => pinyinLine(x)) }));
  } else if (ex.type === "build") {
    const key = `build-${ctx.lessonId}-${n}`;
    body = `<div class="build">${ex.task ? `<p>${md(ex.task)}</p>` : ""}
<label class="field" for="${key}">Your answer</label><textarea id="${key}" lang="zh-Hans" data-save="${key}" data-count="zh" rows="4"></textarea><div class="wordcount" data-wc aria-live="polite"></div>
<details class="model"><summary>Show a model answer</summary><div>${ex.model.map((m) => `<p class="zh zl" lang="zh-Hans" style="margin:0 0 6px">${zh(m)}</p>`).join("")}</div></details>
<p style="margin:var(--s4) 0 0;font-weight:700">Check your answer:</p><ul class="checklist">${ex.checklist.map((c, k) => `<li><label><input type="checkbox" data-save="${key}-c${k}"> <span>${md(c)}</span></label></li>`).join("")}</ul></div>`;
  } else if (ex.type === "tone") {
    body = `<ol class="items">${ex.items.map((it, i) => {
      const id = audio(it.who ? person(it.who).voice : "SERENA", it.zh, "word");
      const cs = toneUnits(it.zh);
      const rows = cs.map((c, k) => `<div class="tone-row" data-row="${k}"${k ? " data-wait" : ""}><span class="tone-row-label">${cs.length > 1 ? `Syllable ${k + 1}` : "Tone"}</span><div class="options tone-opts" role="group" aria-label="${cs.length > 1 ? `Tone of syllable ${k + 1}` : "Tone"}">${toneOptions(k > 0)}</div></div>`).join("");
      return `<li class="item tone-item" data-i="${i}"${cardAttr(it, ctx, [it.zh, it.en || ""])}><div class="q">${play(id, `Listen to item ${i + 1}`)}<span>${it.q ? md(it.q) : "Listen. Which tone does each syllable have?"}</span></div>${rows}<div class="tone-reveal" hidden><span class="zh" lang="zh-Hans">${zh(it.zh)}</span> <span class="tf-mini" aria-hidden="true">${tonePic(toneUnits(it.zh).map(toneOf), { guides: false })}</span></div>${fb()}</li>`;
    }).join("")}</ol>`;
    data.items = ex.items.map((it) => {
      const sy = toneUnits(it.zh), tones = sy.map(toneOf);
      return { zh: plainZh(it.zh), py: sy, tones, acc: tones.map((t, k) => (t === 3 && tones[k + 1] === 3 ? [3, 2] : [t])), desc: spokenDesc(tones) };
    });
  } else if (ex.type === "write" && ex.memory) {
    // Tests (build/test.mjs sets memory): written from memory for real (Audit 02 §5). The card prompts with the
    // pinyin, the meaning and the sound only; the character and its stroke count appear, and Watch/Trace are
    // offered, only after the learner has written it or pressed "Show me".
    const meanOf = charMeanings(ctx);
    body = `<div class="write-grid">${ex.chars.map((c) => {
      const hw = hwData(c), wp = writePy(c, ctx), sy = wp.py, mean = meanOf.get(c) || (wordEntry(c)?.en || "").split(/[;,]/)[0];
      const label = `${sy}, ${plain(mean)}`;
      return `<div class="write-card write-memory" id="write-${esc(c)}" data-write="${esc(c)}" data-memory${hw ? "" : " data-nohw"}><div class="write-head"><span class="write-prompt">${play(audio("SERENA", wp.say, "word"), `Listen: ${label}`)}<span class="py" lang="zh-Latn-pinyin"><span class="${tclass(sy)}">${esc(sy)}</span></span> <span class="en" lang="en">${md(mean)}</span></span></div>
<div class="write-head write-answer" data-reveal hidden><span class="kai write-model" lang="zh-Hans">${zhBare(c)}</span>${hw ? `<span class="small muted">${hw.strokes.length} stroke${hw.strokes.length === 1 ? "" : "s"}</span>` : ""}</div>
<div class="write-pad" data-pad role="img" aria-label="Writing area for ${esc(label)}"></div>
<div class="btn-row write-btns"><button class="btn btn-primary btn-sm" type="button" data-wmode="memory">${icon("pen")} Write it</button><button class="btn btn-ghost btn-sm" type="button" data-wmode="show">Show me</button><button class="btn btn-secondary btn-sm" type="button" data-wmode="anim" data-after hidden>${icon("brush")} Watch</button><button class="btn btn-secondary btn-sm" type="button" data-wmode="trace" data-after hidden>Trace</button></div>
<p class="small write-status" aria-live="polite" data-wstatus></p></div>`;
    }).join("")}</div><p class="small muted write-fallback" data-write-fallback hidden>Writing practice needs a touch screen, a mouse or a pen. If it doesn't work here, write each character on paper from memory, then press <i>Show me</i> to check it.</p>`;
    data.items = ex.chars.map((c) => ({ ch: c }));
  } else if (ex.type === "write") {
    body = `<div class="write-grid">${ex.chars.map((c) => {
      const hw = hwData(c), wpy = writePy(c, ctx).py;
      return `<div class="write-card" id="write-${esc(c)}" data-write="${esc(c)}"${hw ? "" : " data-nohw"}><div class="write-head"><span class="kai write-model" lang="zh-Hans">${zhBare(c)}</span><span class="py" lang="zh-Latn-pinyin"><span class="${tclass(wpy)}">${esc(wpy)}</span></span>${hw ? `<span class="small muted">${hw.strokes.length} stroke${hw.strokes.length === 1 ? "" : "s"}</span>` : ""}</div>
<div class="write-pad" data-pad role="img" aria-label="Writing area for ${esc(c)}"></div>
<div class="btn-row write-btns"><button class="btn btn-secondary btn-sm" type="button" data-wmode="anim">${icon("brush")} Watch</button><button class="btn btn-secondary btn-sm" type="button" data-wmode="trace">Trace</button><button class="btn btn-primary btn-sm" type="button" data-wmode="memory">From memory</button></div>
<p class="small write-status" aria-live="polite" data-wstatus></p></div>`;
    }).join("")}</div><p class="small muted write-fallback" data-write-fallback hidden>Writing practice needs a touch screen, a mouse or a pen. If it doesn't work here, copy each character on paper, stroke by stroke, while you watch the animation.</p>`;
    data.items = ex.chars.map((c) => ({ ch: c }));
  } else throw new Error(`unknown exercise type ${ex.type} in ${where}`);
  exData.push(data);
  const checkBtn = ["gap", "order"].includes(ex.type) ? `<button class="btn btn-primary btn-sm" type="button" data-check>${icon("check")} Check</button>` : "";
  const actions = ex.type === "build" || ex.type === "write" ? "" : `<div class="ex-actions">${checkBtn}<button class="btn btn-ghost btn-sm" type="button" data-retry hidden>${icon("repeat")} Try again</button><span class="ex-score" aria-live="polite"></span></div>`;
  return `<section class="exercise" data-ex="${exData.length - 1}" data-type="${data.type}" aria-labelledby="ex${n}-t">
<header>${number ? `<span class="exnum" aria-hidden="true">${++shown}</span>` : ""}<h3 id="ex${n}-t"><span class="kind"${plain(ex.title).toLowerCase().startsWith(KIND[ex.type].toLowerCase()) ? ' aria-hidden="true"' : ""}>${KIND[ex.type]}</span><span class="visually-hidden">: </span>${md(ex.title)}</h3></header>
${body}${actions}</section>`;
}

// The syllables a tone item asks about: 儿化 儿 is not a syllable ("The -r joins the syllable: one beat, not two"), so
// 哪儿 is one row, nǎr = 3, not nǎ + a light r (Audit 04 E4)
export function toneUnits(text) {
  const out = [];
  for (const s of syllables(text)) if (/^r$/i.test(s) && out.length) out[out.length - 1] += "r"; else out.push(s);
  return out;
}
// a word prompt is lowercase ("nǐ hǎo"), unless its first word is a proper noun, which keeps its capital
// ("Zhōngguó", "Hànyǔ", "Lǐ Yǎ"; Audit 04 E9)
function lowerFirst(s, zhText) {
  if (!s) return s;
  const src = String(zhText ?? "").replace(/\{\{([^|{}]+)\|[^{}]+\}\}/g, "$1").replace(/\(\((.+?)\)\)/g, "$1").replace(/<<(.+?)>>/g, "$1").replace(/\*\*|\^\^/g, "");
  let first = null;
  try { first = annotate(src).find((t) => t.zh); } catch { /* the line itself reports it */ }
  return first && /^\p{Lu}/u.test(first.py) ? s : s[0].toLowerCase() + s.slice(1);
}
