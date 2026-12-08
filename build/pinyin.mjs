// Chinese text -> segmented words with pinyin under the SYLLABUS §1 display policy.
// A line-for-line port of tools/pinyin.py (the reference; read its docstring for the policy).
// Both are checked against the same cases: python3 tools/test_pinyin.py
//
//   import { annotate, toLine, AmbiguousReading } from "./pinyin.mjs";
//   annotate("我是美国人。") -> [{ text: "我", py: "wǒ", syl: ["wǒ"], zh: true, src: "lexicon" }, …]
//     py  = written pinyin of the token (GB/T 16159 word or words: "Zhōngguó", "Lǐ Yǎ", "dì-yī")
//     syl = one display syllable per character (儿化 儿 → "r"), for ruby
//   toLine("你好！我叫李雅。") -> "Nǐ hǎo! Wǒ jiào Lǐ Yǎ."
// Throws AmbiguousReading (e.items = [[char, context, readings], …]) when a polyphonic
// character can't be resolved; content fixes it with {字|pīnyīn}.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const TONES = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" };
const MARK2 = {};
for (const [b, row] of Object.entries(TONES)) [...row].forEach((ch, t) => { MARK2[ch] = [b, t + 1]; });

const HAN = /[\u3007\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const NUMERAL_DIGITS = "零〇一二三四五六七八九幺";   // 幺 yāo: "one" in phone and room numbers
const NUMERAL_CHARS = new Set("零〇一二三四五六七八九幺十百千万亿两");
const DIGIT_VAL = { 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 〇: 0, 两: 2, 幺: 1 };
const PUNCT = { "，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "（": "(",
  "）": ")", "“": "\"", "”": "\"", "‘": "'", "’": "'", "《": "\"", "》": "\"", "…": "...",
  "—": "-", "·": "-", "～": "~", "「": "\"", "」": "\"" };
const DEGREE = new Set(["很", "太", "非常", "真", "最", "更", "比较", "挺", "特别", "多", "这么", "那么", "有点儿",
  "有一点儿", "有点", "不", "好", "极", "越", "还", "够", "十分", "相当", "不太", "没有", "没",
  "那样", "这样", "越来越"]);
const DEMONSTRATIVE = new Set(["这", "那", "哪", "每", "几", "多少", "第", "各", "某", "上", "下", "前", "后"]);
const SURNAMES = { 李: "Lǐ", 陈: "Chén", 张: "Zhāng", 刘: "Liú", 周: "Zhōu", 马: "Mǎ",
  黄: "Huáng", 王: "Wáng", 赵: "Zhào", 孙: "Sūn", 杨: "Yáng", 吴: "Wú",
  林: "Lín", 高: "Gāo", 谢: "Xiè", 徐: "Xú", 朱: "Zhū", 胡: "Hú", 郭: "Guō",
  何: "Hé", 罗: "Luó", 宋: "Sòng", 白: "Bái", 钱: "Qián", 丁: "Dīng" };
const TITLES = new Set(["阿姨", "老师", "医生", "师傅", "先生", "女士", "小姐", "经理", "叔叔", "奶奶", "爷爷",
  "大夫", "同学", "总", "教授", "大爷", "大妈", "姐", "哥", "主任", "校长"]);
const SUFFIX_NEUTRAL = { 上: "shang", 里: "li" };
const AMBIG = new Set("得地还长只种空相调倒行重干着过数背量应差转结便当处为");
const YI_KEEP = new Set(["一月", "一号", "一楼", "一等座", "一年级", "统一", "唯一", "万一", "一一", "星期一", "周一",
  "十一月", "十一", "第一"]);
const CLOSERS = new Set("，。？！、：；）”’》」…～");
const OPENS = new Set("（“‘《「");

export class AmbiguousReading extends Error {
  constructor(items, text) {
    super("ambiguous reading, add an override like {字|pīnyīn}: " +
      items.map(([c, ctx, cands]) => `${c} in “${ctx}” (${cands.join("/")})`).join("; ") + `  [${text}]`);
    this.items = items;
  }
}
export class UnknownCharacter extends Error {}

// ---------------------------------------------------------------- pinyin helpers
export function numToMark(s) {
  const m = /^([A-Za-zü:]+?)([1-5])?$/.exec(s);
  if (!m) return s;
  const body = m[1], tone = Number(m[2] || 5);
  const cap = body[0] !== body[0].toLowerCase();
  let t = body.toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü");
  if (tone !== 5) {
    let i;
    if (t.includes("a")) i = t.indexOf("a");
    else if (t.includes("e")) i = t.indexOf("e");
    else if (t.includes("ou")) i = t.indexOf("o");
    else {
      const idx = [...t].map((c, k) => ("aeiouü".includes(c) ? k : -1)).filter((k) => k >= 0);
      if (!idx.length) return t;
      i = idx[idx.length - 1];
    }
    t = t.slice(0, i) + TONES[t[i]][tone - 1] + t.slice(i + 1);
  }
  return cap ? t[0].toUpperCase() + t.slice(1) : t;
}

export function markToNum(s) {
  let tone = 5, out = "";
  for (const c of s) {
    const lc = c.toLowerCase();
    if (MARK2[lc]) {
      const [b, t] = MARK2[lc];
      tone = t;
      out += c !== lc ? b.toUpperCase() : b;
    } else out += c;
  }
  return out.replace(/ü/g, "v").replace(/Ü/g, "V") + tone;
}

const tone = (num) => (/[1-5]$/.test(num) ? Number(num.slice(-1)) : 5);
const withTone = (num, t) => num.replace(/[1-5]$/, "") + t;
const stripMarks = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function joinWritten(sylls) {
  let out = "";
  sylls.forEach((s, k) => {
    if (!s) return;
    if (out && k && "aoe".includes(stripMarks(s[0]).toLowerCase())) out += "'";
    out += s;
  });
  return out;
}

let SYLLABLES = null;
const vowelInitialCount = (r) => r.slice(1).filter((x) => "aoe".includes(x[0].toLowerCase())).length;
const byFewest = (a, b) => a.length - b.length || vowelInitialCount(a) - vowelInitialCount(b);

/** Split written pinyin into exactly n syllables; returns [nums, starts, hyphens]. */
function split(py, n) {
  if (!SYLLABLES) SYLLABLES = new Set([...fs.readFileSync(path.join(ROOT, "tools/lexicon/syllables.txt"), "utf8").split(/\s+/).filter(Boolean), "r"]);
  py = py.trim();
  const chunks = py.split(/([\s-]+)/);
  const words = [], hyph = [];
  for (let k = 0; k < chunks.length; k += 2) {
    if (chunks[k]) { words.push(chunks[k]); hyph.push(k > 0 && chunks[k - 1].includes("-")); }
  }
  const per = [];
  for (const wd of words) {
    let opts = [[]];
    for (const part of wd.split(/['’]/).filter(Boolean)) {
      const chars = [...part];
      const low = chars.map((c) => stripMarks(c).toLowerCase().replace(/ü/g, "v") || c);
      const popts = [];
      const rec = (i, acc) => {
        if (popts.length > 30) return;
        if (i === chars.length) { popts.push(acc); return; }
        for (let j = Math.min(chars.length, i + 6); j > i; j--) {
          const b = low.slice(i, j).join("");
          if (SYLLABLES.has(b) && !(b === "r" && (!acc.length || j !== chars.length))) rec(j, [...acc, markToNum(chars.slice(i, j).join(""))]);
        }
      };
      rec(0, []);
      popts.sort(byFewest);
      opts = opts.flatMap((o) => popts.map((q) => [...o, ...q]));
    }
    opts.sort(byFewest);
    per.push(opts);
  }
  let res = null;
  const rec2 = (k, acc, counts) => {
    if (res) return;
    if (k === per.length) { if (acc.length === n) res = [acc, counts]; return; }
    for (const o of per[k]) if (acc.length + o.length <= n) rec2(k + 1, [...acc, ...o], [...counts, o.length]);
  };
  rec2(0, [], []);
  if (!res) throw new Error(`cannot split pinyin ${JSON.stringify(py)} into ${n} syllables`);
  const [nums, counts] = res;
  const starts = [];
  let k = 0;
  for (const c of counts) { starts.push(k); k += c; }
  return [nums, starts, hyph];
}

// ---------------------------------------------------------------- data
let LEX = null;
export function lexicon(file = path.join(ROOT, "data", "lexicon.json")) {
  if (LEX) return LEX;
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  const words = d.words, chars = d.chars;
  let maxlen = 1, total = 0;
  for (const [w, e] of Object.entries(words)) { maxlen = Math.max(maxlen, [...w].length); total += e.f || 0; }
  const logtotal = Math.log(total || 1);
  const groups = new Map();
  LEX = {
    words, chars, maxlen, logtotal,
    entry: (w) => (Object.prototype.hasOwnProperty.call(words, w) ? words[w] : null),
    score: (w) => Math.log(((words[w] && words[w].f) || 0) + 1) - logtotal,
    wordGroups(w) {
      if (!groups.has(w)) {
        const py = words[w].py;
        groups.set(w, /[ -]/.test(py) ? split(py, [...w].length).slice(1) : [[0], [false]]);
      }
      return groups.get(w);
    },
  };
  return LEX;
}

// ---------------------------------------------------------------- tokenizing
const OVERRIDE = /\{([^{}|]+)\|([^{}]+)\}/g;

function pieces(text) {
  const out = [];
  let pos = 0;
  for (const m of text.matchAll(OVERRIDE)) {
    out.push(...plain(text.slice(pos, m.index)));
    out.push(["ovr", m[1], m[2]]);
    pos = m.index + m[0].length;
  }
  out.push(...plain(text.slice(pos)));
  return out;
}

function plain(s) {
  const out = [];
  let buf = "", kind = null;
  for (const c of s) {
    const k = HAN.test(c) ? "zh" : "other";
    if (k !== kind && buf) { out.push([kind, buf]); buf = ""; }
    kind = k;
    buf += c;
  }
  if (buf) out.push([kind, buf]);
  return out;
}

const approx = (s) => s.length === 2 && s[0] !== "零" && Math.abs((DIGIT_VAL[s[0]] ?? -9) - (DIGIT_VAL[s[1]] ?? -9)) === 1;

function isNumber(s) {
  const a = [...s];
  if (a.length < 2 || a.some((c) => !NUMERAL_CHARS.has(c))) return false;
  if (a.every((c) => NUMERAL_DIGITS.includes(c))) return true;
  if (!"一二三四五六七八九两十".includes(a[0])) return false;
  if (a.slice(1).includes("两")) return false;
  for (let k = 0; k + 1 < a.length; k++) {
    const x = a[k], y = a[k + 1];
    if (NUMERAL_DIGITS.includes(x) && NUMERAL_DIGITS.includes(y) && x !== "零" && y !== "零") return approx(s);
  }
  return true;
}

function aabb(w, lex) {
  const a = [...w];
  if (a.length !== 4 || a[0] !== a[1] || a[2] !== a[3]) return false;
  const e = lex.entry(a[0] + a[2]);
  return !!e && (e.pos || []).includes("adj");
}

export function segment(run, lex = lexicon()) {
  const a = [...run], n = a.length;
  const best = Array.from({ length: n + 1 }, () => [-1e18, -1]);
  best[0] = [0, -1];
  const numScore = Math.log(200000) - lex.logtotal;
  for (let i = 0; i < n; i++) {
    if (best[i][0] <= -1e17) continue;
    for (let j = i + 1; j <= Math.min(n, i + lex.maxlen); j++) {
      const w = a.slice(i, j).join("");
      let sc;
      if (lex.entry(w)) sc = lex.score(w);
      else if (j === i + 1) sc = -lex.logtotal - 5;
      else if (isNumber(w)) sc = numScore;
      else if (aabb(w, lex)) sc = numScore;
      else continue;
      if (isNumber(w) && lex.entry(w)) sc = Math.max(sc, numScore);
      const cand = best[i][0] + sc;
      if (cand > best[j][0]) best[j] = [cand, i];
    }
  }
  const out = [];
  let j = n;
  while (j > 0) { const i = best[j][1]; out.push(a.slice(i, j).join("")); j = i; }
  return out.reverse();
}

// ---------------------------------------------------------------- the main pass
function tok(text, nums = null, src = "lexicon", pos = [], zh = true) {
  return { text, nums, src, pos: [...pos], zh, starts: [0], hyph: [false], fixed: false };
}

const NUM_READ = { 零: "ling2", 〇: "ling2", 一: "yi1", 二: "er4", 三: "san1", 四: "si4", 五: "wu3", 六: "liu4", 七: "qi1",
  八: "ba1", 九: "jiu3", 幺: "yao1", 十: "shi2", 百: "bai3", 千: "qian1", 万: "wan4", 亿: "yi4", 两: "liang3" };
const numberNums = (s) => [...s].map((c) => NUM_READ[c]);

function numberGroups(s) {
  const a = [...s];
  if (a.every((c) => NUMERAL_DIGITS.includes(c))) return [[0], [false]];
  if (approx(s)) return [[0, 1], [false, true]];
  const starts = [0];
  for (let k = 1; k < a.length; k++) if ("亿万千百".includes(a[k - 1]) || a[k] === "零" || a[k - 1] === "零") starts.push(k);
  return [starts, starts.map(() => false)];
}

function resolveSingle(c, prev, nxt, lex) {
  const pt = prev ? prev.text : "", nt = nxt ? nxt.text : "";
  const ppos = new Set(prev ? prev.pos : []), npos = new Set(nxt ? nxt.pos : []);
  const has = (set, ...xs) => xs.some((x) => set.has(x));
  const pnum = !!pt && (NUMERAL_CHARS.has(pt.slice(-1)) || DEMONSTRATIVE.has(pt));
  const end = !nxt || !nxt.zh;
  switch (c) {
    case "了": return "le5";
    case "的": return "de5";
    case "着": return (pt === "找" || pt === "猜") && (nt === "了" || nt === "" || end) ? "zhao2" : "zhe5";
    case "过": return prev && prev.zh && has(ppos, "v", "adj") && [...pt].length === 1 ? "guo5" : "guo4";
    case "得":
      if (prev && prev.zh && has(ppos, "v", "adj") && !has(ppos, "pron", "name")) return "de5";
      if (prev && has(ppos, "pron", "name") && nt === "了") return "de2";
      if (prev && (has(ppos, "pron", "name") || ["也", "还", "就", "都", "可", "真", "一定", "总", "又"].includes(pt))
        && nxt && (npos.has("v") || has(ppos, "pron", "name") || ["去", "走", "来", "做", "买", "吃", "说"].includes(nt))) return "dei3";
      return null;
    case "地":
      if (prev && (has(ppos, "adj", "adv", "phrase") || ([...pt].length >= 2 && [...pt][0] === [...pt][1])) && nxt &&
        !["上", "下", "里", "方", "面"].includes(nt)) return "de5";
      if (["在", "到", "从", "上", "这", "那", "一", "块", "片"].includes(pt) || ["上", "下", "里", "方"].includes(nt)) return "di4";
      return null;
    case "还":
      if (nxt && nxt.zh && (has(npos, "v", "adj", "adv", "num") ||
        ["是", "有", "没", "没有", "要", "在", "不", "很", "可以", "会", "能", "想", "得", "好", "行", "早", "小"].includes(nt))) return "hai2";
      if (nxt && nxt.zh && has(npos, "pron", "n", "name")) return "huan2";
      return null;
    case "行": return pnum ? "hang2" : "xing2";
    case "长":
      if (DEGREE.has(pt) || pt === "多" || pt === "很" || nt === "的" || nt === "时间") return "chang2";
      if (["得", "大", "高"].includes(nt)) return "zhang3";
      return null;
    case "只":
      // cited alone (a word list, "个、只、口", a heading) it is the HSK 1 measure word zhī, not "only" (Audit 04 E1)
      if ((!prev || !prev.zh) && (!nxt || !nxt.zh)) return "zhi1";
      if (pt && (NUMERAL_CHARS.has(pt.slice(-1)) || pt === "每" || pt === "几")) return "zhi1";
      if (["这", "那", "哪"].includes(pt)) return npos.has("n") && !has(npos, "v", "adv") ? "zhi1" : "zhi3";
      return "zhi3";
    // 转 alone is zhuǎn (pass on, transfer: 微信转你十一块); zhuàn only for turning round and round (转圈, 转转)
    case "转": return nt === "圈" || pt === "转" || nt === "转" ? "zhuan4" : "zhuan3";
    case "种":
      if (pnum || ["各", "哪", "多少", "这", "那", "每"].includes(pt)) return "zhong3";
      if (nxt && npos.has("n") && !pnum) return "zhong4";
      return null;
    case "空":
      if (["有", "没", "没有"].includes(pt)) return "kong4";
      if (DEGREE.has(pt) || nt === "的" || nt === "了") return "kong1";
      return null;
    case "重":
      if (DEGREE.has(pt) || end || ["的", "了", "吗", "不", "吧", "极"].includes(nt)) return "zhong4";
      if (nxt && npos.has("v") && !npos.has("adj")) return "chong2";
      return "zhong4";
    case "干": return DEGREE.has(pt) ? "gan1" : "gan4";
    case "数": return "shu3";
    case "差": return "cha4";
    case "便": return "bian4";
    case "当": return "dang1";
    case "处": return "chu4";
    case "为": return "wei4";
  }
  if (AMBIG.has(c)) return null;
  const e = lex.entry(c);
  if (e && e.num.split(" ").length === 1) return e.num;
  const rd = lex.chars[c];
  return rd ? markToNum(rd[0]) : null;
}

export function annotate(text, lex = lexicon()) {
  let toks = [];
  for (const piece of pieces(text)) {
    if (piece[0] === "ovr") {
      const [, chars, py] = piece;
      const n = [...chars].filter((c) => HAN.test(c)).length;
      const [nums, starts, hyph] = split(py, n);
      const t = tok(chars, nums, "override");
      t.starts = starts; t.hyph = hyph; t.fixed = true;
      t.pos = lex.entry(chars) ? lex.entry(chars).pos : [];
      toks.push(t);
    } else if (piece[0] === "other") {
      toks.push(tok(piece[1], null, "other", [], false));
    } else {
      for (const w of segment(piece[1], lex)) {
        const e = lex.entry(w);
        let t;
        if (isNumber(w)) {
          t = tok(w, numberNums(w), "number", ["num"]);
          [t.starts, t.hyph] = numberGroups(w);
        } else if (!e && aabb(w, lex)) {
          const [x, y] = lex.entry([...w][0] + [...w][2]).num.split(" ");
          t = tok(w, [x, x, y, y], "lexicon", ["adj"]);
        } else if (e && [...w].length > 1) {
          t = tok(w, e.num.split(" "), "lexicon", e.pos || []);
          [t.starts, t.hyph] = lex.wordGroups(w);
        } else {
          t = tok(w, null, "lexicon", e ? e.pos || [] : []);
        }
        toks.push(t);
      }
    }
  }
  toks = merge(toks, lex);

  const ambiguous = [];
  toks.forEach((t, k) => {
    if (!t.zh || t.nums !== null) return;
    const prev = k && toks[k - 1].zh ? toks[k - 1] : null;
    const nxt = k + 1 < toks.length && toks[k + 1].zh ? toks[k + 1] : null;
    const r = resolveSingle(t.text, prev, nxt, lex);
    if (r === null) {
      if (!lex.chars[t.text]) throw new UnknownCharacter(`no reading for ${t.text} in “${text}”`);
      const ctx = toks.slice(Math.max(0, k - 2), k + 3).map((x) => x.text).join("");
      ambiguous.push([t.text, ctx, lex.chars[t.text]]);
      t.nums = [markToNum(lex.chars[t.text][0])];
    } else {
      t.nums = [r];
      t.src = AMBIG.has(t.text) || "了的着过".includes(t.text) ? "rule" : "lexicon";
    }
  });
  if (ambiguous.length) throw new AmbiguousReading(ambiguous, text);

  contextRules(toks, lex);
  return toks.map(render);
}

/** 叫王芳 → Wáng Fāng: surname + given name (1–2 characters), each capitalized (GB/T 16159). */
function givenName(run, lex) {
  const cs = [...run];
  const nums = [markToNum(SURNAMES[cs[0]])];
  for (const c of cs.slice(1)) {
    const rd = lex.chars[c];
    if (!rd) return null;
    nums.push(markToNum(rd[0]));
  }
  nums[1] = nums[1][0].toUpperCase() + nums[1].slice(1);
  const m = tok(run, nums, "rule", ["name"]);
  m.starts = [0, 1]; m.hyph = [false, false];
  return m;
}

function merge(toks, lex) {
  const out = [];
  let k = 0;
  while (k < toks.length) {
    const t = toks[k], nxt = k + 1 < toks.length ? toks[k + 1] : null;
    const prv = out.length && out[out.length - 1].zh ? out[out.length - 1] : null;
    // digit strings (phone and room numbers) are read digit by digit: yāo sān bā; years stay joined
    if (t.zh && t.src === "number" && [...t.text].length >= 3 && [...t.text].every((c) => NUMERAL_DIGITS.includes(c)) &&
      !(nxt && nxt.zh && nxt.text.startsWith("年"))) {
      t.starts = [...t.text].map((_, i) => i); t.hyph = [...t.text].map(() => false);
    }
    // 姓 + surname: 我姓李 → xìng Lǐ
    if (t.zh && SURNAMES[t.text] && prv && prv.text.endsWith("姓")) {
      out.push(tok(t.text, [markToNum(SURNAMES[t.text])], "rule", ["name"]));
      k += 1;
      continue;
    }
    // title + surname, as in the wrong-order distractor 阿姨王 → āyí Wáng (a surname closing the phrase)
    if (t.zh && SURNAMES[t.text] && prv && TITLES.has(prv.text) && (!nxt || !nxt.zh)) {
      out.push(tok(t.text, [markToNum(SURNAMES[t.text])], "rule", ["name"]));
      k += 1;
      continue;
    }
    if (t.zh && t.text === "第" && nxt && nxt.zh && (nxt.src === "number" || ([...nxt.text].length === 1 && NUMERAL_CHARS.has(nxt.text)))) {
      const nn = nxt.nums || numberNums(nxt.text);
      const m = tok("第" + nxt.text, ["di4", ...nn], "number", ["num"]);
      const [st, hy] = nxt.src === "number" ? [nxt.starts, nxt.hyph] : [[0], [false]];
      m.starts = [0, ...st.map((s) => s + 1)];
      m.hyph = [false, true, ...hy.slice(1)];
      out.push(m);
      k += 2;
      continue;
    }
    if (t.zh && SURNAMES[t.text] && nxt && nxt.zh && TITLES.has(nxt.text)) {
      out.push(tok(t.text, [markToNum(SURNAMES[t.text])], "rule", ["name"]));
      k += 1;
      continue;
    }
    // 叫 + surname + given name (not a known name, no title): 我叫王芳 → Wáng Fāng
    if (t.zh && SURNAMES[[...t.text][0]] && prv && prv.text === "叫" && !(t.nums && /^[A-Z]/.test(t.nums[0]))) {
      let j = k, run = "";
      while (j < toks.length && toks[j].zh && [...(run + toks[j].text)].length <= 3 && !TITLES.has(toks[j].text)) { run += toks[j].text; j++; }
      const n = [...run].length;
      if (n >= 2 && n <= 3 && (j === toks.length || !toks[j].zh)) {
        const m = givenName(run, lex);
        if (m) { out.push(m); k = j; continue; }
      }
    }
    if (t.zh && (t.text === "小" || t.text === "老") && nxt && nxt.zh && SURNAMES[nxt.text] &&
      !(k + 2 < toks.length && toks[k + 2].zh && TITLES.has(toks[k + 2].text))) {
      const m = tok(t.text + nxt.text, [t.text === "小" ? "Xiao3" : "Lao3", markToNum(SURNAMES[nxt.text])], "rule", ["name"]);
      m.starts = [0, 1]; m.hyph = [false, false];
      out.push(m);
      k += 2;
      continue;
    }
    if (t.zh && t.text === "儿" && out.length && out[out.length - 1].zh && !out[out.length - 1].text.endsWith("儿")) {
      const p = out[out.length - 1];
      if (p.nums === null) {
        const r = resolveSingle(p.text, out.length > 1 && out[out.length - 2].zh ? out[out.length - 2] : null, null, lex);
        p.nums = r ? [r] : null;
      }
      if (p.nums !== null) {
        p.text += "儿";
        p.nums = [...p.nums, "r5"];
        k += 1;
        continue;
      }
    }
    out.push(t);
    k += 1;
  }
  return out;
}

function underlying(c, n, lex) {
  if (tone(n) !== 5) return tone(n);
  const rd = lex.chars[c];
  return rd ? tone(markToNum(rd[0])) : 5;
}

function contextRules(toks, lex) {
  toks.forEach((t, k) => {
    if (!t.zh || t.fixed) return;
    const prev = k && toks[k - 1].zh ? toks[k - 1] : null;
    if (t.text === "个") t.nums = ["ge5"];
    if (SUFFIX_NEUTRAL[t.text] && prev && prev.pos.includes("n") && !prev.pos.includes("v")) t.nums = [SUFFIX_NEUTRAL[t.text] + "5"];
    if (prev && [...t.text].length === 1 && prev.text === t.text && t.pos.includes("v") && !t.pos.includes("adj")) t.nums = [withTone(t.nums[0], 5)];
    // 早点 before a verb is 早 + 点(儿), "a bit earlier": two words (zǎo diǎn xiūxi), not 早点 "breakfast" (Audit 04 N10)
    const nxt = k + 1 < toks.length && toks[k + 1].zh ? toks[k + 1] : null;
    if (t.text === "早点" && nxt && nxt.pos.includes("v")) { t.starts = [0, 1]; t.hyph = [false, false]; }
  });

  const flat = [];
  toks.forEach((t, ti) => {
    if (t.zh && t.nums) [...t.text].forEach((c, si) => { if (si < t.nums.length) flat.push([ti, si, c, t.nums[si]]); });
  });
  flat.forEach(([ti, , c, n], i) => {
    const t = toks[ti];
    if (t.fixed || (c !== "一" && c !== "不")) return;
    const base = n.replace(/\d$/, "").toLowerCase();
    if ((c === "一" && base !== "yi") || (c === "不" && base !== "bu")) return;
    if (tone(n) === 5) return;
    const prevc = i && (flat[i - 1][0] === ti || flat[i - 1][0] === ti - 1) ? flat[i - 1][2] : null;
    const nxt = i + 1 < flat.length && (flat[i + 1][0] === ti || flat[i + 1][0] === ti + 1) ? flat[i + 1] : null;
    const nextc = nxt ? nxt[2] : null;
    if (c === "一") {
      if (t.src === "lexicon" && [...t.text].length > 1 && YI_KEEP.has(t.text)) return;
      if (prevc && nextc && prevc === nextc && !NUMERAL_CHARS.has(prevc)) flat[i][3] = "yi5";
      else if (t.src === "number" && t.text[0] === "第") { /* dì-yī */ }
      else if (prevc && (NUMERAL_CHARS.has(prevc) || prevc === "第")) { /* 十一 */ }
      else if (nextc === null || (NUMERAL_CHARS.has(nextc) && !"百千万亿".includes(nextc))) { /* 一九九八, end */ }
      else if (t.src === "number" && [...t.text].every((x) => NUMERAL_DIGITS.includes(x))) { /* digit string */ }
      else flat[i][3] = underlying(nextc, nxt[3], lex) === 4 ? "yi2" : "yi4";
    } else {
      if (prevc && nextc && prevc === nextc) flat[i][3] = "bu5";
      else if (nextc && underlying(nextc, nxt[3], lex) === 4) flat[i][3] = "bu2";
    }
  });
  for (const [ti, si, , n] of flat) toks[ti].nums[si] = n;
}

function render(t) {
  if (!t.zh) return { text: t.text, py: t.text, syl: [], zh: false, src: "other" };
  const disp = t.nums.map((n) => (n === "r5" ? "r" : numToMark(n)));
  const starts = [...t.starts, disp.length];
  const groups = [];
  for (let g = 0; g < starts.length - 1; g++) groups.push(joinWritten(disp.slice(starts[g], starts[g + 1])));
  let py = groups[0] || "";
  for (let g = 1; g < groups.length; g++) py += (t.hyph[g] ? "-" : " ") + groups[g];
  const syl = [...t.text].map((c, k) => disp[k]).filter((s) => s !== undefined);
  return { text: t.text, py, syl, zh: true, src: t.src };
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PUNCT_RUN = new RegExp(`\\s+|[^\\s${esc([...CLOSERS, ...OPENS].join(""))}]+|[${esc([...CLOSERS, ...OPENS].join(""))}]`, "g");

/**
 * A blank (___) in a gap or choice item stands for the word that fills it, so 一 or 不 right before the blank
 * takes its spoken tone from that word: 我有一___哥哥 filled with 个 → {一|yí}___ (yí ge), with 只 → yì. The
 * caller passes the fills in order (the item's key); a blank with no fill leaves the text as it is.
 */
export function fillBlanks(text, fills = [], lex = lexicon()) {
  let k = 0;
  return String(text).replace(/([一不]?)___/g, (m, c) => {
    const fill = fills[k++];
    if (!c || !fill) return m;
    const syl = annotate(c + String(fill).replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1"), lex).flatMap((t) => t.syl)[0];
    return syl ? `{${c}|${syl}}___` : m;
  });
}

export function toLine(text, lex = lexicon()) {
  const toks = annotate(text, lex);
  let out = "", glue = true;
  for (const t of toks) {
    if (t.zh) {
      if (!glue) out += " ";
      out += t.py;
      glue = false;
      continue;
    }
    for (const run of t.text.match(PUNCT_RUN) || []) {
      if (/^\s+$/.test(run)) glue = false;
      else if (CLOSERS.has(run)) { out = out.trimEnd() + (PUNCT[run] ?? run); glue = false; }
      else if (OPENS.has(run)) { if (out && !out.endsWith(" ")) out += " "; out += PUNCT[run] ?? run; glue = true; }
      else {
        if (!glue && out && !out.endsWith(" ") && !",.?!:;)".includes(run[0])) out += " ";
        out += run;
        glue = false;
      }
    }
  }
  out = out.replace(/\s+/g, " ").trim().replace(/\.{6}/g, "...");
  // capitals start a sentence only: after . ? ! and at the start; a colon (：) doesn't end a Chinese sentence
  // ("Wǒ jiā yǒu sì kǒu rén: bàba, māma…"), except before a quotation it opens (Tā shuō: "Nǐ hǎo.") and after a
  // speaker or field label, one or two words that are the whole sentence so far ("A: Nǐ hǎo." "Māma: Nǐ qù nǎr?")
  // (a "!" or "?" before an ellipsis still ends its sentence: "Kěyǐ!... Lái", Audit 04 E10)
  out = out.replace(/(^[("]?|(?<!\.\.)[.?!]\s+[("]?|[?!]\.\.\.\s+[("]?|:\s+["(])([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü])/g, (m, a, b) => a + b.toUpperCase());
  return out.replace(/(^|[.?!]\s+)([("]?[^\s.?!:]+(?: [^\s.?!:]+)?):(\s+)([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü])/g, (m, a, label, sp, b) => `${a}${label}:${sp}${b.toUpperCase()}`);
}
