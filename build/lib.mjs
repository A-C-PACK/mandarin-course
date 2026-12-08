// Shared helpers for the static build: escaping, inline markup in English text, the cast,
// the audio registry, icons. Chinese text goes through build/zh.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { zhs, zhBare, plainZh, pinyinLine, syllables } from "./zh.mjs";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

export function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Inline markup in ENGLISH content strings (instructions, explanations, feedback, culture):
   [[=字]]         Chinese inside English without pinyin (radicals, components, characters being discussed as shapes)
   [[#國語]]       traditional characters, shown as shapes (lang="zh-Hant", no pinyin); the lint allows traditional forms only here
   [[中文]]        Chinese inside English → <span lang="zh-Hans"> with ruby pinyin (all Chinese markup works inside)
   <<pīnyīn>>      pinyin inside English → <span lang="zh-Latn-pinyin">, syllables in tone colors
   _[Title]_       an English title in italics
   **bold**        <b>
   ^^x^^           highlighted form                                                          */
export function md(s) {
  const keep = [];
  const hold = (html) => { keep.push(html); return `\u0001${keep.length - 1}\u0002`; };
  let t = String(s ?? "")
    .replace(/\[\[#(.+?)\]\]/g, (_, x) => hold(`<span class="zh zi trad" lang="zh-Hant">${esc(x)}</span>`))
    .replace(/\[\[=(.+?)\]\]/g, (_, x) => hold(`<span class="zh zi" lang="zh-Hans">${zhBare(x)}</span>`))
    // zi: inline in English, never taller than its line (app.css). An opening bracket right before it and closing
    // punctuation right after it ("…work ([[住在玉林]], [[在公司工作]])") travel with the first and last word, so a
    // line never ends on a lone "(" or starts with ")" or ",", and the pinyin overhangs them (Audit 04 C6)
    .replace(/(\()?\[\[(.+?)\]\]([),;:.!?]+(?=\s|$))?/g, (_, o, x, t) => hold(zhs(x + (t || ""), "zi", o || "")))
    .replace(/<<(.+?)>>/g, (_, x) => hold(pySpan(x)));
  t = esc(t)
    .replace(/_\[(.+?)\]_/g, "<i>$1</i>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\^\^(.+?)\^\^/g, '<b class="hl">$1</b>')
    .replace(/(\d+)–(\d+)/g, '<span class="nobr">$1–$2</span>');   // ranges (steps 6–9, 25–60 characters) never wrap after the dash
  return t.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[+i]);
}
import { tclass } from "./zh.mjs";
export function pySpan(text) {
  return `<span class="py" lang="zh-Latn-pinyin">${String(text).split(/(\s+)/).map((s) => (/\S/.test(s) ? `<span class="${tclass(s)}">${esc(s)}</span>` : s)).join("")}</span>`;
}

/** Plain text of an English content string (aria-labels, titles): Chinese kept as characters. */
export function plain(s) {
  return String(s ?? "").replace(/\[\[#(.+?)\]\]/g, "$1").replace(/\[\[=?(.+?)\]\]/g, (_, x) => plainZh(x)).replace(/<<(.+?)>>/g, "$1")
    .replace(/_\[(.+?)\]_/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\^\^(.+?)\^\^/g, "$1");
}
export function words(s) { return plain(s).split(/\s+/).filter(Boolean).length; }

// ---------- the cast (SYLLABUS §1 story frame; colors in DESIGN §2) ----------
// name: how the label is written (pinyin names carry lang="zh-Latn-pinyin"); zh: the name in characters;
// av: the character in the avatar ring (surname, or 李 for Leah's Chinese name).
export const PEOPLE = {
  LEAH: { name: "Leah", nameLang: "en", zh: "李雅", av: "李", voice: "LEAH" },
  CHEN: { name: "Chén Jìng", nameLang: "zh-Latn-pinyin", zh: "陈静", av: "陈", voice: "CHEN" },
  ZHANG: { name: "Zhāng āyí", nameLang: "zh-Latn-pinyin", zh: "张阿姨", av: "张", voice: "ZHANG" },
  LIU: { name: "Liú Hào", nameLang: "zh-Latn-pinyin", zh: "刘浩", av: "刘", voice: "LIU" },
  ZHOU: { name: "Zhōu Míng", nameLang: "zh-Latn-pinyin", zh: "周明", av: "周", voice: "ZHOU" },
  MA: { name: "Mǎ shīfu", nameLang: "zh-Latn-pinyin", zh: "马师傅", av: "马", voice: "MA" },
  HUANG: { name: "Dr. Huáng", nameLang: "en", zh: "黄医生", av: "黄", voice: "HUANG" },
  NARRATOR: { name: "Narrator", nameLang: "en", zh: "", av: "声", voice: "NARRATOR" },
  SERENA: { name: "Serena", nameLang: "en", zh: "", av: "声", voice: "SERENA" },   // single syllables and words
};
/** Voices for minor roles (VOICES.md): the two "various" voices by sex, the age-band voices
 *  (older woman, older man, young woman) and the dedicated minor characters' voices. */
export const MINOR_VOICES = ["VARIOUS_F", "VARIOUS_M", "OLDER_F", "OLDER_M", "YOUNG_F", "GAO", "DAWEI", "WULIN"];
/** "VARIOUS_F/Barista", "OLDER_F/Zhào āyí/赵" → a minor role voiced by one of MINOR_VOICES. */
export function person(who) {
  if (who.includes("/")) {
    const [voice, name, av] = who.split("/");
    if (!MINOR_VOICES.includes(voice)) throw new Error(`unknown voice ${voice} in ${who}`);
    const nameLang = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(name) ? "zh-Latn-pinyin" : "en";   // "Wáng Fāng" is pinyin
    return { voice, name, nameLang, av: av || "人", key: "OTHER" };
  }
  const p = PEOPLE[who];
  if (!p) throw new Error(`unknown speaker ${who}`);
  return { ...p, key: who };
}

// ---------- audio registry ----------
// Every clip a page needs is registered here; build.mjs writes audio/manifest.json (draft builds).
// Manifest entry: { id, who, text (characters), pinyin (display policy), kind: "line" | "word" | "syllable" }
// — the contract of tools/audio.py (see its docstring and VOICES.md "Manifest").
// A clip counts as recorded only when audio/<id>.mp3 exists AND audio/qa.json has a passing record for it
// whose `key` (sha1 of who|kind|text|pinyin|say) matches the manifest entry, i.e. the text hasn't changed
// since it was recorded; audio/qa_waivers.json may waive a clip by hand, with a reason.
const AUDIO_DIR = path.join(ROOT, "audio");
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, f), "utf8")); } catch { return {}; } };
const QA = readJson("qa.json");
const WAIVED = readJson("qa_waivers.json");
export const audioManifest = new Map();
export const missingAudio = new Set();
export const unchecked = new Set();
const clipKey = (e) => crypto.createHash("sha1").update(["who", "kind", "text", "pinyin", "say"].map((k) => String(e[k] ?? "")).join("|")).digest("hex").slice(0, 12);
export function audio(voice, text, kind = "line") {
  const t = plainZh(text).trim();
  const id = crypto.createHash("sha1").update(voice + "|" + t).digest("hex").slice(0, 12);
  if (!audioManifest.has(id)) {
    let py = pinyinLine(text);
    // a single word or syllable keeps its dictionary case: "mā", "nǐ hǎo", but "Zhōngguó"
    if (kind !== "line") { const s0 = syllables(text)[0] || ""; py = py.replace(/[.?!]$/, ""); if (s0 && s0[0] === s0[0].toLowerCase()) py = py[0].toLowerCase() + py.slice(1); }
    audioManifest.set(id, { id, who: voice, text: t, pinyin: py, kind });
  }
  const rec = QA[id];
  if (!fs.existsSync(path.join(AUDIO_DIR, `${id}.mp3`))) missingAudio.add(id);
  else if (!WAIVED[id] && !(rec && rec.ok && rec.key === clipKey(audioManifest.get(id)))) { missingAudio.add(id); unchecked.add(id); }
  return id;
}
export function duration(id) { const r = QA[id]; return (r && (r.dur || r.seconds || r.duration)) || 0; }
export const isMissing = (id) => missingAudio.has(id);

// ---------- icons (24 px stroke icons, from the Spanish course's set) ----------
const P = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  map: '<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  done: '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 6 4.8"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 1"/><path d="M10 9a2 2 0 0 1 4 0"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  wave: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
  blocks: '<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="8" y="13" width="8" height="7" rx="1.5"/>',
  brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
};
// Each icon is drawn once per page, in a sprite of <symbol>s that writeFile() puts after <body>, and every
// use is a <use> reference: a lesson repeats the play and pause icons ~130 times (Audit 01 §10, page weight).
export function icon(name, extra = "") {
  if (!P[name]) throw new Error(`unknown icon ${name}`);
  return `<svg aria-hidden="true" focusable="false"${extra}><use href="#i-${name}"/></svg>`;
}
function iconSprite(html) {
  const used = [...new Set([...html.matchAll(/<use href="#i-([\w]+)"/g)].map((m) => m[1]))].filter((n) => P[n]);
  if (!used.length) return html;
  const sym = used.map((n) => `<symbol id="i-${n}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</g></symbol>`).join("");
  return html.replace(/<body[^>]*>/, (b) => `${b}<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">${sym}</svg>`);
}

let DRY = false;
export function setDry(v) { DRY = v; }
export const OUT_DIR = () => (process.env.OUT ? path.resolve(process.env.OUT) : path.join(ROOT, "dist"));
export function writeFile(rel, content) {
  if (DRY) return;
  const f = path.join(OUT_DIR(), rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, rel.endsWith(".html") ? iconSprite(content) : content);
}

/** Seeded shuffle (same input → same order on every build). */
export function shuffle(arr, seed) {
  const a = [...arr];
  let s = [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = (s >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a.every((x, i) => x === arr[i])) [a[0], a[1]] = [a[1], a[0]];
  return a;
}
