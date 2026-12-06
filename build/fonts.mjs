// CJK fonts, subset to the characters the built site actually uses (DESIGN §3; budget ≤ 600 KB).
//   Noto Sans SC 400  every Han character and full-width punctuation on the site (HTML + JS data)
//   Noto Sans SC 700  only characters that appear in bold contexts (<b>, <strong>, h1–h4)
//   Noto Serif SC 600 headings marked .zh-title / .serif
//   LXGW WenKai       character cards and handwriting models (.kai)
// Each face declares a unicode-range of exactly its characters, so a character missing from the
// 700 subset falls back to the 400 face of the same family (synthetic bold) instead of another font.
// Source fonts live in .cache/fonts (tools/fetch_fonts.mjs downloads them); pyftsubset comes from the
// Spanish course's venv (Decision D9) or $PYFTSUBSET. Subsets are cached by character set.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { ROOT } from "./lib.mjs";

const SRC = path.join(ROOT, ".cache", "fonts");
const CACHE = path.join(ROOT, ".cache", "subsets");
const PYFT = process.env.PYFTSUBSET || path.join(ROOT, "..", "curso-espanol", ".venv", "bin", "pyftsubset");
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

export async function buildFonts(dist) {
  const all = new Set(PUNCT), bold = new Set(PUNCT), serif = new Set(), kai = new Set();
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) { if (!/^(audio|img|fonts|hw)$/.test(f)) walk(p); continue; }
      if (!/\.(html|js)$/.test(f) || f === "hanzi-writer.min.js") continue;
      const t = fs.readFileSync(p, "utf8");
      cjkOf(t).forEach((c) => all.add(c));
      if (!f.endsWith(".html")) { if (f === "gym.js" || f === "deck.js") cjkOf(t).forEach((c) => kai.add(c)); continue; }
      for (const m of t.matchAll(/<(b|strong|h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[2])).forEach((c) => bold.add(c));
      for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\b(zh-title|serif)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[3])).forEach((c) => serif.add(c));
      for (const m of t.matchAll(/<(\w+)[^>]*class="[^"]*\bkai\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) cjkOf(strip(m[2])).forEach((c) => kai.add(c));
    }
  })(dist);
  // the review deck and the tone gym draw their big characters in WenKai, the rest in Sans (already in `all`)
  const sets = { sans400: all, sans700: bold, serif600: serif, kai400: kai };
  const files = {}, sizes = {};
  let css = "";
  fs.mkdirSync(CACHE, { recursive: true });
  for (const [k, face] of Object.entries(FACES)) {
    const chars = [...sets[k]].sort();
    if (!chars.length) continue;
    const src = path.join(SRC, face.file);
    if (!fs.existsSync(src)) throw new Error(`font source missing: ${src} (run: node tools/fetch_fonts.mjs)`);
    const hash = crypto.createHash("sha1").update(face.file + chars.join("")).digest("hex").slice(0, 8);
    const name = `${k.replace(/\d+$/, "")}-${face.weight}.${hash}.woff2`.replace(/^sans/, "noto-sans-sc").replace(/^serif/, "noto-serif-sc").replace(/^kai/, "lxgw-wenkai");
    const cached = path.join(CACHE, name);
    if (!fs.existsSync(cached)) {
      const txt = path.join(CACHE, `${k}.txt`);
      fs.writeFileSync(txt, chars.join(""));
      execFileSync(PYFT, [src, `--text-file=${txt}`, "--layout-features=*", "--flavor=woff2", "--no-hinting", "--desubroutinize", `--output-file=${cached}`], { stdio: "pipe" });
    }
    fs.copyFileSync(cached, path.join(dist, "fonts", name));
    files[k] = name;
    sizes[k] = fs.statSync(cached).size;
    css += `@font-face{font-family:"${face.family}";src:url(../fonts/${name}) format("woff2");font-weight:${face.weight};font-style:normal;font-display:swap;unicode-range:${ranges(chars)}}\n`;
  }
  const cjk = Object.values(sizes).reduce((a, b) => a + b, 0);
  const kb = Math.round(cjk / 1024);
  const report = Object.entries(sizes).map(([k, s]) => `${k} ${sets[k].size} chars ${Math.round(s / 1024)} KB`).join(", ") + ` · CJK total ${kb} KB of 600`;
  fs.mkdirSync(path.join(ROOT, "qa", "out"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "qa", "out", "fonts.json"), JSON.stringify({ sizes, chars: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.size])), totalKB: kb }, null, 1));
  return { css, files, report, cjkKB: kb, overBudget: kb > 600 };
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
