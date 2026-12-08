// Chinese text engine: segmentation, pinyin, display policy, ruby markup.
//
// LEXICON INTERFACE (data/lexicon.json, written by the language-data tools; until it exists the
// build falls back to build/fixtures/lexicon.stub.json):
//   {
//     "words": { "中国": { "py": "Zhōngguó", "en": "China", "pos": "n", "mw": "个", "hsk": 1 }, … },
//     "chars": { "中": ["zhōng", "zhòng"], "国": ["guó"], … }
//   }
//   - words[w].py: tone-marked pinyin of the word as a dictionary writes it (citation tones for
//     一 and 不; neutral tones unmarked; erhua as -r: 哪儿 "nǎr"). Spaces are allowed and kept in
//     the full-line pinyin ("nǐ hǎo"); syllables are split automatically ("Zhōngguó").
//     A word may also be stored with its spoken tones (一个 "yí ge"): the policy leaves those alone.
//   - chars[c]: every reading of a character, most common first. A character met outside any
//     known word must have exactly one reading, or the content must fix it with {字|pīnyīn}.
//   Other fields (en, pos, mw, hsk…) are passed through to the glossary, vocabulary and gloss tips.
//
// DISPLAY POLICY (SYLLABUS §1, Decision D5), applied here in applyPolicy():
//   - 一 and 不 are written with their spoken tone: 不 before a 4th tone → bú; 一 before a 4th
//     tone → yí, before 1st/2nd/3rd → yì; 一 stays yī in numbers, dates, ordinals (第一), at the
//     end of a phrase, and when the content fixes it ({一|yī}).
//   - Third-tone sandhi is not marked (nǐ hǎo). Neutral tones are unmarked (as in the lexicon).
//   If tools/pinyin.py (the data tools) ever writes display pinyin into the lexicon, words that
//   already carry yí/yì/bú pass through unchanged, so the two never fight.
//
// CONTENT MARKUP inside a Chinese string (see docs/CONTENT_GUIDE.md):
//   你好                 plain characters: segmented by longest match, pinyin from the lexicon
//   {行|háng}            fix the reading of a polyphone
//   {李雅|Lǐ Yǎ}         force a word (names, words not in the lexicon)
//   {{咖啡馆|café}}       a glossed word (pinyin always shown, tap for the English)
//   ((English))          English inside Chinese → lang="en"
//   <<nǐ hǎo>>           pinyin only → lang="zh-Latn-pinyin"
//   **粗**  ^^重点^^       bold, highlighted form
import fs from "node:fs";
import path from "node:path";
import { ROOT, esc } from "./lib.mjs";
// When data/lexicon.json exists, segmentation and the display policy come from build/pinyin.mjs (the data
// tools' JS port of tools/pinyin.py: frequency-weighted segmentation, 一/不 rules, names and titles,
// polyphone resolution). This module keeps the content markup, ruby rendering and a small fallback
// segmenter (longest match + applyPolicy) used with the stub lexicon or when pinyin.mjs can't read a run.
import * as PY from "./pinyin.mjs";
const REAL = fs.existsSync(path.join(path.dirname(new URL(import.meta.url).pathname), "..", "data", "lexicon.json")) && process.env.ZH_LEXICON !== "stub";   // ZH_LEXICON=stub tests the fallback

// ---------- lexicon ----------
let LEX = null;
export let LEXICON_SOURCE = "";
export function lexicon() {
  if (LEX) return LEX;
  const real = path.join(ROOT, "data", "lexicon.json");
  const stub = path.join(ROOT, "build", "fixtures", "lexicon.stub.json");
  const f = fs.existsSync(real) && process.env.ZH_LEXICON !== "stub" ? real : stub;
  LEXICON_SOURCE = path.relative(ROOT, f);
  const raw = JSON.parse(fs.readFileSync(f, "utf8"));
  const words = new Map(Object.entries(raw.words || {}));
  const chars = new Map(Object.entries(raw.chars || {}).map(([k, v]) => [k, [].concat(v)]));
  // a stub may extend the real lexicon with course-only words (names) when both exist
  const extra = path.join(ROOT, "content", "lexicon.extra.json");
  if (fs.existsSync(extra)) {
    const x = JSON.parse(fs.readFileSync(extra, "utf8"));
    for (const [k, v] of Object.entries(x.words || {})) if (!words.has(k)) words.set(k, v);
    for (const [k, v] of Object.entries(x.chars || {})) if (!chars.has(k)) chars.set(k, [].concat(v));
  }
  let maxLen = 1;
  for (const w of words.keys()) maxLen = Math.max(maxLen, [...w].length);
  LEX = { words, chars, maxLen };
  return LEX;
}

// ---------- pinyin syllables ----------
const SYL = new Set(`a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng
cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo
da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er
fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe
ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nü nüe
o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo
ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun
ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo
m n ng hm hng r`.split(/\s+/));

const MARKED = { ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4], ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4], ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4], ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4], ü: ["ü", 0] };
const MARKS = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" };

function bare(s) { return [...s.normalize("NFC").toLowerCase()].map((c) => (MARKED[c] ? MARKED[c][0] : c === "v" ? "ü" : c)).join(""); }
/** Tone of one syllable: 1–4, or 0 for the neutral tone. */
export function toneOf(syl) {
  for (const c of syl.normalize("NFC").toLowerCase()) if (MARKED[c] && MARKED[c][1]) return MARKED[c][1];
  return 0;
}
/** Put a tone on a bare syllable: ("yi", 4) → "yì". */
export function withTone(syl, tone) {
  const b = bare(syl);
  if (!tone) return b;
  let at = ["a", "o", "e"].map((v) => b.indexOf(v)).find((i) => i >= 0);
  if (b.includes("ou")) at = b.indexOf("o");
  if (at == null || at < 0) { at = -1; for (let i = 0; i < b.length; i++) if ("iuü".includes(b[i])) at = i; }
  if (at < 0) return b;
  const out = b.slice(0, at) + MARKS[b[at]][tone - 1] + b.slice(at + 1);
  return syl[0] !== syl[0].toLowerCase() ? out[0].toUpperCase() + out.slice(1) : out;
}

/** Split tone-marked pinyin into exactly n syllables ("Zhōngguó", 2 → ["Zhōng", "guó"]); erhua: lastR. */
export function splitPinyin(py, n, { lastR = false } = {}) {
  const chunks = py.normalize("NFC").trim().split(/[\s'’\-]+/).filter(Boolean);
  const out = [];
  for (const chunk of chunks) {
    const b = bare(chunk);
    const parts = [];
    const dfs = (i) => {
      if (i === b.length) return true;
      for (let L = Math.min(6, b.length - i); L >= 1; L--) {
        const s = b.slice(i, i + L);
        if (SYL.has(s) && s !== "r") { parts.push([i, i + L]); if (dfs(i + L)) return true; parts.pop(); }
        // erhua inside a chunk: "nǎr" = nǎ + r
        if (s.endsWith("r") && s.length > 1 && SYL.has(s.slice(0, -1)) && i + L === b.length) { parts.push([i, i + L - 1], [i + L - 1, i + L]); if (dfs(i + L)) return true; parts.pop(); parts.pop(); }
      }
      return false;
    };
    if (!dfs(0)) return null;
    for (const [a, z] of parts) out.push(chunk.slice(a, z));
  }
  if (out.length === n) return out;
  return null;
}

// ---------- segmentation ----------
const HAN = /\p{Script=Han}/u;
export const isHan = (c) => HAN.test(c);
const NUMERALS = "零〇一二两三四五六七八九十百千万亿";

export class ZhError extends Error {}
const problems = [];
let DRAFT_MODE = false;
export function setDraft(v) { DRAFT_MODE = v; }
export function zhProblems() { return problems; }
function problem(msg) {
  if (!problems.includes(msg)) problems.push(msg);
}

/**
 * Segment a plain run of text (no markup) into tokens:
 *   { t: "中国", py: ["Zhōng", "guó"], han: true, word: "中国", fixed?: true } or { t: "，", han: false }
 */
function segmentRun(text, where) {
  const { words, chars, maxLen } = lexicon();
  const out = [];
  const cs = [...text];
  let i = 0;
  while (i < cs.length) {
    if (!isHan(cs[i])) {
      let j = i;
      while (j < cs.length && !isHan(cs[j])) j++;
      out.push({ t: cs.slice(i, j).join(""), han: false });
      i = j;
      continue;
    }
    let hit = null;
    for (let L = Math.min(maxLen, cs.length - i); L >= 1; L--) {
      const w = cs.slice(i, i + L).join("");
      if (!words.has(w)) continue;
      const e = words.get(w);
      const py = splitPinyin(String(e.py), L, {}) || (w.endsWith("儿") && L > 1 ? erhua(String(e.py), L) : null);
      if (!py) { problem(`lexicon: can't split pinyin "${e.py}" of ${w} into ${L} syllables`); continue; }
      hit = { t: w, py, han: true, word: w };
      break;
    }
    if (!hit) {
      const c = cs[i];
      const r = chars.get(c);
      if (!r || !r.length) { problem(`no reading for ${c} in «${where}»: add it to the lexicon or write {${c}|pīnyīn}`); hit = { t: c, py: [""], han: true, word: c }; }
      else {
        if (r.length > 1 && !NO_AMBIG.has(c)) problem(`ambiguous reading for ${c} (${r.join(", ")}) in «${where}»: write {${c}|${r[0]}}`);
        hit = { t: c, py: [r[0]], han: true, word: c };
      }
    }
    out.push(hit);
    i += [...hit.t].length;
  }
  return out;
}
// characters whose extra readings are literary or rare enough that the first one is always right in this course
const NO_AMBIG = new Set();
function erhua(py, n) {
  const s = splitPinyin(py, n - 1);
  if (!s) return null;
  const last = s[s.length - 1];
  if (!/r$/i.test(last)) return null;
  return [...s.slice(0, -1), last.slice(0, -1), "r"];
}

/** Apply the display policy (一/不 tone changes) to a token list in place. */
export function applyPolicy(tokens) {
  const flat = [];   // [token, index] for every Han syllable
  tokens.forEach((tk) => { if (tk.han) [...tk.t].forEach((_, k) => flat.push([tk, k])); });
  const charAt = (j) => (j >= 0 && j < flat.length ? [...flat[j][0].t][flat[j][1]] : null);
  const citeTone = (j) => {
    const [tk, k] = flat[j];
    const t = toneOf(tk.py[k]);
    if (t) return t;
    const r = lexicon().chars.get(charAt(j));      // a neutral syllable takes its character's own tone (一个 → yí ge)
    return r && r.length ? toneOf(r[0]) : 0;
  };
  for (let j = 0; j < flat.length; j++) {
    const [tk, k] = flat[j];
    if (tk.fixed) continue;
    const c = charAt(j), syl = tk.py[k];
    if (c !== "不" && c !== "一") continue;
    if (!/^(bù|yī)$/i.test(syl)) continue;
    // the next syllable must follow directly in the same run of Chinese
    const next = j + 1 < flat.length && adjacent(tokens, flat[j], flat[j + 1]) ? j + 1 : -1;
    if (next < 0) continue;
    const nt = citeTone(next);
    if (c === "不") { if (nt === 4) tk.py[k] = keepCase(syl, "bú"); continue; }
    const prev = j > 0 && adjacent(tokens, flat[j - 1], flat[j]) ? charAt(j - 1) : null;
    const nc = charAt(next);
    if (prev && (NUMERALS.includes(prev) || prev === "第")) continue;
    if (NUMERALS.includes(nc) || "月号日楼".includes(nc)) continue;
    if (nt === 4) tk.py[k] = keepCase(syl, "yí");
    else if (nt >= 1) tk.py[k] = keepCase(syl, "yì");
  }
  return tokens;
}
function keepCase(old, neu) { return old[0] !== old[0].toLowerCase() ? neu[0].toUpperCase() + neu.slice(1) : neu; }
// two syllables are adjacent when no non-Han token (punctuation, Latin) stands between them
function adjacent(tokens, a, b) {
  const ia = tokens.indexOf(a[0]), ib = tokens.indexOf(b[0]);
  if (ia === ib) return true;
  for (let i = ia + 1; i < ib; i++) if (!tokens[i].han) return false;
  return true;
}

// ---------- markup parsing ----------
// Returns a list of nodes: {k:"zh", tokens} | {k:"en", text} | {k:"py", text} | {k:"b"|"hl", kids} | {k:"gloss", tokens, gloss}
function parse(src, where) {
  const nodes = [];
  let buf = "";
  const flush = () => { if (buf) { nodes.push({ k: "raw", text: buf }); buf = ""; } };
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    let m;
    if ((m = rest.match(/^\{\{([^|{}]+)\|([^{}]+)\}\}/))) { flush(); nodes.push({ k: "gloss", word: m[1], gloss: m[2] }); i += m[0].length; continue; }
    if ((m = rest.match(/^\{([^|{}]+)\|([^{}]+)\}/))) { flush(); nodes.push({ k: "fix", word: m[1], py: m[2] }); i += m[0].length; continue; }
    if ((m = rest.match(/^\(\((.+?)\)\)/))) { flush(); nodes.push({ k: "en", text: m[1] }); i += m[0].length; continue; }
    if ((m = rest.match(/^<<(.+?)>>/))) { flush(); nodes.push({ k: "py", text: m[1] }); i += m[0].length; continue; }
    if ((m = rest.match(/^\*\*(.+?)\*\*/))) { flush(); nodes.push({ k: "b", kids: parse(m[1], where) }); i += m[0].length; continue; }
    if ((m = rest.match(/^\^\^(.+?)\^\^/))) { flush(); nodes.push({ k: "hl", kids: parse(m[1], where) }); i += m[0].length; continue; }
    buf += src[i];
    i++;
  }
  flush();
  return nodes;
}

/** One run of plain Chinese (with {字|pīnyīn} overrides) → tokens, via pinyin.mjs or the fallback. */
// pre/post: the glossed words right before and after the run ({{床|bed}}上): the run is read with them, so a rule that
// looks at the neighbor (light 上/里 after a noun, 一/不 sandhi) sees it, then their tokens are dropped (Audit 04 E3)
function annotateRun(src, where, pre = "", post = "") {
  if (REAL) {
    try {
      let toks = null;
      if (pre || post) {
        try {
          const all = PY.annotate(pre + src + post);
          let a = 0, acc = "";
          while (pre && acc.length < pre.length && a < all.length) acc += all[a++].text;
          let b = all.length, tail = "";
          while (post && tail.length < post.length && b > a) tail = all[--b].text + tail;
          if (acc === pre && tail === post) toks = all.slice(a, b);
        } catch { /* read the run alone below */ }
      }
      return (toks || PY.annotate(src)).map((t) => (t.zh ? { t: t.text, py: t.syl, han: true, word: t.text, wpy: t.py, fixed: t.src === "override", done: true } : { t: t.text, han: false }));
    } catch (e) { problem(`${e.message.split("  [")[0]} in «${where}»`); }
  }
  const out = [];
  let pos = 0;
  for (const m of src.matchAll(/\{([^|{}]+)\|([^{}]+)\}/g)) {
    if (m.index > pos) out.push(...segmentRun(src.slice(pos, m.index), where));
    out.push(fixToken(m[1], m[2]));
    pos = m.index + m[0].length;
  }
  if (pos < src.length) out.push(...segmentRun(src.slice(pos), where));
  return out;
}
function fixToken(word, py) {
  const cs = [...word];
  const sy = splitPinyin(py, cs.length) || (word.endsWith("儿") ? erhua(py, cs.length) : null);
  if (!sy) problem(`can't split {${word}|${py}} into ${cs.length} syllables`);
  return { t: word, py: sy || cs.map(() => ""), han: true, word, fixed: true, wpy: py };
}

/** Turn parsed nodes into a flat token list (for policy and pinyin), keeping structure markers. */
function tokenize(nodes, where) {
  const out = [];
  let run = "";
  let pre = "";
  const flush = (post = "") => { if (run) { out.push(...annotateRun(run, where, pre, post)); run = ""; } pre = ""; };
  for (const n of nodes) {
    if (n.k === "raw") { run += n.text; continue; }
    if (n.k === "fix") { run += `{${n.word}|${n.py}}`; continue; }
    flush(n.k === "gloss" ? n.word : "");
    if (n.k === "gloss") {
      const inner = annotateRun(n.word, where);
      const py = inner.flatMap((x) => (x.han ? x.py : []));
      out.push({ t: n.word, py, han: true, word: n.word, gloss: n.gloss, spaced: inner.filter((x) => x.han).length > 1, wpy: inner.filter((x) => x.han).map((x) => x.wpy || x.py.join("")).join(" "), done: true });
      pre = n.word;
    } else if (n.k === "en") out.push({ t: n.text, han: false, en: true });
    else if (n.k === "py") out.push({ t: n.text, han: false, pyOnly: true });
    else if (n.k === "b" || n.k === "hl") {
      out.push({ open: n.k });
      out.push(...tokenize(n.kids, where));
      out.push({ close: n.k });
    }
  }
  flush();
  return out;
}

// ---------- rendering ----------
const USED = new Set();       // every Han character rendered anywhere (font subsetting reads dist/ too)
export const usedChars = () => USED;
let CTX = { newWords: new Set() };
/** Words that count as "new" (pinyin shown in the New setting): the current unit's words. */
export function setZhContext(ctx) { CTX = { newWords: new Set(), ...ctx }; }

export function tclass(syl) { return "t" + (toneOf(syl) || 5); }
// A word written as several pinyin words (names "Wáng Fāng", "nǐ hǎo", "dì-yī") gets one <ruby> per
// written word, so its pinyin keeps the space instead of running together ("WángFāng").
// A personal or place name (every pinyin word capitalized: "Chén Jìng") stays ONE <ruby> with the space inside its
// pinyin, like a glossed phrase: two rubies opened a gap inside the name ("陈 静", Audit 02 §6).
// A word written with a GB/T hyphen (第二 dì-èr, 两三 liǎng-sān) is shown as one ruby group per part; the part before
// the hyphen keeps it in its pinyin ("dì-" | "èr"), so the ruby spells the word as the transcript does (Audit 03).
function hyphenated(tk) {
  if (!tk.wpy || !tk.wpy.includes("-") || tk.gloss || oneName(tk)) return tk;
  const parts = tk.wpy.trim().split(/([\s-]+)/), sizes = wordSizes(tk);
  const chunks = parts.filter((_, k) => k % 2 === 0), seps = parts.filter((_, k) => k % 2 === 1);
  if (sizes.length !== chunks.length) return tk;
  const py = [...tk.py];
  let at = 0;
  sizes.forEach((n, k) => { at += n; if (seps[k] && seps[k].includes("-") && py[at - 1]) py[at - 1] += "-"; });
  return { ...tk, py };
}
function groups(tk) { return tk.gloss || oneName(tk) ? [[...tk.t].length] : wordSizes(tk); }
function oneName(tk) { return !!tk.wpy && /\s/.test(tk.wpy.trim()) && tk.wpy.trim().split(/\s+/).every((w) => /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(w)); }
// syllables per written pinyin word ("hěn hǎochī" → [1, 2]); one group when it can't be split
function wordSizes(tk) {
  const n = [...tk.t].length;
  if (!tk.wpy || !/[\s-]/.test(tk.wpy)) return [n];
  const sizes = [];
  for (const chunk of tk.wpy.trim().split(/[\s-]+/)) {
    let k = 0;
    for (let m = 1; m <= 6 && !k; m++) if (splitPinyin(chunk, m)) k = m;
    if (!k) return [n];
    sizes.push(k);
  }
  return sizes.reduce((a, b) => a + b, 0) === n ? sizes : [n];
}
// Characters only (test reading sections, as on a reading paper): no ruby whatever the learner's pinyin
// setting, except over glossed words and over names the course hasn't taught as words (陈静, 杭州: their
// characters aren't taught); `taught` is the set of words taught so far (英语 and 微信 lose their pinyin).
let NO_PY = null;
export function withoutPinyin(fn, taught = new Set()) {
  const was = NO_PY;
  NO_PY = taught;
  try { return fn(); } finally { NO_PY = was; }
}
// A person's or place's name: a capitalized override ({王芳|Wáng Fāng}) or a name from the lexicon.
function isName(tk) {
  if (!/^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(tk.py[0] || "")) return false;
  const e = lexicon().words.get(tk.word);
  return !!tk.fixed || (e && e.src === "names");
}
// How wide a pinyin string is, in em of the characters under it (rt is .62em, DESIGN §4), from the pinyin font's
// advance widths (tools/pinyin_widths.mjs); 2 % over, for kerning and rounding, so a trim never cuts into the pinyin.
let PW = null;
function pyEm(s) {
  PW ??= JSON.parse(fs.readFileSync(path.join(ROOT, "build", "fixtures", "pinyin-widths.json"), "utf8")).widths;
  return [...s].reduce((a, c) => a + (PW[c] ?? 0.6), 0) * 0.62 * 1.02;
}
const em2 = (x) => `${Math.floor(x * 100) / 100}em`;
// trail: closing punctuation after the word (render), set in the word's base; gid: the gloss's id (render);
// lead: the word starts its run of text
function rubyWord(tk, trail = "", gid = "", lead = false) {
  const cs = [...tk.t];
  cs.forEach((c) => USED.add(c));
  tk = hyphenated(tk);   // 第二 dì-èr: the hyphen stays visible in the ruby (GB/T 16159, Audit 03)
  if (NO_PY && !tk.gloss && !(isName(tk) && !NO_PY.has(tk.word))) return esc(tk.t);
  const isNew = CTX.newWords.has(tk.word) || tk.gloss;
  // a glossed phrase stays one <ruby> (one tooltip target); its pinyin keeps the spaces between words
  const starts = new Set();
  if (tk.gloss || oneName(tk)) wordSizes(tk).reduce((a, b) => (starts.add(a), a + b), 0);
  let i = 0;
  return groups(tk).map((g) => {
    const chars = cs.slice(i, i + g), py = tk.py.slice(i, i + g).map((x) => x || "");
    i += g;
    const cls = `w${isNew ? " nw" : ""}`;
    // Characters-only text (test readings): the few words that keep pinyin (untaught names, glosses) carry it in
    // an overhanging span instead of <ruby>, so pinyin wider than its characters doesn't open a gap around the word
    // ("是 陈静 ，  杭州 人", Audit 02 §6). \u0003 marks the end, so closing punctuation can join the word (render).
    // a glossed word's characters are one span (its id names the gloss button, with the English, A3-C9)
    const base = gid ? `<span class="gw" id="${gid}w" lang="zh-Hans">${chars.map(esc).join("")}</span>` : chars.map(esc).join("");
    if (NO_PY) return `<span class="pyo-w"><span class="pyo">${base}<span class="pyo-t py" lang="zh-Latn-pinyin" aria-hidden="true">${py.map((x, k) => `${k && starts.has(i - g + k) ? " " : ""}<span class="${tclass(x)}">${esc(x)}</span>`).join("")}</span>\u0003`;
    // Closing punctuation after the word joins the last group's base ("商店。"), not a second base: Firefox and
    // WebKit centered the word under pinyin wider than it and left the "。" an overhang away ("商店 ␣。", Audit 03
    // §6). A hidden copy at the end of the <rt> (.ps, exactly as wide) keeps the pinyin centered over the word, so
    // the pinyin overhangs the punctuation, as CSS ruby-overhang intends (A3-C6).
    const last = i === cs.length && trail;
    const pu = last ? esc(trail) : "", ps = last ? `<span class="ps" lang="zh-Hans">${esc(trail)}</span>` : "";
    // Ruby centers a word under pinyin wider than it, leaving the overhang (o) empty on both sides of the characters.
    // After punctuation that space is empty in both rows (the pinyin ends over the punctuation), so the word gives it
    // back (--pt, up to the punctuation's width); a word that starts a Chinese line lets its pinyin hang into the
    // margin instead of indenting the characters (--pl, used by .zl > ruby:first-child). Both are em of the
    // characters at the default pinyin size; CSS turns them off where the pinyin is hidden or sized otherwise.
    const ptxt = g === 1 ? py[0] : py.map((x, k) => `${k && starts.has(i - g + k) ? " " : ""}${k && !starts.has(i - g + k) && /^[aoeāáǎàōóǒòēéěè]/i.test(x) ? "'" : ""}${x}`).join("");
    const o = Math.max(0, (pyEm(ptxt) - g) / 2);
    const vars = [last && o > 0.02 ? `--pt:${em2(Math.min(o, [...trail].length))}` : "", lead && i === g && o > 0.02 ? `--pl:${em2(o)}` : ""].filter(Boolean).join(";");
    const st = vars ? ` style="${vars}"` : "";
    if (g === 1) return `<ruby class="${cls}"${st}>${base}${pu}<rt lang="zh-Latn-pinyin" aria-hidden="true" class="${tclass(py[0])}">${esc(py[0])}${ps}</rt></ruby>`;
    // A word of several characters gets ONE <rt> with its syllables joined (word pinyin, "shénme"), each
    // syllable a tone-colored span. Per-character <rt>s pushed the characters apart wherever a syllable is
    // wider than its character (D52, Audit 01 §6); an apostrophe marks a vowel-initial syllable (Xī'ān).
    const syl = py.map((x, k) => `${k && starts.has(i - g + k) ? " " : ""}<span class="${tclass(x)}">${k && !starts.has(i - g + k) && /^[aoeāáǎàōóǒòēéěè]/i.test(x) ? "'" : ""}${esc(x)}</span>`).join("");
    return `<ruby class="${cls}"${st}>${base}${pu}<rt lang="zh-Latn-pinyin" aria-hidden="true">${syl}${ps}</rt></ruby>`;
  }).join("");
}
// How far (in em of the characters) a word's pinyin sticks out on each side in characters-only text; 0 when it shows
// none. Source Sans letters average ~0.5em, at the pinyin's .62em size.
function pyoOverhang(tk) {
  if (!(tk.gloss || (isName(tk) && !NO_PY.has(tk.word)))) return 0;
  const letters = tk.py.join(" ").length;
  return Math.max(0.05, (letters * 0.62 * 0.52 - [...tk.t].length) / 2);
}
function pySpan(text) {
  return `<span class="py" lang="zh-Latn-pinyin">${text.split(/(\s+)/).map((s) => (/\S/.test(s) ? `<span class="${tclass(s)}">${esc(s)}</span>` : s)).join("")}</span>`;
}

// closing punctuation that a word takes into its ruby base (render, rubyWord)
// (and English closers that end a [[…]] inside English, which md() appends: "[[在公司工作]])" Audit 04 C6)
const CLOSING = /^(?:[，。？！、：；”’）》…]+|[),;:.!?]+$)/;
let GLOSS_N = 0;   // gloss ids, unique across the build (so across any page)
function render(tokens) {
  let html = "";
  let prevHan = false;
  let lastOh = null, since = 0;   // characters-only text: overhang of the last pinyin-bearing word, em of plain text since
  tokens = tokens.map((t) => ({ ...t }));
  const first = tokens.findIndex((t) => !t.open && !t.close);
  for (let k = 0; k < tokens.length; k++) {
    const tk = tokens[k];
    // a <wbr> between two words: Firefox doesn't break between adjacent nowrap rubies (no text between them), so a
    // line of new words ran past the edge of a phone (2.3, the u02 test); a ruby stays one unbreakable word
    if (tk.han && prevHan) html += "<wbr>";
    if (!tk.open && !tk.close) prevHan = !!tk.han;
    if (tk.open) { html += tk.open === "b" ? "<b>" : '<b class="hl">'; continue; }
    if (tk.close) { html += "</b>"; continue; }
    if (tk.en) { html += `<span lang="en">${esc(tk.t)}</span>`; continue; }
    if (tk.pyOnly) { html += pySpan(tk.t); continue; }
    if (!tk.han) { if (tk.t) html += esc(tk.t); since += [...tk.t].length / 2; continue; }   // punctuation: some engines set it half width
    if (NO_PY) {
      // two overhanging pinyin words close together ("陈静，杭州"): push the second one just far enough apart
      const oh = pyoOverhang(tk);
      if (!oh) { since += [...tk.t].length; }
      else {
        const need = lastOh != null ? lastOh + oh + 0.2 - since : 0;
        if (need > 0.01) html += `<span class="pyo-gap" style="margin-left:${need.toFixed(2)}em"></span>`;
        lastOh = oh; since = 0;
      }
    }
    // Closing punctuation never starts a line (Audit 01 §6, the lone "？"): it goes inside the word's <ruby> (which
    // doesn't wrap), in the word's own base (rubyWord). Browsers treat a ruby box like an inline object, so the usual
    // no-break-before-"？" rule doesn't reach across it; a word joiner didn't help either, and a nowrap wrapper span
    // stopped Firefox breaking after it. A zero-width space after the ruby keeps the break opportunity the
    // punctuation gave (Firefox breaks a line of nowrap rubies only at text between them).
    const nx = tokens[k + 1];
    let trail = "";
    if (!NO_PY && nx && !nx.han && !nx.en && !nx.pyOnly && !nx.open && !nx.close) {
      trail = (CLOSING.exec(nx.t) || [""])[0];
      nx.t = nx.t.slice(trail.length);
    }
    if (tk.gloss) {
      // The button's name is the word (zh-Hans) and its English gloss (en), each in its own element, so a screen
      // reader reads each in its own language (A3-C9); the tooltip shows the pinyin too, which the ruby already gives.
      const id = `gl${++GLOSS_N}`;
      html += `<span class="gloss" tabindex="0" role="button" aria-labelledby="${id}w ${id}e">${rubyWord(tk, trail, id, k === first)}<span class="tip" lang="en" role="tooltip"><span class="py" lang="zh-Latn-pinyin">${esc(tk.wpy || tk.py.join(" "))}</span> · <span id="${id}e">${esc(tk.gloss)}</span></span></span>`;
    } else html += rubyWord(tk, trail, "", k === first);
    if (trail) html += "\u200b";
  }
  // characters-only text: closing punctuation joins the overhanging-pinyin word's no-wrap span
  return html.replace(/\u0003([，。？！、：；”’）》…]+)/g, "</span>$1</span>\u200b").replace(/\u0003/g, "</span></span>");
}

function tokensOf(text, where = text) {
  const toks = tokenize(parse(String(text ?? ""), where), where);
  if (!REAL) applyPolicy(toks.filter((t) => !t.open && !t.close));
  return toks;
}

/** Chinese markup → inner HTML with ruby (no lang wrapper). */
export function zh(text) { return render(tokensOf(text)); }
/** Chinese markup → <span lang="zh-Hans" class="zh">…</span>. */
// Chinese inside English (cls "zi"): each word's <ruby> sits in an inline-block (.rb) whose margin box is shorter than
// the line, so pinyin never makes its line taller than the others in any engine (WebKit grew a first line by 8 px,
// A3-C6); the English block reserves the pinyin's room with its line height (app.css).
// open: an English opening bracket set in the first word's box (md, "([[住在玉林]]"), so it can't be left at a line end
export function zhs(text, cls = "", open = "") {
  let h = zh(text);
  if (/\bzi\b/.test(cls)) h = h.replace(/<ruby\b[\s\S]*?<\/ruby>/g, '<span class="rb">$&</span>');
  if (open) h = /^<span class="rb">/.test(h) ? h.replace(/^<span class="rb">/, `<span class="rb"><span class="ob" lang="en">${esc(open)}</span>`) : `<span lang="en">${esc(open)}</span>${h}`;
  return `<span class="zh${cls ? " " + cls : ""}" lang="zh-Hans">${h}</span>`;
}
/** Characters without ruby (tone ID prompts, headings in the tab title). */
export function zhBare(text) {
  const p = plainZh(text);
  [...p].forEach((c) => isHan(c) && USED.add(c));
  return esc(p);
}

/** Plain characters, for audio and aria-labels: markup removed, English and pinyin spans dropped. */
export function plainZh(text) {
  return String(text ?? "").replace(/\{\{([^|{}]+)\|[^{}]+\}\}/g, "$1").replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1")
    .replace(/\(\((.+?)\)\)/g, "$1").replace(/<<(.+?)>>/g, "$1").replace(/\*\*|\^\^/g, "");
}

const PUNCT = { "，": ", ", "。": ". ", "？": "? ", "！": "! ", "、": ", ", "：": ": ", "；": "; ", "“": " “", "”": "” ", "‘": " ‘", "’": "’ ",
  "（": " (", "）": ") ", "《": " “", "》": "” ", "…": "… ", "……": "… ", "—": " — ", "——": " — ", "·": " · ", "～": "~" };
/** Full-line pinyin as text (transcripts, screen readers): words spaced, punctuation converted, sentences capitalized. */
export function pinyinLine(text) {
  if (REAL) {
    const src = String(text ?? "").replace(/\{\{([^|{}]+)\|[^{}]+\}\}/g, "$1").replace(/\(\((.+?)\)\)/g, "$1").replace(/<<(.+?)>>/g, "$1").replace(/\*\*|\^\^/g, "");
    try { return PY.toLine(src); } catch { /* reported by zh(); fall through */ }
  }
  const toks = tokensOf(text).filter((t) => !t.open && !t.close);
  let s = "";
  for (const tk of toks) {
    if (tk.han) {
      const e = lexicon().words.get(tk.word);
      const spaced = tk.spaced || (e && /\s/.test(String(e.py)) && !tk.fixed);
      let w = tk.py.join(spaced ? " " : "");
      if (tk.fixed && /\s/.test(tk.py.join(""))) w = tk.py.join(" ");
      w = w.replace(/ r$/, "r").replace(/([a-zü])r\b/gi, "$1r");
      s += " " + w;
    } else if (tk.en || tk.pyOnly) s += " " + tk.t;
    else s += [...tk.t].map((c) => PUNCT[c] ?? c).join("");
  }
  s = s.replace(/\s+/g, " ").replace(/\s+([,.?!:;)”’…])/g, "$1").replace(/([(“‘])\s+/g, "$1").trim();
  s = s.replace(/(^|[.?!…]\s+|“)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
  return s;
}

/** Han characters of a string. */
export function hanChars(text) { return [...plainZh(text)].filter(isHan); }
/** Words of a string as segmented (for coverage reports). */
export function wordsOf(text) { return tokensOf(text).filter((t) => t.han).map((t) => t.word); }
/** Pinyin syllables (display policy applied) and tones of a string's Han characters. */
export function syllables(text) {
  return tokensOf(text).filter((t) => t.han).flatMap((t) => t.py);
}
/** The readings a lexicon gives for one character. */
export function readings(c) { return lexicon().chars.get(c) || []; }
export function wordEntry(w) { return lexicon().words.get(w) || null; }
