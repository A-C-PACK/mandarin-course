// Language of parts (WCAG 3.1.2): every piece of text must sit under the right lang attribute.
//   Chinese characters → lang="zh-Hans"; pinyin spans → lang="zh-Latn-pinyin" (no characters inside);
//   English inside a zh-Hans element (two or more English function words) → needs lang="en".
// Checks every page as rendered (client-built parts too: tone gym, review lists). node qa/lang_check.mjs [--list]
import fs from "node:fs"; import path from "node:path";
import { chromium } from "playwright";
import { serve } from "../tools/serve.mjs";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, process.env.SERVE_DIR || "dist");
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/^(audio|img|fonts|hw)$/.test(f)) walk(p); } else if (f.endsWith(".html")) pages.push(path.relative(DIST, p)); } })(DIST);
const PORT = +process.env.QA_PORT || 8814;
const server = await serve(PORT);
const browser = await chromium.launch(); const page = await browser.newPage();
let total = 0; const out = [];
for (const p of pages) {
  await page.goto(`http://127.0.0.1:${PORT}/` + p, { waitUntil: "load" });
  await page.waitForTimeout(150);
  const bad = await page.evaluate(() => {
    document.querySelectorAll(".step").forEach((s) => s.classList.add("active"));
    const EN = /(?<!\p{L})(the|and|is|are|of|to|in|you|your|it|what|with|for|on|this|that|he|she|they|was|does|do|at|from|his|her|not|be|have|has|can|will|an)(?!\p{L})/giu;
    const HAN = /\p{Script=Han}/u;
    const res = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.nodeValue.replace(/\s+/g, " ").trim(), el = n.parentElement;
      if (!t || el.closest("script, style, template, svg")) continue;
      const lang = el.closest("[lang]")?.getAttribute("lang") || "";
      const tag = `<${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""}>`;
      if (HAN.test(t) && lang !== "zh-Hans" && !(lang === "zh-Hant" && el.closest(".trad"))) res.push(`${lang || "?"}→zh ${tag}: ${t.slice(0, 80)}`);
      else if (lang === "zh-Latn-pinyin" && HAN.test(t)) res.push(`pinyin span holds characters ${tag}: ${t.slice(0, 80)}`);
      else if (lang === "zh-Hans" && (t.match(EN) || []).length >= 2) res.push(`zh→en ${tag}: ${t.slice(0, 80)}`);
    }
    return [...new Set(res)];
  });
  if (bad.length) { total += bad.length; out.push(`${p} (${bad.length})`); if (process.argv.includes("--list")) bad.forEach((b) => out.push("   " + b)); }
}
await browser.close(); server.close();
console.log(out.join("\n")); console.log(`\n${total} text nodes whose language doesn't match their lang attribute`);
process.exit(total ? 1 : 0);
