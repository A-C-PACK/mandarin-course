// CJK fonts, subset to the characters the built site actually uses (DESIGN §3; budget ≤ 600 KB).
//   Noto Sans SC 400  every Han character and full-width punctuation on the site (HTML + JS data)
//   Noto Sans SC 700  only characters that appear in bold contexts (<b>, <strong>, h1–h4)
//   Noto Serif SC 600 headings marked .zh-title / .serif
//   LXGW WenKai       character cards and handwriting models (.kai)
// Each face is split into unicode-range chunks (Decision D46): characters used by the same pages go in
// the same chunk, and chunks are merged greedily while that lowers the bytes + requests summed over
// all pages (see chunk()). A browser downloads only the chunks whose characters a page renders, so a
// lesson no longer pulls the whole course's character set (Unit 1 test: 340 KB → see PROGRESS D46).
// Every @font-face declares exactly its characters, so a character missing from the 700 subset falls
// back to the 400 face of the same family (synthetic bold) instead of another font.
// Each page preloads the Sans 400 chunks its own HTML needs, and the other faces' chunks of what it shows on opening
// (preloadFor; build.mjs replaces __SANS400__).
// Source fonts live in .cache/fonts: the build downloads any that are missing (tools/fetch_fonts.mjs). The subsetter
// is fontTools' pyftsubset: $PYFTSUBSET, else .cache/venv, else one on PATH, else a python3 that has fontTools and
// brotli; failing all of those the build makes .cache/venv itself (python3 -m venv + pip, pinned versions), so a
// clean checkout needs only Node and Python 3 (A3-C10). Subsets are cached by character set.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { fetchFonts } from "../tools/fetch_fonts.mjs";
import { ROOT } from "./lib.mjs";

const SRC = path.join(ROOT, ".cache", "fonts");
const CACHE = path.join(ROOT, ".cache", "subsets");
const VENV = path.join(ROOT, ".cache", "venv");
const FONTTOOLS = ["fonttools==4.66.1", "brotli==1.2.0"];   // the versions the course's subsets were made with
const runs = (cmd, args) => spawnSync(cmd, args, { stdio: "ignore" }).status === 0;
let PYFT = null;
// [command, ...leading args] that subsets a font
function subsetter() {
  if (PYFT) return PYFT;
  const venvPy = path.join(VENV, "bin", "python");
  if (process.env.PYFTSUBSET) PYFT = [process.env.PYFTSUBSET];
  else if (fs.existsSync(path.join(VENV, "bin", "pyftsubset"))) PYFT = [path.join(VENV, "bin", "pyftsubset")];
  else if (runs("pyftsubset", ["--help"]) && runs("python3", ["-c", "import brotli"])) PYFT = ["pyftsubset"];
  else if (runs("python3", ["-c", "import fontTools.subset, brotli"])) PYFT = ["python3", "-m", "fontTools.subset"];
  else {
    if (!runs("python3", ["--version"])) throw new Error("fonts: the build needs Python 3 (with venv and pip) to subset the Chinese fonts, or PYFTSUBSET=/path/to/pyftsubset");
    console.log(`fonts: setting up ${path.relative(ROOT, VENV)} (${FONTTOOLS.join(", ")}) …`);
    execFileSync("python3", ["-m", "venv", VENV], { stdio: "inherit" });
    execFileSync(venvPy, ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", ...FONTTOOLS], { stdio: "inherit" });
    PYFT = [path.join(VENV, "bin", "pyftsubset")];
  }
  return PYFT;
}
const FACES = {
  sans400: { file: "NotoSansSC-Regular.otf", family: "Noto Sans SC", weight: 400 },
  sans700: { file: "NotoSansSC-Bold.otf", family: "Noto Sans SC", weight: 700 },
  serif600: { file: "NotoSerifSC-SemiBold.otf", family: "Noto Serif SC", weight: 600 },
  kai400: { file: "LXGWWenKai-Regular.ttf", family: "LXGW WenKai", weight: 400 },
};
const CJK = /[\p{Script=Han}　-〿！-～‘’“”…—·]/u;
const PUNCT = "，。？！、：；“”‘’（）《》…—·～「」【】";

function cjkOf(text) { const s = new Set(); for (const c of text) if (CJK.test(c)) s.add(c); return s; }
function strip(html) { return html.replace(/<rt[^>]*>.*?<\/rt>/g, "").replace(/<[^>]+>/g, " "); }

const BYTES_PER_CHAR = 160;   // woff2, measured: Noto Sans SC ~140, LXGW WenKai ~210
const PER_FILE = 6000;        // ~1 KB woff2 header + a request in bytes; 6000 on the throttled crawl (4000 split a lesson's
                              // characters over 9 Sans 400 files once Unit 4 was in, 2.3 at 1.6 s; 2500 was worse; A3-C10)
const MAX_CHUNKS = 40;        // per face, whatever the cost model says (was 24: with Unit 4 the cap, not the cost, forced merges)
const RENDER_ON_LOAD = ["assets/gym.js"];

export async function buildFonts(dist) {
  // consumers: every HTML page, plus the scripts that render Chinese themselves
  const use = {};             // consumer -> { sans400: Set, sans700: Set, serif600: Set, kai400: Set }
  const sets = { sans400: new Set(), sans700: new Set(), serif600: new Set(), kai400: new Set() };
  const of = (who) => (use[who] ||= { sans400: new Set(), sans700: new Set(), serif600: new Set(), kai400: new Set() });
  const add = (who, k, chars) => chars.forEach((c) => { of(who)[k].add(c); sets[k].add(c); });
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) { if (!/^(audio|img|fonts|hw)$/.test(f)) walk(p); continue; }
      if (!/\.(html|js)$/.test(f) || f === "hanzi-writer.min.js") continue;
      const t = fs.readFileSync(p, "utf8");
      const who = path.relative(dist, p);
      add(who, "sans400", cjkOf(t));
      // the review deck and the tone gym draw their big characters in WenKai, the rest in Sans
      if (!f.endsWith(".html")) { if (f === "gym.js" || f === "deck.js") add(who, "kai400", cjkOf(t)); continue; }
      for (const m of t.matchAll(/<(b|strong|h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/g)) add(who, "sans700", cjkOf(strip(m[2])));
      for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\b(zh-title|serif)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) add(who, "serif600", cjkOf(strip(m[3])));
      for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\bkai\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) add(who, "kai400", cjkOf(strip(m[2])));
    }
  })(dist);
  // common punctuation is always available in Sans (text inserted by scripts, bold labels)
  add("(punctuation)", "sans400", new Set(PUNCT));
  add("(punctuation)", "sans700", new Set(PUNCT));
  const consumers = Object.keys(use).sort();
  const files = {}, sizes = {}, chunks = {};
  let css = "";
  fs.mkdirSync(CACHE, { recursive: true });
  for (const [k, face] of Object.entries(FACES)) {
    if (!sets[k].size) continue;
    const src = path.join(SRC, face.file);
    if (!fs.existsSync(src)) await fetchFonts([face.file]);
    const users = consumers.filter((w) => use[w][k].size);
    const parts = chunk([...sets[k]].sort(), users.map((w) => use[w][k]));
    files[k] = [];
    sizes[k] = 0;
    chunks[k] = [];
    parts.forEach((chars, i) => {
      const hash = crypto.createHash("sha1").update(face.file + chars.join("")).digest("hex").slice(0, 8);
      const stem = { sans: "noto-sans-sc", serif: "noto-serif-sc", kai: "lxgw-wenkai" }[k.replace(/\d+$/, "")];
      const name = `${stem}-${face.weight}.${hash}.woff2`;
      const cached = path.join(CACHE, name);
      if (!fs.existsSync(cached)) {
        const txt = path.join(CACHE, `${k}.txt`);
        fs.writeFileSync(txt, chars.join(""));
        const [cmd, ...pre] = subsetter();
        execFileSync(cmd, [...pre, src, `--text-file=${txt}`, "--layout-features=*", "--flavor=woff2", "--no-hinting", "--desubroutinize", `--output-file=${cached}`], { stdio: "pipe" });
      }
      fs.copyFileSync(cached, path.join(dist, "fonts", name));
      const size = fs.statSync(cached).size;
      files[k].push(name);
      sizes[k] += size;
      chunks[k].push({ name, chars: chars.join(""), size, pages: users.filter((w) => chars.some((c) => use[w][k].has(c))) });
      css += `@font-face{font-family:"${face.family}";src:url(../fonts/${name}) format("woff2");font-weight:${face.weight};font-style:normal;font-display:swap;unicode-range:${ranges(chars)}}\n`;
    });
  }
  // what each page downloads (the chunks its own HTML needs)
  const perPage = {};
  for (const w of consumers.filter((c) => c.endsWith(".html"))) {
    const need = Object.values(chunks).flat().filter((ch) => ch.pages.includes(w));
    perPage[w] = { files: need.length, KB: Math.round(need.reduce((a, ch) => a + ch.size, 0) / 1024) };
  }
  // a page's Sans 400 chunks, plus those of a script that draws Chinese as soon as the page loads (the tone
  // gym; measured: tones.html 1630 → 1500 ms). Not deck.js: the review deck draws a card only when one is
  // due, and preloading its chunks cost review.html 220 ms.
  const scriptsOf = (page) => {
    const html = fs.readFileSync(path.join(dist, page), "utf8");
    return RENDER_ON_LOAD.filter((c) => html.includes(`${path.basename(c)}?`));
  };
  const sans400For = (page) => { const who = [page, ...scriptsOf(page)]; return (chunks.sans400 || []).filter((ch) => ch.pages.some((p) => who.includes(p))).map((ch) => ch.name); };
  // The bold, serif and WenKai chunks of what a page shows when it opens: without a preload the browser finds them
  // only after layout, ~900 ms into a throttled load, and they ended the load (A3-C10: tests and lessons at
  // 1.55–1.7 s). Not the lesson steps after the first, closed <details> or scripts: those would only add bytes.
  const shown = (page) => {
    const t = fs.readFileSync(path.join(dist, page), "utf8")
      .replace(/<section class="step" id="step-[2-9]"[\s\S]*?(?=<\/main>)/, "")
      .replace(/(<details\b[^>]*>\s*<summary\b[\s\S]*?<\/summary>)[\s\S]*?<\/details>/g, "$1</details>")
      .replace(/<(script|template)\b[\s\S]*?<\/\1>/g, "");
    const u = { sans700: new Set(), serif600: new Set(), kai400: new Set() };
    for (const m of t.matchAll(/<(b|strong|h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[2])).forEach((c) => u.sans700.add(c));
    // bold by class: the tab bar's Chinese, dialogue avatars, buttons, speaker names, the lesson goal
    for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\b(nav-zh|avatar|btn|who|zh-label|cando)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[3])).forEach((c) => u.sans700.add(c));
    for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\b(zh-title|serif)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[3])).forEach((c) => u.serif600.add(c));
    for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\bkai\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[2])).forEach((c) => u.kai400.add(c));
    return u;
  };
  const preloadFor = (page) => {
    const u = shown(page);
    return [...sans400For(page), ...["sans700", "serif600", "kai400"].flatMap((k) => (chunks[k] || []).filter((ch) => [...ch.chars].some((c) => u[k].has(c))).map((ch) => ch.name))];
  };
  const cjk = Object.values(sizes).reduce((a, b) => a + b, 0);
  const kb = Math.round(cjk / 1024);
  const report = Object.entries(sizes).map(([k, s]) => `${k} ${sets[k].size} chars in ${files[k].length} chunks ${Math.round(s / 1024)} KB`).join(", ") + ` · CJK total ${kb} KB of 600`;
  fs.mkdirSync(path.join(ROOT, "qa", "out"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "qa", "out", "fonts.json"), JSON.stringify({
    sizes, chars: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.size])), totalKB: kb, perPage,
    chunks: Object.fromEntries(Object.entries(chunks).map(([k, v]) => [k, v.map(({ name, size, chars, pages }) => ({ name, size, n: [...chars].length, pages }))])),
  }, null, 1));
  return { css, files, sans400For, preloadFor, report, cjkKB: kb, overBudget: kb > 600 };
}

// Split a face's characters into chunks. Start with one group per "set of consumers using the
// character"; then repeatedly merge the pair of groups whose merge lowers the total cost most, where a
// consumer's cost is, for every chunk it needs, PER_FILE + BYTES_PER_CHAR × the chunk's characters.
// Merging saves a file for consumers needing both and costs the other group's bytes to those needing
// one. Deterministic (ties go to the earlier pair).
function chunk(chars, userSets) {
  const sig = new Map();
  for (const c of chars) {
    const key = userSets.map((s, i) => (s.has(c) ? i : -1)).filter((i) => i >= 0).join(",");
    if (!sig.has(key)) sig.set(key, { chars: [], users: new Set(key ? key.split(",").map(Number) : []) });
    sig.get(key).chars.push(c);
  }
  let groups = [...sig.values()];
  const delta = (a, b) => {
    let d = 0;
    for (const u of a.users) d += b.users.has(u) ? -PER_FILE : BYTES_PER_CHAR * b.chars.length;
    for (const u of b.users) if (!a.users.has(u)) d += BYTES_PER_CHAR * a.chars.length;
    return d;
  };
  for (;;) {
    let best = null;
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++) {
        const d = delta(groups[i], groups[j]);
        if (!best || d < best.d) best = { d, i, j };
      }
    if (!best || (best.d >= 0 && groups.length <= MAX_CHUNKS)) break;
    const a = groups[best.i], b = groups[best.j];
    const merged = { chars: [...a.chars, ...b.chars], users: new Set([...a.users, ...b.users]) };
    groups = groups.filter((_, k) => k !== best.i && k !== best.j);
    groups.splice(best.i, 0, merged);
  }
  return groups.map((g) => g.chars.sort()).sort((x, y) => (x[0] < y[0] ? -1 : 1));
}

function ranges(chars) {
  const cps = [...new Set(chars.map((c) => c.codePointAt(0)))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cps.length; i++) {
    let j = i;
    while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++;
    out.push(i === j ? `U+${cps[i].toString(16)}` : `U+${cps[i].toString(16)}-${cps[j].toString(16)}`);
    i = j;
  }
  return out.join(",");
}
