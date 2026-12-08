// Renders one lesson page from content/lessons/<id>.js following DESIGN.md §8 (nine steps).
import fs from "node:fs";
import path from "node:path";
import { ROOT, esc, md, plain, person, audio, duration, icon, writeFile, words, shuffle, isMissing, pySpan } from "./lib.mjs";
import { zh, zhs, zhBare, plainZh, pinyinLine, syllables, toneOf, hanChars, readings, wordEntry, tclass, isHan, zhProblems } from "./zh.mjs";
import { checkChoice, exercise, resetExercises, exerciseData, resetShown, setShown, play, dialogue, player, transcript, tonePic, toneOptions, toneUnits, hwData, speedButtons } from "./exercises.mjs";

export const STEPS = [
  ["listen", "听", "Listen"],
  ["notice", "看", "Notice"],
  ["practice", "练", "Practice"],
  ["words", "词", "Words"],
  ["chars", "字", "Characters"],
  ["read", "读", "Read"],
  ["culture", "文化", "Culture"],
  ["turn", "轮到你", "Your turn"],
  ["check", "我会了吗", "Can I do it?"],
];
const STEP_PY = { listen: "tīng", notice: "kàn", practice: "liàn", words: "cí", chars: "zì", read: "dú", culture: "wénhuà", turn: "lúndào nǐ", check: "wǒ huì le ma" };
export function stepName(k, zhName, en, withPy = false) {
  return `<span lang="zh-Hans" class="zh-label">${zhBare(zhName)}</span>${withPy ? ` <span class="py muted" lang="zh-Latn-pinyin">${STEP_PY[k]}</span>` : ""} <span class="en-label">${en}</span>`;
}

const READ_CPM = { hsk1: 45, hsk2: 70, hsk3: 110 };   // characters per minute, careful reading with questions
const VOCAB_VOICE = "SERENA";

// ---------- honest time estimate (minutes), from the content itself ----------
function linesSeconds(lines) {
  return lines.reduce((s, [who, z]) => s + (duration(audio(person(who).voice, z)) || hanChars(z).length / 3.2 + 0.8), 0);
}
function exSeconds(ex) {
  const n = (ex.items || ex.pairs || ex.chars || []).length;
  return ({ choice: 25, listen: 35, gap: 45, order: 45, match: 12, say: 50, tone: 30, pychar: 20, write: 90 }[ex.type] || 0) * n
    + (ex.type === "build" ? 240 : 0) + 30;
}
// Seconds per step (1 Listen … 9 Can I do it?), so sittings can be split honestly (D63).
export function stepSeconds(L) {
  const t = Array(9).fill(0);
  const e = L.listen;
  t[0] += linesSeconds(e.lines) * 4 + (e.questions.length + 1) * 30 + 60;
  for (const x of e.more || []) t[0] += linesSeconds(x.lines) * 3 + 30;
  for (const g of L.notice.grammar) t[1] += words(g.body + (g.watch || "")) / 3.3 + (g.examples || []).length * 15 + 40;
  if (L.notice.tone) t[1] += 90 + (L.notice.tone.words || []).length * 10 + (L.notice.tone.check || []).length * 30;
  for (const ex of L.practice) t[2] += exSeconds(ex);
  const nWords = L.words.reduce((a, g) => a + g.items.length, 0);
  t[3] += nWords * 18 + 90;
  const ch = L.chars;
  t[4] += (ch.cards || []).length * 75 + (ch.write || []).length * 90 + (ch.check || []).length * 20 + 60;
  t[5] += (hanChars(JSON.stringify(L.read.doc)).length / READ_CPM[L.level]) * 60 * 1.5 + L.read.questions.length * 40 + 60;
  t[6] += (words(L.culture.body.join(" ")) / 200) * 60 + 60;
  t[7] += 420 + L.turn.writing.max * 10 + 120;
  t[8] += 120;
  return t;
}
export function lessonMinutes(L) {
  if (!L) return 0;
  const s = stepSeconds(L).reduce((a, b) => a + b, 0);
  return Math.max(5, Math.round(s / 60 / 5) * 5);
}
// Contiguous sittings: the fewest (up to 4) whose longest is at most ~65 min, split to keep
// the longest as short as possible (the Characters step alone can take most of an hour).
export function lessonSittings(L) {
  const t = stepSeconds(L).map((x) => (Number.isFinite(x) ? x : 0));
  let best = null;
  const walk = (start, k, parts) => {
    if (k === 1) {
      const all = [...parts, [start, 8]];
      const max = Math.max(...all.map(([a, b]) => t.slice(a, b + 1).reduce((x, y) => x + y, 0)));
      if (!best || max < best.max) best = { max, all };
      return;
    }
    for (let e = start; e <= 8 - (k - 1); e++) walk(e + 1, k - 1, [...parts, [start, e]]);
  };
  for (let k = 1; k <= 4; k++) {
    best = null; walk(0, k, []);
    if (best.max <= 65 * 60) break;
  }
  return best.all.map(([a, b]) => [a + 1, b + 1]);
}
function sittingsText(L) {
  const p = lessonSittings(L);
  if (p.length === 1) return "one sitting";
  const parts = p.map(([a, b]) => (a === b ? `${a}` : `<span class="nobr">${a}–${b}</span>`));   // a range never wraps after its dash (Audit 02 §6)
  return `${["", "one", "two", "three", "four"][p.length]} sittings: steps ${parts.slice(0, -1).join(", ")}, then ${parts.at(-1)}`;
}

// ---------- grammar box ----------
function grammarBox(g, ctx) {
  const tbl = g.table ? `<div class="gtable-wrap" tabindex="0" role="region" aria-label="${esc(plain(g.title))}: table"><table class="gtable${g.table.head.length >= 3 ? " stack" : ""}">${g.table.caption ? `<caption class="visually-hidden">${md(g.table.caption)}</caption>` : ""}<thead><tr>${g.table.head.map((h) => (h ? `<th scope="col">${md(h)}</th>` : "<td></td>")).join("")}</tr></thead><tbody>${g.table.rows.map((r) => `<tr>${r.map((c, k) => { const th = g.table.head.length >= 3 ? ` data-th="${esc(plain(g.table.head[k] || ""))}"` : ""; const cell = (g.table.zhCols || [0]).includes(k) ? zhs(c) : md(c); return !k && !g.table.head[0] ? `<th scope="row"${th}>${cell}</th>` : `<td${th}>${cell}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const ex = (g.examples || []).map(([who, z, en]) => {
    const id = audio(person(who).voice, z);
    return `<li class="ex">${play(id, "Listen: " + plain(en))}<span><span class="zh zl" lang="zh-Hans">${zh(z)}</span><span class="en" lang="en">${md(en)}</span></span></li>`;
  }).join("");
  return `<section class="grammar"><h3>${md(g.title)}</h3>
${g.formula ? `<p class="formula">${formula(g.formula)}</p>` : ""}
${g.body.split("\n\n").map((p) => `<p>${md(p)}</p>`).join("")}
${tbl}
${ex ? `<p class="small muted" style="margin:var(--s3) 0 0">From the conversation:</p><ul class="examples">${ex}</ul>` : ""}
${g.watch ? `<div class="watch">${icon("tip")}<p><b>Watch out.</b> ${md(g.watch)}</p></div>` : ""}
</section>`;
}
// A pattern formula: "Subject + [[叫]] + name" → colored slots; English slots and Chinese parts.
// " · " separates two formulas on one line ("Subject + [[姓]] + surname · Subject + [[叫]] + full name"): each
// becomes its own row of slots (Audit 02 §4: the "·" used to land inside one slot, "surname · Subject").
export function formula(f) {
  // each "+" travels with the slot after it (.f-next), so a wrapped row never ends on a dangling "+" (Audit 04 C6)
  const rows = String(f).split(/\s+·\s+/).map((one) => one.split(/\s*\+\s*/).map((part, i) => {
    const isZh = /\[\[/.test(part);
    const slot = `<span class="slot${isZh ? " slot-zh" : ""} s${i % 4}">${md(part.trim())}</span>`;
    return i ? `<span class="f-next"><span class="plus" aria-hidden="true">+</span><span class="visually-hidden"> plus </span>${slot}</span>` : slot;
  }).join(""));
  return rows.length === 1 ? rows[0] : rows.map((r) => `<span class="f-row">${r}</span>`).join('<span class="visually-hidden">; or: </span>');
}

// ---------- tone focus box (DESIGN §6) ----------
function toneBox(t, ctx) {
  const pics = (t.contours || []).map((c) => `<figure class="tf-pic">${tonePic(c)}<figcaption>${esc(c.map((x) => x || "light").join(" + "))}${c.length === 2 && c[0] === 3 && c[1] === 3 ? " (said 2 + 3)" : ""}</figcaption></figure>`).join("");
  const ws = (t.words || []).map(([z, en]) => {
    const id = audio("SERENA", z, "word");
    const tones = toneUnits(z).map(toneOf);
    return `<li class="tf-word">${play(id, "Listen: " + plain(en))}<span class="zh" lang="zh-Hans">${zh(z)}</span><span class="tf-mini" aria-hidden="true">${tonePic(tones, { guides: false })}</span><span class="en">${md(en)}</span></li>`;
  }).join("");
  const chk = t.check ? exercise({ type: "tone", title: t.checkTitle || "Tone check: which tones do you hear?", items: t.check.map((z) => ({ zh: z })) }, ctx) : "";
  const drill = t.drill ? `<p class="tf-link"><a class="btn btn-secondary btn-sm" href="../tones.html#${esc(t.drill)}">${icon("wave")} ${esc(t.drillLabel || "Practice this in the tone gym")}</a></p>` : "";
  return `<section class="tonefocus" aria-labelledby="tf-h"><h3 id="tf-h">${icon("wave")} <span>Tone focus: ${md(t.title)}</span></h3>
<div class="tf-pics">${pics}</div>
${t.body.split("\n\n").map((p) => `<p>${md(p)}</p>`).join("")}
${ws ? `<ul class="tf-words">${ws}</ul>` : ""}
${drill}
${chk}
</section>`;
}

// ---------- character card (DESIGN §6) ----------
const HANDWRITING = (() => {
  const s = new Set();
  for (const f of ["handwritten2025-hsk1-2.txt", "handwritten2025-hsk3.txt"]) {
    try { for (const c of fs.readFileSync(path.join(ROOT, "data", "raw", "krmanik", f), "utf8")) if (isHan(c)) s.add(c); } catch { /* list not present */ }
  }
  return s;
})();
export const isHandwriting = (c) => HANDWRITING.has(c);
const HANZI = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "data", "hanzi.json"), "utf8")).chars || {}; } catch { return {}; } })();
// sound families (Sixty Radicals): family id → member characters, HSK characters first
const FAMILY = (() => {
  const f = {};
  for (const [c, x] of Object.entries(HANZI)) if (x.family) (f[x.family.id] ||= []).push([c, x.level || 9]);
  for (const k in f) f[k] = f[k].sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  return f;
})();
const MATCH = { same: "it sounds the same", tone: "same syllable, different tone", rhyme: "close (same rhyme)" };
// How a sound part's reading compares with the character's, worked out here from the two pinyin syllables. The data's
// own "match" field counted j and x (见 jiàn → 现 xiàn) as the same sound (Audit 04 E5), so it isn't used.
const INITIALS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];
function soundMatch(from, to) {
  const bare = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/v/g, "ü");
  const split = (x) => { const b = bare(x), i = INITIALS.find((k) => b.startsWith(k)) || ""; return [i, b.slice(i.length)]; };
  if (from === to) return "same";
  const [fi, ff] = split(from), [ti, tf] = split(to);
  if (fi === ti && ff === tf) return "tone";
  return ff === tf && ff ? "rhyme" : "far";
}
// Which sound parts a card may name (Audit 04 E6/E7): Dong Chinese marks the part as the sound part ("sound" or
// "sound+meaning"), its reading is still close to the character's (same, tone or rhyme), and no other role
// (iconic, simplified-form stand-in, remnant) makes the analysis doubtful. Otherwise the card says nothing:
// 分 (八 + 刀, a meaning compound) and 国 (囗 + 玉) lose the row. qa/zh_lint.mjs checks the built cards.
export function soundPartOK(ch, py) {
  const info = HANZI[ch] || {}, ph = info.phonetic;
  if (!ph || !ph.part) return null;
  const comp = (info.components || []).find((k) => k.c === ph.part);
  if (!comp || !["sound", "sound+meaning"].includes(comp.role)) return null;
  const r = (HANZI[ph.part] && HANZI[ph.part].readings) || [];
  const from = r.find((y) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(y)) || r[0] || ph.py;
  const m = soundMatch(from, py);
  return MATCH[m] ? { part: ph.part, from, m } : null;
}

/** The facts a character card shows. Content wins over data/hanzi.json field by field:
 *  parts [[comp, note]], radical "note" | false, sound "note" | false, family false, memory "note". */
export function charFacts(c) {
  const ch = c.ch, info = HANZI[ch] || {};
  // The data's components and sound parts sometimes come from the traditional form (習 彗, 電 雨, 會 合);
  // show only parts that are visible in the simplified character's decomposition.
  const dec = info.decomposition || "";
  const visible = (x) => !dec || dec.includes(x);
  const toned = (x) => { const r = (HANZI[x] && HANZI[x].readings) || []; return r.find((y) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(y)) || r[0] || ""; };
  const comps = (info.components || []).filter((k) => visible(k.c));
  // the radical and sound rows below say which part does what, so a part's line is just its meaning (+ sound)
  const okSound = soundPartOK(ch, c.py || toned(ch));
  const parts = c.parts || comps.map((k) => [k.c, `${k.gloss || ""}${okSound && okSound.part === k.c && (toned(k.c) || k.py) ? ` <<${toned(k.c) || k.py}>>` : ""}`]);
  let radical = null;
  if (c.radical !== false) {
    if (typeof c.radical === "string") radical = c.radical;
    else if (info.radical && info.radical !== ch && visible(info.radical)) {
      let rn = info.radicalName;
      // The radical-name list maps the form 月 to 肉月旁 ("body") whatever the character. Keep that name only where the
      // sources say the 月 is flesh; a moon 月 (期, 望) is 月字旁; otherwise (朋: two strings of shells, 服: a boat)
      // the card names no radical meaning at all (Audit 04 E8).
      if (rn && rn.id === "flesh") {
        const gl = ((info.components || []).find((k) => k.c === info.radical) || {}).gloss || "";
        rn = /\b(meat|flesh)\b|肉/i.test(`${gl} ${info.origin || ""}`) ? rn : /^moon\b/i.test(gl) ? { ...rn, name: "moon", cn: "月字旁", cnPy: "yuèzìpáng" } : null;
      }
      const g = (comps.find((k) => k.c === info.radical) || {}).gloss || (rn && rn.name) || "";
      // a "…旁" name is for the left-side form; don't give it when the radical sits elsewhere (您: 心 below)
      const nameFits = rn && rn.cn && (!rn.cn.endsWith("旁") || (dec[0] === "⿰" && [...dec][1] === info.radical));
      // a radical with no meaning to give (丿, 亅, 匸 …) is a dictionary-lookup fact, not a learning aid: skip it
      if (g || nameFits) radical = `[[=${info.radical}]] ${g}${nameFits ? `, called [[=${rn.cn}]] <<${rn.cnPy}>>` : ""}`;
    }
  }
  let sound = null;
  if (c.sound !== false) {
    // a content sound note must say where the analysis comes from (soundSrc, e.g. 《说文》), qa/zh_lint.mjs
    if (typeof c.sound === "string") sound = c.soundSrc ? `${c.sound} ([[=${c.soundSrc}]])` : c.sound;
    else {
      const ok = soundPartOK(ch, c.py || toned(ch));
      if (ok && visible(ok.part)) sound = `[[=${ok.part}]] <<${ok.from}>> → <<${c.py || toned(ch)}>>: ${MATCH[ok.m]}`;
    }
  }
  let family = null;
  if (c.family !== false && info.family && FAMILY[info.family.id] && FAMILY[info.family.id].length > 1) {
    family = { part: info.family.part, py: info.family.py, members: FAMILY[info.family.id].slice(0, 6) };
  }
  return { parts, radical, sound, family, memory: c.memory || info.memory || null, strokes: info.strokes || null, gloss: info.gloss };
}

function problemNoWord(c, L) {
  throw new Error(`lesson ${L.id}: character card ${c.ch} is taught as ${c.py}, not as the engine reads it alone (${syllables(c.ch)[0]}): give it a word (word: "…") for its sound`);
}
function charCard(c, L, ctx) {
  const ch = c.ch;
  const hw = hwData(ch);
  const F = charFacts(c);
  const py = c.py || readings(ch)[0] || "";
  const mean = c.mean || F.gloss || "";
  const strokes = hw ? hw.strokes.length : F.strokes;
  const inWords = ctx.wordsWith(ch, L.id).slice(0, 6);
  const id = audio("SERENA", c.word ? c.word : `{${ch}|${py}}`, c.word ? "word" : "syllable");
  const facts = [
    F.radical ? ["Radical", F.radical] : null,
    F.sound ? ["Sound part", F.sound] : null,
    F.family ? ["Sound family", `${F.family.members.map((m) => `[[=${m}]]`).join(" ")} (all with [[=${F.family.part}]] <<${F.family.py}>>)`] : null,
  ].filter(Boolean);
  return `<article class="charcard" id="cc-${esc(ch)}">
<div class="cc-big"><span class="kai" lang="zh-Hans">${esc(ch)}</span>${hw ? `<div class="cc-anim" data-hw="${esc(ch)}" hidden></div>` : ""}</div>
<div class="cc-body">
  <p class="cc-head"><span class="py cc-py" lang="zh-Latn-pinyin"><span class="${tclass(py)}">${esc(py)}</span></span> ${play(id, "Listen: " + plain(mean))} <span class="cc-mean">${md(mean)}</span></p>
  ${F.parts.length ? `<ul class="cc-parts">${F.parts.map(([p, note]) => `<li><span class="kai cc-part" lang="zh-Hans">${esc(p)}</span><span>${md(note)}</span></li>`).join("")}</ul>` : ""}
  ${facts.length ? `<dl class="cc-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${md(v)}</dd></div>`).join("")}</dl>` : ""}
  ${F.memory ? `<p class="cc-memory">${icon("tip")}<span>${md(F.memory)}</span></p>` : ""}
  <p class="cc-meta">${strokes ? `${strokes} stroke${strokes === 1 ? "" : "s"}` : ""}${inWords.length ? ` · In this course: ${inWords.map((w) => zhs(w, "zi")).join("、")}` : ""}</p>
  <div class="btn-row cc-actions">${hw ? `<button class="btn btn-secondary btn-sm" type="button" data-strokes="${esc(ch)}">${icon("brush")} Show strokes</button>` : ""}${HANDWRITING.has(ch) && (L.chars.write || []).includes(ch) ? `<a class="btn btn-ghost btn-sm" href="#write-${esc(ch)}">${icon("pen")} Write it</a>` : ""}</div>
</div></article>`;
}

// ---------- reading genres ----------
export function readingDoc(r, ctx, voiced = false) {
  const d = r.doc;
  if (r.genre === "chat") {
    return `<div class="doc chat" lang="zh-Hans">${d.title ? `<div class="chat-title">${zh(d.title)}</div>` : ""}${d.messages.map((m) => `<div class="bubble${m.me ? " me" : ""}"${voiced ? ` data-line="${chatClip(m)}"` : ""}><span class="from">${zh(m.from)}</span><span class="zl">${zh(m.text)}</span>${m.time ? `<time>${esc(m.time)}</time>` : ""}</div>`).join("")}</div>`;
  }
  if (r.genre === "profile") {
    return `<div class="doc profile" lang="zh-Hans"><div class="pic" aria-hidden="true">${zhBare(d.initial || "")}</div><div><h3>${zh(d.name)}</h3>${d.lines.map((l) => `<p class="zl">${zh(l)}</p>`).join("")}</div></div>`;
  }
  if (r.genre === "form" || r.genre === "card") {
    return `<div class="doc form" lang="zh-Hans"><h3>${zh(d.title)}</h3><dl>${d.fields.map(([k, v]) => `<dt>${zh(k)}</dt><dd>${zh(v)}</dd>`).join("")}</dl>${d.note ? `<p class="small zl">${zh(d.note)}</p>` : ""}</div>`;
  }
  if (r.genre === "notice" || r.genre === "sign") {
    return `<div class="doc notice" lang="zh-Hans"><h3>${zh(d.title)}</h3>${d.paras.map((p) => `<p class="zl">${zh(p)}</p>`).join("")}</div>`;
  }
  return `<div class="doc text" lang="zh-Hans">${d.title ? `<h3>${zh(d.title)}</h3>` : ""}${d.paras.map((p) => `<p class="zl">${zh(p)}</p>`).join("")}</div>`;
}
function chatClip(m) {
  if (!m.who) throw new Error(`chat message from ${m.from} needs a who (the sender's voice)`);
  return audio(person(m.who).voice, m.text);
}
export function readingPlain(r) {
  const d = r.doc;
  if (r.genre === "chat") return d.messages.map((m) => m.text).join("");
  if (r.genre === "profile") return [d.name, ...d.lines].join("。");
  if (r.genre === "form" || r.genre === "card") return [d.title, ...d.fields.map(([k, v]) => `${k}：${v}。`)].join("");
  return [d.title || "", ...d.paras].join("");
}

// ---------- page ----------
export function renderLesson(L, ctx) {
  resetExercises();
  ctx.itemCards = false;
  ctx.lessonId = L.id;
  const depth = 1;
  const lv = ctx.course.levels.find((x) => x.id === L.level);
  const unit = lv.units.find((u) => u.n === L.unit);
  const idx = unit.lessons.findIndex((x) => x.id === L.id);
  const all = ctx.course.levels.flatMap((l) => l.units.flatMap((u) => u.lessons.map((x) => ({ ...x, unit: u }))));
  const pos = all.findIndex((x) => x.id === L.id);
  const next = all[pos + 1];
  const nextBuilt = next && ctx.lessons[next.id];
  // the last lesson of a unit leads to its test; a review unit's lesson leads to the level exam
  const examNext = idx === unit.lessons.length - 1 && unit.review && ctx.tests[lv.exam.id];
  const testNext = idx === unit.lessons.length - 1 && ctx.tests[`u${unit.n}`];
  const minutes = lessonMinutes(L);
  ctx.setNewWords(L);

  // 复习 cards: every vocabulary item, every new character, the lesson's patterns
  const vocabCards = [];
  for (const g of L.words) for (const [z, en] of g.items) vocabCards.push(ctx.card(z, en, L.id, "word", VOCAB_VOICE));
  // A character taught in a reading the engine doesn't give it alone (兴 xìng, not xīng) plays its word (高兴), as its
  // lesson card does: a clip of the character alone is keyed to the character, whatever reading it was made for
  // (Audit 02 E3).
  // A polyphone the engine can't read alone (还 hái/huán, 得 de/dé/děi) is voiced with the card's own reading.
  const alone = (ch) => { const P = zhProblems(), n = P.length, s = syllables(ch)[0]; if (P.length > n) { P.length = n; return null; } return s; };
  const charCards = (L.chars.cards || []).map((c) => { const a = c.py ? alone(c.ch) : undefined; return ctx.card(c.ch, c.mean, L.id, "char", "SERENA", { py: c.py || readings(c.ch)[0], write: HANDWRITING.has(c.ch), say: a === null ? `{${c.ch}|${c.py}}` : c.py && c.py !== (a || "").toLowerCase() ? c.word || problemNoWord(c, L) : undefined }); });

  const sec = {};
  // 1 听 Listen
  const dlg = dialogue(L.listen.lines);
  resetShown();
  const more = (L.listen.more || []).map((m) => { const d = dialogue(m.lines); return `<h3 style="margin-top:var(--s6)">${md(m.title)}</h3><p class="situation">${md(m.situation)}</p>${player(d.ids, L.level)}<div class="hide-en" data-dialogue>${d.html}</div>${transcript(m.lines)}${m.questions ? exercise({ type: "choice", title: `Answer the questions: ${m.title}`, items: m.questions }, ctx) : ""}`; }).join("");
  sec.listen = `<div class="scene-img">${ctx.img(L.image.id, L.image.alt, depth, { eager: true })}</div>
<p class="situation">${md(L.listen.situation)} <span class="register">${icon("people", ' style="width:16px;height:16px"')} ${md(L.register)}</span></p>
<p class="callout info">${icon("ear")}<span><b>First listen without the text.</b> Press “Play all” and answer the first question. Then show the characters and listen again.</span></p>
${exercise({ type: "choice", title: L.listen.gist.q, items: [{ ...L.listen.gist, q: "Your answer:" }] }, ctx, { number: false })}
${player(dlg.ids, L.level, { zhOff: true })}
<div class="hide-en hide-zh" data-dialogue>${dlg.html}</div>
${transcript(L.listen.lines)}
${exercise({ type: "choice", title: "Listen again and answer.", items: L.listen.questions }, ctx)}
${more}`;

  // 2 看 Notice
  resetShown();
  sec.notice = L.notice.grammar.map((g) => grammarBox(g, ctx)).join("\n") + (L.notice.tone ? toneBox(L.notice.tone, ctx) : "");

  // 3 练 Practice
  resetShown();
  sec.practice = L.practice.map((ex) => exercise(ex, ctx)).join("\n");

  // 4 词 Words
  const allVocab = L.words.flatMap((g) => g.items);
  const vIds = [];
  resetShown();
  sec.words = `${player([], L.level, { label: "Play all words", vocab: true }).replace('data-player=""', 'data-player="__VOCAB__"')}
<div class="hide-en-off" data-vocab>${L.words.map((g) => `<section class="vocab-group"><h3>${g.zh ? `${zhs(g.zh, "zi")} ` : ""}<span class="en-label">${esc(g.group)}</span></h3><ul class="vocab">${g.items.map(([z, en, note]) => { const id = audio(VOCAB_VOICE, z, "word"); vIds.push(id); const e = wordEntry(plainZh(z)); const mw = note?.mw || e?.mw; return `<li>${play(id, "Listen: " + plain(en))}<span><span class="zh" lang="zh-Hans">${zh(z)}</span>${note?.pos || e?.pos ? ` <span class="pos">${esc(note?.pos || e?.pos)}</span>` : ""}<span class="en" lang="en">${md(en)}${mw ? ` · measure word ${zhs(mw, "zi")}` : ""}</span></span></li>`; }).join("")}</ul></section>`).join("")}</div>
<p class="callout info">${icon("cards")}<span>These words join your <a href="../review.html"><span lang="zh-Hans">复习</span> Review</a> deck when you finish this step: do the quick check below, or press <i>Next</i> at the bottom.</span></p>
${exercise({ type: "match", title: "Quick check: match the words.", pairs: (L.wordsCheck || shuffle(allVocab, L.id).slice(0, 6)).map(([z, en]) => [z, en]) }, ctx)}`;
  sec.words = sec.words.replace("__VOCAB__", vIds.join(","));

  // 5 字 Characters
  const C = L.chars;
  resetShown();
  sec.chars = `<p>${md(C.intro || "Each card shows a character's parts, a way to remember it, and its strokes. Tap a card's sound button, then <i>Show strokes</i>.")}</p>
<div class="charcards">${(C.cards || []).map((c) => charCard(c, L, ctx)).join("")}</div>
${C.spotlight ? `<section class="spotlight"><h3>${icon("blocks")} <span>${md(C.spotlight.title)}</span></h3>${C.spotlight.body.split("\n\n").map((p) => `<p>${md(p)}</p>`).join("")}${C.spotlight.chars ? `<ul class="spot-chars">${C.spotlight.chars.map(([c, note]) => `<li><span class="kai" lang="zh-Hans">${esc(c)}</span><span>${md(note)}</span></li>`).join("")}</ul>` : ""}</section>` : ""}
${C.check ? exercise({ type: "pychar", title: C.checkTitle || "Recognition check: characters and pinyin.", items: C.check }, ctx) : ""}
${C.write && C.write.length ? exercise({ type: "write", title: "Write it: trace, then from memory.", chars: C.write }, ctx) : ""}`;

  // 6 读 Read
  const readAudio = L.read.voice === false ? null : L.read.genre === "chat" ? L.read.doc.messages.map(chatClip).join(",") : audio("NARRATOR", readingPlain(L.read));
  resetShown();
  sec.read = `<p class="situation">${md(L.read.intro)}</p>
<div class="reading"><div class="genre-label">${esc(L.read.label || L.read.genre)}</div>${readingDoc(L.read, ctx, L.read.voice !== false)}
${readAudio ? `<div class="player" data-player="${readAudio}" style="margin-top:var(--s3)"><button class="btn btn-secondary btn-sm" type="button" data-play-all>${icon("play")} Listen to the text</button>${speedButtons()}</div>` : ""}
<p class="small muted" style="margin-top:var(--s2)">Words with a dotted underline have a translation: tap or hover.</p></div>
${exercise({ type: "choice", title: "Answer the questions about the text.", items: L.read.questions }, ctx)}`;

  // 7 文化 Culture
  const c = L.culture;
  resetShown();
  sec.culture = `<article class="culture"><h3>${md(c.title)}</h3>${c.body.map((p) => `<p>${md(p)}</p>`).join("")}
${c.elsewhere ? `<div class="elsewhere"><p style="margin:0"><b>Elsewhere:</b> ${md(c.elsewhere)}</p></div>` : ""}
${c.sources ? `<div class="sources"><p style="margin:0 0 4px;font-weight:700">Sources</p><ul>${c.sources.map((s) => `<li>${md(s)}</li>`).join("")}</ul></div>` : ""}</article>
${c.check ? exercise({ type: "choice", title: "Check: what did you learn?", items: c.check }, ctx) : ""}`;

  // 8 轮到你 Your turn
  const rp = L.turn.roleplay;
  const model = dialogue(rp.model);
  const w = L.turn.writing;
  const wkey = `write-${L.id}`;
  resetShown();
  const aiName = rp.ai.name || rp.partner.name;
  sec.turn = `<section class="panel"><h3>${icon("people", ' style="width:24px;height:24px;vertical-align:-5px;color:var(--cinnabar)"')} Role play: ${md(rp.title)}</h3>
<p>${md(rp.situation)}</p>
<div class="roles"><div class="role you"><h4>You</h4><ol>${rp.you.map((s) => `<li>${md(s)}</li>`).join("")}</ol></div>
<div class="role"><h4>${md(rp.partner.name)}</h4><ol>${rp.partner.steps.map((s) => `<li>${md(s)}</li>`).join("")}</ol></div></div>
<h4 class="h4">1. Listen to a model</h4>
<p class="small muted">One way the conversation could go. Listen, then try it yourself without looking.</p>
${player(model.ids, L.level, { label: "Play the model" })}
<div class="hide-en" data-dialogue>${model.html}</div>
${transcript(rp.model)}
<h4 class="h4">2. Record yourself</h4>
<p class="small">Say your part aloud (pause the model after each of ${md(rp.partner.name)}'s lines), or answer the steps in the role card. Then play it back and compare.</p>
<div class="recorder" data-recorder><button class="btn btn-secondary btn-sm" type="button" data-rec>${icon("mic")} Record</button><span class="small muted" data-rec-status aria-live="polite"></span></div>
<h4 class="h4">3. Practice with an AI partner (optional)</h4>
<p class="small">Copy this prompt into ChatGPT or Claude, switch on voice mode, and have the conversation. It plays ${md(aiName)} only.</p>
<ul class="small ai-words"><li>Stuck? Say <b><span lang="zh-Hans">帮助</span></b> (<span lang="zh-Latn-pinyin">bāngzhù</span>) or “help”: you get a hint in English, then the role play carries on.</li><li>Finished? Say <b><span lang="zh-Hans">结束</span></b> (<span lang="zh-Latn-pinyin">jiéshù</span>) or “finish”: you get feedback in English on what went well, your mistakes, and useful phrases.</li></ul>
<div class="prompt-box" lang="en" tabindex="0" role="region" aria-label="AI partner prompt" data-prompt>${aiPrompt(L, rp)}</div>
<div class="btn-row" style="margin-top:var(--s3)"><button class="btn btn-secondary btn-sm" type="button" data-copy>${icon("copy")} Copy prompt</button></div>
</section>
<section class="panel"><h3>${icon("pen", ' style="width:24px;height:24px;vertical-align:-5px;color:var(--indigo)"')} Writing: ${md(w.title)}</h3>
<p>${md(w.task)}</p><p class="small muted">${w.min}–${w.max} characters.${L.unit <= 2 ? " Type in characters with a pinyin keyboard; pinyin is fine too in Units 0–2." : " Type in characters with a pinyin keyboard."}</p>
<label class="field" for="${wkey}">Your text</label><textarea id="${wkey}" lang="zh-Hans" data-save="${wkey}" data-min="${w.min}" data-max="${w.max}" data-count="zh" rows="5"></textarea><div class="wordcount" data-wc aria-live="polite"></div>
<details class="model"><summary>Show a model answer</summary><div>${w.model.map((p) => `<p class="zh zl" lang="zh-Hans">${zh(p)}</p>`).join("")}${w.modelEn ? `<p class="small muted">${md(w.modelEn)}</p>` : ""}</div></details>
<p style="margin:var(--s4) 0 0;font-weight:700">Check your text:</p><ul class="checklist">${w.checklist.map((cl, k) => `<li><label><input type="checkbox" data-save="${wkey}-c${k}"> <span>${md(cl)}</span></label></li>`).join("")}</ul>
</section>`;

  // 9 我会了吗 Can I do it?
  const nextHref = examNext ? `../test/${lv.exam.id}.html` : testNext ? `../test/unit-${unit.n}.html` : nextBuilt ? `${next.id}.html` : "../index.html";
  const nextLabel = examNext ? `Next: the ${lv.exam.en}` : testNext ? `Next: unit ${unit.n} test` : nextBuilt ? `Next lesson: ${next.id.replace("-", ".")}` : "Back to the course map";
  sec.check = `<p>Read each statement and be honest: anything marked <i>almost</i> or <i>not yet</i> goes into <span lang="zh-Hans">复习</span> Review so it comes back soon.</p>
<ol class="selfcheck" data-selfcheck>${L.selfCheck.map((s, i) => `<li data-sc="${i}"><div class="stmt" id="sc-${i}">${md(s)}</div><div class="chips" role="group" aria-labelledby="sc-${i}">
<button class="chip c-yes" type="button" data-v="2" aria-pressed="false">${icon("check")}<span lang="zh-Hans">我会了</span> I can</button>
<button class="chip c-almost" type="button" data-v="1" aria-pressed="false"><span lang="zh-Hans">差不多</span> Almost</button>
<button class="chip c-no" type="button" data-v="0" aria-pressed="false"><span lang="zh-Hans">还不会</span> Not yet</button></div></li>`).join("")}</ol>
<div class="summary-card" data-summary hidden><h3>Lesson finished</h3><p data-summary-text></p>
<div class="btn-row"><a class="btn btn-primary" href="${nextHref}">${esc(nextLabel)} ${icon("arrowR")}</a><a class="btn btn-secondary" href="../index.html">${icon("map")} Course map</a></div></div>
<div class="btn-row" style="margin-top:var(--s5)" data-finish-row><button class="btn btn-primary" type="button" data-finish>${icon("check")} Finish the lesson</button></div>`;

  const N = STEPS.length;
  const stepsHtml = STEPS.map(([k, z, en], i) => `<section class="step${i ? "" : " active"}" id="step-${i + 1}" data-step="${i + 1}" aria-labelledby="h-${k}">
<div class="step-head"><span class="num">Step ${i + 1} of ${N}</span><h2 id="h-${k}">${stepName(k, z, en, true)}</h2></div>
<p class="instr">${md(L.instructions?.[k] || DEFAULT_INSTR[k])}</p>
${sec[k]}
<nav class="step-nav" aria-label="Step navigation">${i > 0 ? `<a class="btn btn-secondary" href="#step-${i}" data-go="${i}">${icon("arrowL")} Back</a>` : `<a class="btn btn-secondary" href="../unit/${unit.n}.html">${icon("arrowL")} Unit ${unit.n}</a>`}${i < N - 1 ? `<a class="btn btn-primary" href="#step-${i + 2}" data-go="${i + 2}">Next: <span lang="zh-Hans">${zhBare(STEPS[i + 1][1])}</span> ${STEPS[i + 1][2]} ${icon("arrowR")}</a>` : ""}</nav>
</section>`).join("\n");

  const stepper = `<aside class="stepper" aria-label="Lesson steps">
<div class="stepper-mobile"><div class="label"><span data-step-label>Step 1 of ${N}</span><b data-step-name>${stepName(...STEPS[0])}</b><div class="segbar" aria-hidden="true">${STEPS.map(() => "<i></i>").join("")}</div></div>
<button class="btn btn-ghost btn-sm" type="button" aria-expanded="false" aria-controls="steps-panel" data-steps-toggle>${icon("menu")} All steps</button></div>
<div class="steps-panel" id="steps-panel"><ol class="steps-list">${STEPS.map(([k, z, en], i) => `<li><a href="#step-${i + 1}" data-go="${i + 1}"><span class="dot">${i + 1}</span><span><span lang="zh-Hans" class="zh-label">${zhBare(z)}</span><small>${en}</small></span></a></li>`).join("")}</ol></div>
</aside>`;

  const draftNote = L.draft ? `<div class="callout warn" role="note">${icon("info")}<p><b>Draft lesson.</b> This is provisional sample content used to build and test the site. It will be rewritten when Unit ${unit.n} is built properly.</p></div>` : "";
  const body = `<div class="wrap" style="max-width:calc(1040px + 2 * var(--gutter))">${ctx.crumbs(depth, [["Course", "index.html"], [lv.label, `index.html#lv-${lv.id}`], [`Unit ${unit.n}`, `unit/${unit.n}.html`], [`${L.id.replace("-", ".")} <span lang="zh-Hans">${zhBare(L.title)}</span>`]])}
<header class="lesson-head">
  <div class="top"><span class="pill solid lvl-${L.level}">${lv.label}</span><span class="muted" style="font-weight:600">Unit ${unit.n} · Lesson ${L.id.replace("-", ".")}</span><span class="meta"><span>${icon("clock")}About ${minutes} minutes · ${sittingsText(L)}</span></span></div>
  <h1 class="zh-title" lang="zh-Hans">${zh(L.title)}</h1>
  <p class="sub">${esc(L.en)}</p>
  <div class="cando">${icon("target")}<p>${md(L.cando)}<span class="src">Goal of this lesson · CEFR ${esc(L.scales.join("; "))}</span></p></div>
  ${draftNote}
</header>
<div class="lesson-layout">
${stepper}
<div class="steps">${stepsHtml}</div>
</div>
</div>
<script type="application/json" id="lesson-data">${JSON.stringify({ id: L.id, title: plainZh(L.title), unit: unit.n, level: L.level, minutes, exercises: exerciseData(), vocab: vocabCards, chars: charCards, patterns: (L.teaches?.patterns || []).map((n) => "pat-" + n), next: nextHref, steps: STEPS.map((s) => [s[1], s[2]]) }).replace(/</g, "\\u003c")}</script>`;
  writeFile(`lesson/${L.id}.html`, ctx.layout({ title: `${L.id.replace("-", ".")} ${plainZh(L.title)}`, depth, page: "lesson", body, data: { lesson: L.id }, level: L.level, desc: plain(L.cando), hw: true }));
}

// The prompt is English instructions with Chinese samples; only spans are added, so the copied text is unchanged.
function promptMd(t) {
  return esc(plain(String(t))).replace(/([\p{Script=Han}，。？！、：；“”《》（）]+)/gu, '<span lang="zh-Hans">$1</span>');
}
function aiPrompt(L, rp) {
  const f = (k) => promptMd(rp.ai[k]);
  const lvl = { hsk1: "HSK 1, a beginner", hsk2: "HSK 2, an elementary learner", hsk3: "HSK 3, an intermediate learner" }[L.level];
  return `Let's practice Mandarin Chinese (Mainland Putonghua, simplified characters). I'm at ${lvl}. ${f("role")}

${f("scene")}

Rules:
- Speak only Chinese, in short turns (one or two sentences), using simple words for my level.${L.level === "hsk1" ? " Speak slowly and clearly." : ""}${L.unit <= 4 ? " After each of your turns, add the pinyin in parentheses." : ""}
- ${f("lead")}
- You play only this one person. Never speak for anyone else, and don't describe what other people say or do.
- If I make a mistake, don't stop me: repeat what I said correctly in your answer (for example: ${f("recast")}).
- ${f("twist")}
- When I say "<span lang="zh-Hans">帮助</span>" or "help", step out of the role play for a moment: in English, give me a short hint about what I could say next, with one or two short Chinese options in characters and pinyin, then continue the role play where we were.
- When I say "<span lang="zh-Hans">结束</span>" or "finish", stop the role play and give me feedback in English: 3 things I did well, up to 3 mistakes with corrections (characters and pinyin), and 3 useful phrases for next time.

Start now: ${f("start")}`;
}

const DEFAULT_INSTR = {
  listen: "Listen to the conversation, then answer the questions.",
  notice: "Read how it works. Play the examples and repeat them aloud.",
  practice: "Do the exercises in order. They get freer as you go.",
  words: "Listen to each word and repeat it. Then do the quick check.",
  chars: "Meet the new characters: their parts, their sound and their strokes.",
  read: "Read the text and answer the questions.",
  culture: "Read about the culture behind the language.",
  turn: "Now use it: do the role play, then write.",
  check: "Check yourself against the goal of the lesson.",
};
export { checkChoice };
