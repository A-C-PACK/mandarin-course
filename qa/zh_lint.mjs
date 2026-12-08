// npm run lint: mechanical checks on every string in content/ (and the English in build/ and src/js/).
// It catches what a tired proofreader misses; it doesn't replace reading the Chinese.
//  - Chinese uses full-width punctuation: no half-width , . ? ! : ; next to characters, no spaces between characters
//  - no traditional-only characters (CC-CEDICT traditional forms that are never simplified forms)
//  - every Chinese string gets pinyin: the build's engine (build/zh.mjs) must segment and read it with no
//    unknown or ambiguous characters
//  - Chinese inside an English string must be marked [[…]] (language of parts)
//  - author-written pinyin <<…>> follows the 一/不 display policy (bù/yī before a 4th tone → bú/yí)
//  - US English: British spellings and words from the Spanish course's list
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { pathToFileURL } from "node:url";
import { zh, zhProblems, plainZh } from "../build/zh.mjs";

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

function checkZh(s, w) {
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

function walk(o, f, key = "", pathk = "") {
  if (typeof o === "string") {
    if (!o.trim()) return;
    if (HAN.test(o) && !isEnglish(o)) checkZh(o, where(f, pathk));
    else checkEn(o, where(f, pathk));
    return;
  }
  if (Array.isArray(o)) {
    // dialogue lines [WHO, zh, en]
    if (o.length === 3 && typeof o[0] === "string" && /^[A-Z_]+(\/|$)/.test(o[0]) && typeof o[1] === "string") { checkZh(o[1], where(f, pathk)); checkEn(o[2], where(f, pathk)); return; }
    return o.forEach((x, i) => walk(x, f, key, `${pathk}[${i}]`));
  }
  if (o && typeof o === "object") for (const k in o) if (!SKIP_KEYS.has(k)) walk(o[k], f, k, pathk ? `${pathk}.${k}` : k);
}

for (const f of files) {
  const mod = await import(pathToFileURL(f).href);
  walk(mod.default ?? mod.course, f);
}

// US English (the Spanish course's list, which audits 03 and 05 built up)
const UK = /\b(neighbour\w*|colour\w*|favourite\w*|practis(e|ed|es|ing)|travell\w*|cancell(ed|ing)|centre|metres?|theatre|programme|organis\w*|realis(e|ed|es|ing)|apologis\w*|recognis\w*|licence|learnt|whilst|at (the )?weekends?|mobile phone|holiday maker|home town|trousers|public transport(?!ation)|(ask for|pay|bring|split) the bill|timetables?|fill in (this|the|a)( \w+)? form|has got|have got|towards|football|car park|rubbish|lorry|petrol|post ?code|mum|flat(mate)?s?(?= in| on| above| across)|ground floor|queue|grey|analys(e|ed|es|ing)|enrol\b|tyres?|aeroplane|maths)\b/i;
const OFFICIAL = /World Heritage Centre|Historic Centre of [A-Z][\w ]+|Arphic Public License|licen[cs]e\.txt|LICENSE[\w.-]*|Open Font License/g;
const code = ["build", "src/js"].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((x) => path.join(ROOT, d, x)).filter((x) => /\.(m?js)$/.test(x) && !/pinyin\.mjs$/.test(x)));
for (const f of [...files, ...code]) {
  fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const m = line.replace(OFFICIAL, "").replace(/\[\[.*?\]\]|<<.*?>>/g, "").replace(/\bqueue\b(?= = |\.|\[|\)|;|,)/g, "").match(UK);
    if (m) issues.push(`${path.relative(ROOT, f)}:${i + 1} British spelling "${m[0]}" (use US English)`);
  });
}

console.log(issues.length ? issues.join("\n") : "no issues");
console.log(`\n${issues.length} issues in ${files.length} content files (traditional-only list: ${TRAD.size} characters)`);
process.exit(issues.length ? 1 : 0);
