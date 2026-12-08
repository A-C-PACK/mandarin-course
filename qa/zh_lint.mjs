// npm run lint: mechanical checks on every string in content/ (and the English in build/ and src/js/).
// It catches what a tired proofreader misses; it doesn't replace reading the Chinese.
//  - Chinese uses full-width punctuation: no half-width , . ? ! : ; next to characters, no spaces between characters
//  - no traditional-only characters (CC-CEDICT traditional forms that are never simplified forms)
//  - every Chinese string gets pinyin: the build's engine (build/zh.mjs) must segment and read it with no
//    unknown or ambiguous characters
//  - Chinese inside an English string must be marked [[…]] (language of parts)
//  - author-written pinyin <<…>> follows the 一/不 display policy (bù/yī before a 4th tone → bú/yí)
//  - pinyin is written by word (GB/T 16159, DESIGN §4): a lexicon word written as one pinyin word (huānyíng,
//    wǎn'ān, nǎr) must never appear spelled syllable by syllable ("huān yíng") in a {字|pīnyīn} override, a
//    [[字]] <<pīnyīn>> pair, the tone gym (content/tonegym), or the built site's tooltips, gym and 复习 deck
//  - a character card's sound part is sourced: a content sound note has soundSrc, and every built "Sound part"
//    row passes build/lesson.mjs soundPartOK (Audit 04 E5–E7)
//  - US English: British spellings and words from the Spanish course's list
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { zh, zhProblems, plainZh, lexicon, splitPinyin } from "../build/zh.mjs";
import * as PY from "../build/pinyin.mjs";
import { soundPartOK } from "../build/lesson.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const files = [];
for (const d of ["lessons", "tests"]) {
  const dir = path.join(ROOT, "content", d);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith(".js")) files.push(path.join(dir, f));
}
for (const f of ["course.js", "patterns.js", "tonegym/sandhi.js"]) if (fs.existsSync(path.join(ROOT, "content", f))) files.push(path.join(ROOT, "content", f));

// traditional-only characters
const TRAD = new Set();
{
  const gz = path.join(ROOT, "data", "raw", "cedict", "cedict.txt.gz");
  if (fs.existsSync(gz)) {
    const simp = new Set(), trad = new Set();
    for (const line of zlib.gunzipSync(fs.readFileSync(gz)).toString("utf8").split("\n")) {
      if (line.startsWith("#")) continue;
      const m = line.match(/^(\S+) (\S+) /);
      if (!m) continue;
      const [t, s] = [[...m[1]], [...m[2]]];
      if (t.length !== s.length) continue;
      t.forEach((c, i) => { if (c !== s[i]) trad.add(c); });
      s.forEach((c) => simp.add(c));
    }
    for (const c of trad) if (!simp.has(c)) TRAD.add(c);
  } else console.log("note: data/raw/cedict/cedict.txt.gz not found; traditional-character check skipped");
}

const HAN = /\p{Script=Han}/u;
const issues = [];
const where = (f, k) => `${path.relative(ROOT, f)} ${k}`;
const EN_KEYS = new Set(["en", "q", "why", "title", "body", "watch", "task", "situation", "intro", "register", "alt", "mean", "memory", "checklist", "selfCheck", "you", "steps", "sources", "elsewhere", "caption", "group", "en", "modelEn", "label", "cando", "blurb", "place", "subtitle", "drillLabel", "checkTitle", "summary", "grammar", "vocab", "culture", "name"]);
const SKIP_KEYS = new Set(["ai", "time", "image", "teaches", "scales", "cd", "id", "lesson", "group_", "who", "audio"]);

// ---- pinyin by word (Audit 02 E1, E2, E4)
const toneless = (p) => p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[’]/g, "'");
const LEXW = lexicon().words;
// a lexicon word written as one pinyin word → its syllables spaced, e.g. 欢迎 → "huān yíng"
function spacedForm(word) {
  const e = LEXW.get(word);
  const n = [...word].length;
  if (!e || n < 2 || /[\s-]/.test(e.py)) return null;
  const sy = splitPinyin(e.py, n) || (word.endsWith("儿") ? splitPinyin(e.py, n, { lastR: true }) : null);
  return sy && sy.length > 1 ? sy.join(" ") : null;
}
// lone <<pīnyīn>> with no characters beside it: tone-exact spaced forms of the course's own words
const SPACED = new Map();
for (const [w, e] of LEXW) if (e.src !== "cedict") { const f = spacedForm(w); if (f) SPACED.set(f.toLowerCase(), w); }
const boundary = (hay, needle) => new RegExp(`(^|[\\s'(“"-])${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[\\s'.,;:!?)”"-])`, "u").test(hay);
function checkWordPy(z, p, w) {
  const text = plainZh(String(z)).replace(/[^\p{Script=Han}]/gu, "");
  if (!text || !p) return;
  let toks;
  try { toks = PY.annotate(text); } catch { return; }
  const hay = toneless(p);
  for (const t of toks) {
    if (!t.zh || [...t.text].length < 2) continue;
    if (/\s/.test(t.py)) continue;   // the engine itself writes it as two words here (早点 + verb: zǎo diǎn xiūxi)
    const f = spacedForm(t.text);
    // a name that happens to be a word too (高峰 Gāo Fēng, not gāofēng "peak") is written as a name
    const at = f ? hay.indexOf(toneless(f)) : -1;
    if (at >= 0 && /\p{Lu}/u.test(p.normalize("NFC")[at]) && !/^\p{Lu}/u.test(LEXW.get(t.text).py)) continue;
    if (f && boundary(hay, toneless(f))) issues.push(`${w}: «${z}» is written «${p}»: ${t.text} is one pinyin word, ${LEXW.get(t.text).py} (GB/T 16159, DESIGN §4)`);
  }
  if (/第/.test(text) && /(^|\s)di (yi|er|san|si|wu|liu|qi|ba|jiu|shi)\b/.test(hay)) issues.push(`${w}: «${z}» is written «${p}»: 第 + number takes a hyphen (dì-yī)`);
}
function checkLonePy(p, w) {
  const low = p.normalize("NFC").toLowerCase();
  for (const [f, word] of SPACED) if (low.includes(" ") && low.includes(f) && boundary(low, f)) issues.push(`${w}: <<${p}>> spells ${word} syllable by syllable; write ${LEXW.get(word).py}`);
}

function checkZh(s, w) {
  for (const m of String(s).matchAll(/(?<!\{)\{([^|{}]+)\|([^{}]+)\}(?!\})/g)) checkWordPy(m[1], m[2], w);
  const t = plainZh(s).replace(/\(\((.+?)\)\)/g, "").replace(/<<(.+?)>>/g, "");
  if (/\p{Script=Han}\s*[,.?!:;](?!\d)/u.test(t) || /[,?!:;]\s*\p{Script=Han}/u.test(t)) issues.push(`${w}: half-width punctuation in Chinese «${s}»`);
  if (/\p{Script=Han} +\p{Script=Han}/u.test(t)) issues.push(`${w}: space between characters «${s}»`);
  for (const c of t) if (TRAD.has(c)) issues.push(`${w}: traditional character ${c} «${s}»`);
  const before = zhProblems().length;
  zh(s);
  for (const p of zhProblems().slice(before)) issues.push(`${w}: pinyin: ${p}`);
}
function checkEn(s, w) {
  const outside = s.replace(/\[\[.*?\]\]/g, " ").replace(/<<.*?>>/g, " ");
  if (HAN.test(outside)) issues.push(`${w}: Chinese inside English without [[…]] «${s.slice(0, 120)}»`);
  for (const m of s.matchAll(/\[\[([=#]?)(.+?)\]\]/g)) if (m[1] !== "#") checkZh(m[2], w);   // [[#…]]: traditional forms, labeled as such
  for (const m of s.matchAll(/<<(.+?)>>/g)) checkPy(m[1], w);
  const paired = new Set();
  for (const m of s.matchAll(/\[\[[=#]?([^\]]+?)\]\]\s*<<([^>]+?)>>/g)) { checkWordPy(m[1], m[2], w); paired.add(m[2]); }
  for (const m of s.matchAll(/<<(.+?)>>/g)) if (!paired.has(m[1])) checkLonePy(m[1], w);
}
function checkPy(p, w) {
  const sy = p.split(/[\s'-]+/);
  const T4 = /[àèìòùǜ]/;
  sy.forEach((x, i) => {
    const nx = sy[i + 1];
    if (!nx) return;
    if (/^bù$/i.test(x) && T4.test(nx)) issues.push(`${w}: «${p}»: 不 before a 4th tone is written bú`);
    if (/^yī$/i.test(x) && T4.test(nx)) issues.push(`${w}: «${p}»: 一 before a 4th tone is written yí (unless it's a number)`);
  });
}
function isEnglish(s) { return /[A-Za-z]{2,}/.test(s.replace(/\[\[.*?\]\]|<<.*?>>|\(\(.*?\)\)|\{[^{}]*\}/g, "").replace(/Leah|Fiona|WeChat|ID|HSK|[A-Z]：/g, "")); }

const SOURCED = new Set();   // characters whose card's sound note names its source
function walk(o, f, key = "", pathk = "") {
  if (typeof o === "string") {
    if (!o.trim()) return;
    if ((key === "write" || key === "chars") && [...o].length === 1) return;   // a character to write by hand: a shape, read on its card
    if (HAN.test(o) && !isEnglish(o)) checkZh(o, where(f, pathk));
    else checkEn(o, where(f, pathk));
    return;
  }
  if (Array.isArray(o)) {
    // dialogue lines [WHO, zh, en]
    if (o.length === 3 && typeof o[0] === "string" && /^[A-Z_]+(\/|$)/.test(o[0]) && typeof o[1] === "string") { checkZh(o[1], where(f, pathk)); checkEn(o[2], where(f, pathk)); return; }
    return o.forEach((x, i) => walk(x, f, key, `${pathk}[${i}]`));
  }
  // a character card names its reading (py), so a polyphone alone (还 hái, 得 dé) is checked with that reading
  // a character card's own sound-part note must cite where the analysis comes from (Audit 04 E6/E7)
  if (o && typeof o === "object" && typeof o.ch === "string" && typeof o.sound === "string") {
    if (!o.soundSrc) issues.push(`${where(f, pathk)}: character card ${o.ch}: a sound part note needs soundSrc (the source of the analysis, e.g. 《说文》), or leave it out`);
    else SOURCED.add(o.ch);
  }
  if (o && typeof o === "object" && typeof o.ch === "string" && typeof o.py === "string") { checkZh(`{${o.ch}|${o.py}}`, where(f, `${pathk}.ch`)); for (const k in o) if (k !== "ch" && !SKIP_KEYS.has(k)) walk(o[k], f, k, `${pathk}.${k}`); return; }
  if (o && typeof o === "object") for (const k in o) if (!SKIP_KEYS.has(k)) walk(o[k], f, k, pathk ? `${pathk}.${k}` : k);
}

for (const f of files) {
  const mod = await import(pathToFileURL(f).href);
  walk(mod.default ?? mod.course, f);
}

// the tone gym's word list (content/tonegym/trainer.json): [word, pinyin, English]
const TRAINER = path.join(ROOT, "content", "tonegym", "trainer.json");
if (fs.existsSync(TRAINER)) {
  const tr = JSON.parse(fs.readFileSync(TRAINER, "utf8"));
  for (const [combo, list] of Object.entries(tr.pairs || {})) for (const [z, p] of list) checkWordPy(z, p, `content/tonegym/trainer.json pairs.${combo}`);
}
// the built site (npm run draft or build first): gloss tooltips, the tone gym's words, the 复习 deck
const DIST = path.resolve(ROOT, process.env.SERVE_DIR || "dist");
if (fs.existsSync(path.join(DIST, "assets", "gym.js"))) {
  const pages = [];
  const walkDir = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) walkDir(p); else if (x.name.endsWith(".html")) pages.push(p); } };
  walkDir(DIST);
  const un = (t) => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  let nTips = 0;
  for (const p of pages) for (const m of fs.readFileSync(p, "utf8").matchAll(/<span class="gw" id="[^"]+" lang="zh-Hans">([^<]+)<\/span>(?:(?!<span class="tip").)*<span class="tip"[^>]*><span class="py"[^>]*>([^<]+)<\/span> · /gs)) { nTips++; checkWordPy(un(m[1]), un(m[2]).trim(), `${path.relative(ROOT, p)} tooltip`); }
  const js = (f, v) => { const window = {}; vm.runInNewContext(fs.readFileSync(path.join(DIST, "assets", f), "utf8"), { window }); return window[v]; };
  const G = js("gym.js", "GYM");
  for (const it of [...Object.values(G.pairs).flat(), ...G.sandhi]) checkWordPy(it.w, it.py.map((x, i) => (i ? (it.j ? it.j[i - 1] : " ") : "") + x).join(""), `${path.relative(ROOT, DIST)}/assets/gym.js`);
  for (const c of Object.values(js("deck.js", "DECK"))) if (c.py) checkWordPy(c.z, c.py, `${path.relative(ROOT, DIST)}/assets/deck.js ${c.z}`);
  // every "Sound part" row on a built card is either sourced in content or passes soundPartOK (Dong Chinese marks the
  // part as the sound part, and it still sounds the same or rhymes): no other sound claims (Audit 04 E5–E7)
  let nSound = 0;
  for (const p of pages) for (const m of fs.readFileSync(p, "utf8").matchAll(/<article class="charcard" id="cc-([^"]+)">[\s\S]*?<span class="(t\d)">([^<]+)<\/span>[\s\S]*?<\/article>/g)) {
    if (!m[0].includes("<dt>Sound part</dt>")) continue;
    nSound++;
    if (!SOURCED.has(m[1]) && !soundPartOK(m[1], m[3])) issues.push(`${path.relative(ROOT, p)} card ${m[1]}: a "Sound part" row the sources don't support (build/lesson.mjs soundPartOK)`);
  }
  if (!nTips) issues.push(`${path.relative(ROOT, DIST)}: no gloss tooltips found (has the tooltip markup changed? update qa/zh_lint.mjs)`);
} else console.log(`note: ${path.relative(ROOT, DIST)}/ not built; tooltip, gym and deck pinyin not checked (npm run draft first)`);

// engine regressions (Audit 04): a glossed word keeps its context; 儿化 is one tone syllable; 只 alone is zhī
{
  const rt = (h) => [...h.matchAll(/<rt[^>]*>([\s\S]*?)<\/rt>/g)].map((m) => m[1].replace(/<span class="ps"[\s\S]*?<\/span>/g, "").replace(/<[^>]+>/g, ""));
  const cases = [["猫在我的{{床|bed}}上！", (r) => r.includes("shang！") || r.includes("shang"), "上 after a glossed noun is light (E3)"],
    ["个、只、口", (r) => r.includes("zhī"), "只 cited alone is zhī (E1)"]];
  for (const [z, ok, what] of cases) { const r = rt(zh(z)); if (!ok(r)) issues.push(`engine: ${what}: «${z}» gives ${r.join(" ")}`); }
  const { toneUnits } = await import("../build/exercises.mjs");
  if (toneUnits("哪儿").length !== 1 || toneUnits("儿子").length !== 2) issues.push(`engine: 儿化 must be one tone syllable (哪儿 ${toneUnits("哪儿")}, 儿子 ${toneUnits("儿子")}) (E4)`);
}

// US English (the Spanish course's list, which audits 03 and 05 built up)
const UK = /\b(neighbour\w*|colour\w*|favourite\w*|practis(e|ed|es|ing)|travell\w*|cancell(ed|ing)|centre|metres?|theatre|programme|organis\w*|realis(e|ed|es|ing)|apologis\w*|recognis\w*|licence|learnt|whilst|at (the )?weekends?|mobile phone|holiday maker|home town|trousers|public transport(?!ation)|(ask for|pay|bring|split) the bill|timetables?|fill in (this|the|a)( \w+)? form|has got|have got|towards|football|car park|rubbish|lorry|petrol|post ?code|mum|flat(mate)?s?(?= in| on| above| across)|ground floor|queue|grey|analys(e|ed|es|ing)|enrol\b|tyres?|aeroplane|maths|(the )?other way round|in (square )?brackets|to revise|lift(?="))\b/i;
const OFFICIAL = /World Heritage Centre|Historic Centre of [A-Z][\w ]+|Arphic Public License|licen[cs]e\.txt|LICENSE[\w.-]*|Open Font License/g;
const code = ["build", "src/js"].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((x) => path.join(ROOT, d, x)).filter((x) => /\.(m?js)$/.test(x) && !/pinyin\.mjs$/.test(x)));
for (const f of [...files, ...code, TRAINER]) {
  fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const m = line.replace(OFFICIAL, "").replace(/\[\[.*?\]\]|<<.*?>>/g, "").replace(/\bqueue\b(?= = |\.|\[|\)|;|,)/g, "").match(UK);
    if (m) issues.push(`${path.relative(ROOT, f)}:${i + 1} British spelling "${m[0]}" (use US English)`);
  });
}

console.log(issues.length ? issues.join("\n") : "no issues");
console.log(`\n${issues.length} issues in ${files.length} content files (traditional-only list: ${TRAD.size} characters)`);
process.exit(issues.length ? 1 : 0);
