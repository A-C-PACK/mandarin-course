// npm test: the whole-site check.
//   node qa/crawl.mjs [--browsers chromium,firefox,webkit] [--shots] [--only lesson/1-1] [--perf-only]
// Ported from the Spanish course (qa/crawl.mjs). In a draft build (dist/build.json draft: true) clips
// that aren't recorded yet are expected: their buttons carry data-missing and aren't counted as broken.
// 1. Static link check: every href/src in dist/ resolves to a file (and #fragment to an id).
// 2. Every page in Chromium, Firefox and WebKit at 390×844 and 1440×900: console errors,
//    page errors, failed requests, horizontal overflow; lesson pages are walked step by step.
// 3. axe-core (WCAG 2.2 A/AA rules) on every page and lesson step, both sizes (Chromium).
//    Every visible run of Chinese is measured: under 18 px (DESIGN §3) is a failure.
// 2c. Ruby layout, all three engines at both sizes, with every step, answer, feedback and <details> revealed:
//    English text with pinyin in it keeps one line height (no line taller than the block's line-height, a
//    constant line pitch, list items and table cells sharing it), and closing punctuation sits against its
//    word (no gap between the last character and the "。" in its ruby). Audit 03 §6, A3-C6.
// 3b also checks that every tone item has one row per syllable, 儿化 儿 not counted (Audit 04 E4).
// 4. Load time on a throttled connection (Chromium): every lesson and test, plus one page of every other type.
// 5. A smoke test of the interactive parts (audio, exercises, progress export/import).
// Writes qa/out/report.json (+ screenshots with --shots) and exits 1 on any failure.
import fs from "node:fs";
import path from "node:path";
import { chromium, firefox, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { serve } from "../tools/serve.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, process.env.SERVE_DIR || "dist");   // SERVE_DIR: same as tools/serve.mjs
const OUT = path.join(ROOT, "qa", "out");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BROWSERS = arg("--browsers", "chromium,firefox,webkit").split(",");
const SHOTS = process.argv.includes("--shots");
const ONLY = arg("--only", "");
const PERF_ONLY = process.argv.includes("--perf-only");   // links + throttled timing only (quick page-weight check)
const PORT = +process.env.QA_PORT || 8811;   // QA_PORT: run beside another crawl
const BASE = `http://127.0.0.1:${PORT}/`;
const DRAFT = JSON.parse(fs.readFileSync(path.join(DIST, "build.json"), "utf8")).draft;
const MISSING = new Set();
const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };

fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });
const report = { at: new Date().toISOString(), links: [], pages: {}, axe: {}, perf: {}, smoke: [], failures: [] };
const fail = (msg) => { report.failures.push(msg); };

// ---------- 1. static links ----------
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith(".html")) pages.push(path.relative(DIST, p)); } })(DIST);
pages.sort();
const ids = {};
for (const p of pages) ids[p] = new Set([...fs.readFileSync(path.join(DIST, p), "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
let linkCount = 0;
for (const p of pages) {
  const html = fs.readFileSync(path.join(DIST, p), "utf8");
  for (const m of html.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
    for (let ref of m[1].split(",").map((s) => s.trim().split(/\s+/)[0])) {
      if (!ref || /^(https?:|mailto:|data:|javascript:)/.test(ref)) continue;
      linkCount++;
      const [file, frag] = ref.split("#");
      const clean = file.split("?")[0];
      const target = clean ? path.normalize(path.join(path.dirname(p), clean)) : p;
      if (!fs.existsSync(path.join(DIST, target))) { report.links.push(`${p}: broken ${ref}`); continue; }
      if (frag && target.endsWith(".html") && !ids[target]?.has(frag) && !/^step-\d$/.test(frag) && !/^lv-/.test(frag) && !target.endsWith("tones.html")) report.links.push(`${p}: missing anchor ${ref}`);
    }
  }
  // audio ids referenced by data-audio / data-player must exist
  for (const m of html.matchAll(/data-(?:audio|player)="([^"]*)"/g)) for (const id of m[1].split(",").filter(Boolean)) {
    linkCount++;
    if (!fs.existsSync(path.join(DIST, "audio", `${id}.mp3`))) { if (DRAFT) MISSING.add(id); else report.links.push(`${p}: missing audio ${id}`); }
  }
}
// exercise sections are named landmarks: the same title twice on a page breaks landmark-unique,
// even when the duplicates sit in different steps (axe only sees the visible one)
for (const p of pages) {
  const titles = [...fs.readFileSync(path.join(DIST, p), "utf8").matchAll(/<h3 id="ex\d+-t">([\s\S]*?)<\/h3>|<h2 id="sec-\d+">([\s\S]*?)<\/h2>/g)].map((m) => (m[1] || m[2]).replace(/<[^>]+>/g, ""));
  const dup = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))];
  if (dup.length) fail(`duplicate exercise titles on ${p}: ${dup.join(" | ")}`);
}
report.links.forEach((l) => fail(`link: ${l}`));
console.log(`links: ${linkCount} checked, ${report.links.length} broken${DRAFT ? `, ${MISSING.size} clips not recorded yet (draft)` : ""}`);

// ---------- 2b. Chinese is never smaller than 18 px (DESIGN §3; Audit 02 §6) ----------
// Every visible text run with Han characters (outside <rt>), its computed font size, with closed <details> opened
// for the measurement (and their fonts loaded) and closed again. Run on every page and lesson step, in each browser at both sizes.
const ZH_MIN_PX = 18;
function smallChinese(page) {
  return page.evaluate(async (min) => {
    const opened = [...document.querySelectorAll("details:not([open])")].filter((d) => d.offsetParent !== null);
    opened.forEach((d) => { d.open = true; });
    // let the fonts the opened text needs finish loading: closing first aborts the download (a Firefox console error)
    if (opened.length) { await new Promise((ok) => requestAnimationFrame(() => ok())); await document.fonts.ready; }
    const out = [], seen = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!/\p{Script=Han}/u.test(n.nodeValue)) continue;
      const el = n.parentElement;
      if (el.closest("rt, script, style, template, noscript, [hidden]") || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const px = parseFloat(cs.fontSize);
      if (px >= min - 0.05) continue;
      const where = `${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].join(".") : ""} in ${el.parentElement.tagName.toLowerCase()}${el.parentElement.classList.length ? "." + el.parentElement.classList[0] : ""}`;
      const key = `${px.toFixed(1)} px ${where} (lang ${el.closest("[lang]")?.lang})`;
      if (!seen.has(key)) { seen.add(key); out.push(`${key} «${n.nodeValue.trim().slice(0, 10)}»`); }
    }
    opened.forEach((d) => { d.open = false; });
    return out.slice(0, 6);
  }, ZH_MIN_PX);
}

// ---------- 2–3. browsers ----------
const server = await serve(PORT);
const engines = { chromium, firefox, webkit };
const target = pages.filter((p) => !ONLY || p.includes(ONLY));

async function visit(browser, bname, size, p, page) {
  const errs = [];
  page.removeAllListeners("console"); page.removeAllListeners("pageerror"); page.removeAllListeners("requestfailed"); page.removeAllListeners("response");
  page.on("console", (m) => { if (m.type() === "error") errs.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errs.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => { if (!/\.mp3/.test(r.url()) || !/abort/i.test(r.failure()?.errorText || "")) errs.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`); });
  page.on("response", (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(BASE + p, { waitUntil: "load" });
  await page.waitForTimeout(150);
  const steps = p.startsWith("lesson/") ? 9 : 1;
  const res = { errors: errs, overflow: [], smallZh: [] };
  // the review list draws only the learner's cards: give it every card for this visit, so its Chinese is measured too
  if (p === "review.html") { await page.evaluate(() => { const k = "kks-progress-v1", st = JSON.parse(localStorage.getItem(k) || "{}"); st.v = 1; st.deck = {}; for (const id of Object.keys(window.DECK || {})) st.deck[id] = { b: 1, due: Date.now(), src: window.DECK[id].src, n: 0 }; localStorage.setItem(k, JSON.stringify(st)); }); await page.reload({ waitUntil: "load" }); await page.waitForTimeout(150); }
  for (let s = 1; s <= steps; s++) {
    if (steps > 1) { await page.evaluate((n) => { location.hash = "step-" + n; }, s); await page.waitForTimeout(120); }
    const ov = await page.evaluate(() => {
      const w = document.documentElement.clientWidth, bad = [];
      if (document.documentElement.scrollWidth > w + 1) bad.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${w}`);
      for (const el of document.querySelectorAll("main *")) {
        const r = el.getBoundingClientRect();
        if (r.width && el.offsetParent !== null && r.right > w + 1 && !el.closest(".gtable-wrap, .prompt-box, .pair-wrap, [hidden]")) { bad.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} right=${Math.round(r.right)}`); if (bad.length > 4) break; }
      }
      return bad;
    });
    if (ov.length) res.overflow.push({ step: s, ov });
    const tag = `${bname}-${size}-${p.replace(/[\/.]/g, "_")}${steps > 1 ? "-step" + s : ""}`;
    if (SHOTS && bname === "chromium") await page.screenshot({ path: path.join(OUT, "shots", tag + ".png"), fullPage: true });
    if (bname === "chromium") {
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
      const minor = axe.violations.filter((v) => !["serious", "critical"].includes(v.impact));
      if (axe.violations.length) report.axe[tag] = axe.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
      serious.forEach((v) => fail(`axe ${v.impact} ${v.id} (${v.nodes.length}) on ${tag}: ${v.help}`));
      minor.forEach((v) => report.axe[tag] && 0);
    }
    const small = await smallChinese(page);
    if (small.length) res.smallZh.push({ step: s, small });
  }
  return res;
}

for (const bname of PERF_ONLY ? [] : BROWSERS) {
  const browser = await engines[bname].launch();
  for (const [size, vp] of Object.entries(SIZES)) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const p of target) {
      let res;
      try { res = await visit(browser, bname, size, p, page); }
      catch (e) { res = { errors: [`crawl error: ${e.message.split("\n")[0]}`], overflow: [], smallZh: [] }; }
      report.pages[`${bname} ${size} ${p}`] = res;
      res.errors.forEach((e) => fail(`${bname} ${size} ${p}: ${e}`));
      res.overflow.forEach((o) => fail(`${bname} ${size} ${p} step ${o.step}: overflow ${o.ov.join("; ")}`));
      res.smallZh.forEach((o) => fail(`${bname} ${size} ${p} step ${o.step}: Chinese under ${ZH_MIN_PX} px: ${o.small.join("; ")}`));
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`${bname}: ${target.length} pages × 2 sizes done`);
}

// ---------- 2c. ruby layout: line height of English with pinyin, punctuation against its word (A3-C6) ----------
function rubyLayout(page) {
  return page.evaluate(async () => {
    document.querySelectorAll(".step").forEach((s) => s.classList.add("active"));
    document.querySelectorAll(".item").forEach((it, i) => { const o = it.querySelectorAll(".opt"); if (o.length) o[i % o.length].click(); });
    document.querySelectorAll("[data-check]").forEach((b) => b.click());
    document.querySelectorAll("[data-reveal]").forEach((b) => b.click());
    document.querySelectorAll("details").forEach((d) => { d.open = true; });
    await new Promise((ok) => requestAnimationFrame(() => ok())); await document.fonts.ready;
    const disp = (el) => getComputedStyle(el).display;
    // .rb (a word's ruby in English) is an inline-block that belongs to its line
    const inline = (el) => el.classList.contains("rb") || (/^(inline|ruby|contents)/.test(disp(el)) && !/inline-(block|flex|grid|table)/.test(disp(el)));
    const boxOf = (el) => { while (el && inline(el)) el = el.parentElement; return el; };
    const name = (c) => `${c.tagName.toLowerCase()}${c.classList.length ? "." + [...c.classList].join(".") : ""} in ${c.parentElement.tagName.toLowerCase()}${c.parentElement.classList.length ? "." + c.parentElement.classList[0] : ""} «${c.textContent.trim().replace(/\s+/g, " ").slice(0, 30)}»`;
    const bad = [], conts = new Set();
    let mixed = 0, puncts = 0;
    for (const rt of document.querySelectorAll("ruby rt")) {
      const cs = getComputedStyle(rt);
      if (cs.display === "none" || cs.visibility === "hidden" || !rt.getClientRects().length) continue;
      const rb = rt.closest("ruby"), c = boxOf(rb);
      if (c && !c.closest("[hidden]")) conts.add(c);
      // punctuation in the word's ruby: no gap between the last character and it (whatever the markup)
      const chars = [];
      const tw = document.createTreeWalker(rb, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) if (!n.parentElement.closest("rt")) for (let k = 0; k < n.data.length; k++) chars.push([n, k, n.data[k]]);
      for (let k = 1; k < chars.length; k++) {
        if (!/[，。？！、：；”’）》…]/.test(chars[k][2]) || !/\p{Script=Han}/u.test(chars[k - 1][2])) continue;
        const r = ([n, j]) => { const g = document.createRange(); g.setStart(n, j); g.setEnd(n, j + 1); return g.getBoundingClientRect(); };
        const a = r(chars[k - 1]), b = r(chars[k]);
        puncts++;
        if (Math.abs(b.top - a.top) < 4 && b.left - a.right > 1.5) bad.push(`"${chars[k][2]}" ${(b.left - a.right).toFixed(1)} px from its word «${rb.textContent.slice(0, 8)}»`);
      }
    }
    for (const c of conts) {
      if (!c.getClientRects().length) continue;
      const items = [];
      const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      const cfs = getComputedStyle(c).fontSize;
      for (let n; (n = tw.nextNode());) {
        const el = n.parentElement;
        if (!n.data.trim() || el.closest("rt, .tip, .ps, [hidden]") || boxOf(el) !== c) continue;
        const lat = !el.closest('[lang="zh-Latn-pinyin"], [lang="zh-Hans"]') && /[A-Za-z]{2}/.test(n.data) && getComputedStyle(el).fontSize === cfs;
        const g = document.createRange(); g.selectNodeContents(n);
        for (const x of g.getClientRects()) if (x.width > 0.5) items.push({ r: x, lat, rub: !!el.closest("ruby") });
      }
      if (!items.length) continue;
      const cs = getComputedStyle(c), L = parseFloat(cs.lineHeight);
      items.sort((x, y) => (x.r.top + x.r.bottom) - (y.r.top + y.r.bottom));
      const lines = [];
      for (const it of items) { const m = (it.r.top + it.r.bottom) / 2, last = lines.at(-1); if (last && m - last.m < (L || 24) * 0.5) last.its.push(it); else lines.push({ m, its: [it] }); }
      if (!lines.some((l) => l.its.some((i) => i.lat) && l.its.some((i) => i.rub))) continue;   // no line mixes English and pinyin
      mixed++;
      if (isNaN(L)) { bad.push(`${name(c)}: line-height normal`); continue; }
      const blocks = [...c.querySelectorAll("*")].filter((e) => !inline(e) && boxOf(e.parentElement) === c && getComputedStyle(e).position !== "absolute").map((e) => e.getBoundingClientRect());
      // no block inside: the box is exactly its lines, so a taller one shows (a cell is as tall as its row, a grid or
      // flex item as its track, and a box with a min-height may be taller than its lines)
      const sized = /flex|grid/.test(getComputedStyle(c.parentElement).display) || parseFloat(cs.minHeight) > 0;
      if (!blocks.length && !/^(TD|TH)$/.test(c.tagName) && !/flex|grid/.test(cs.display) && !sized) {
        const h = c.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
        if (h > lines.length * L + 1.5) { bad.push(`${name(c)}: ${lines.length} line(s) of ${L.toFixed(1)} px in ${h.toFixed(1)} px`); continue; }
      }
      // items of one list or table share a line height
      if (/^(LI|TD|TH|DD|DT)$/.test(c.tagName)) {
        const sib = [...c.parentElement.children].find((e) => e !== c && e.tagName === c.tagName && Math.abs(parseFloat(getComputedStyle(e).lineHeight) - L) > 1);
        if (sib) { bad.push(`${name(c)}: line-height ${L.toFixed(1)} px, a sibling's ${parseFloat(getComputedStyle(sib).lineHeight).toFixed(1)} px`); continue; }
      }
      // a constant pitch between lines of English (where no block sits between them)
      for (let i = 1; i < lines.length; i++) {
        const A = lines[i - 1].its.filter((x) => x.lat), B = lines[i].its.filter((x) => x.lat);
        if (!A.length || !B.length) continue;
        const a = Math.max(...A.map((x) => x.r.bottom)), b = Math.max(...B.map((x) => x.r.bottom));
        if (blocks.some((r) => r.height && r.top >= a - 2 && r.bottom <= b + 2)) continue;
        if (Math.abs(b - a - L) > 1.5) { bad.push(`${name(c)}: line ${i + 1} is ${(b - a).toFixed(1)} px below line ${i} (line-height ${L.toFixed(1)} px)`); break; }
      }
    }
    return { mixed, puncts, bad };
  });
}
if (!PERF_ONLY) {
  let blocks = 0, puncts = 0;
  for (const bname of BROWSERS) {
    const browser = await engines[bname].launch();
    for (const [size, vp] of Object.entries(SIZES)) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      for (const p of target) {
        await page.goto(BASE + p, { waitUntil: "load" });
        const r = await rubyLayout(page);
        blocks += r.mixed; puncts += r.puncts;
        r.bad.slice(0, 5).forEach((b) => fail(`ruby layout ${bname} ${size} ${p}: ${b}`));
      }
      await ctx.close();
    }
    await browser.close();
  }
  console.log(`ruby layout: ${blocks} English blocks with pinyin and ${puncts} word + punctuation rubies measured (${BROWSERS.length} engines × 2 sizes)`);
}

// ---------- 3b. markup sweep: reveal every feedback, then look for raw content markup ----------
if (BROWSERS.includes("chromium") && !PERF_ONLY) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: SIZES.phone });
  const page = await ctx.newPage();
  const RAW = /\[\[|\]\]|\{\{|\}\}|\(\(|\)\)|\^\^|\*\*|<<|>>|\{[^{}|]+\|[^{}]+\}/;
  let swept = 0;
  for (const p of target) {
    await page.goto(BASE + p, { waitUntil: "load" });
    if (p.startsWith("lesson/") || p.startsWith("test/")) {
      await page.evaluate(() => {
        document.querySelectorAll(".step").forEach((s) => s.classList.add("active"));
        document.querySelectorAll(".item").forEach((it, i) => { const o = it.querySelectorAll(".opt"); if (o.length) o[i % o.length].click(); });
        document.querySelectorAll(".gap").forEach((g) => { g.value = "x"; });
        document.querySelectorAll("[data-check]").forEach((b) => b.click());
        document.querySelectorAll("[data-reveal]").forEach((b) => b.click());
        document.querySelectorAll("details").forEach((d) => { d.open = true; });
      });
      swept++;
    }
    const bad = await page.evaluate((src) => {
      const re = new RegExp(src);
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) { const t = walker.currentNode.nodeValue; if (re.test(t) && !walker.currentNode.parentElement.closest("script, .prompt-box")) out.push(t.trim().slice(0, 80)); }
      return out.slice(0, 5);
    }, RAW.source);
    bad.forEach((b) => fail(`raw markup visible on ${p}: «${b}»`));
    // a tone item has one row per syllable, and 儿化 儿 (pinyin "r") is not a syllable (Audit 04 E4)
    const toneRows = await page.evaluate(() => [...document.querySelectorAll(".tone-item")].map((it) => {
      const sy = [...it.querySelectorAll(".tone-reveal rt")].flatMap((rt) => { const s = [...rt.querySelectorAll("span[class^=t]")]; return s.length ? s.map((x) => x.textContent) : [rt.textContent]; })
        .map((x) => x.replace(/[^\p{L}]/gu, "")).filter(Boolean);
      const rows = it.querySelectorAll(".tone-row").length, real = sy.filter((x) => x !== "r").length;
      return rows !== real ? `${it.querySelector(".tone-reveal")?.textContent.trim().slice(0, 20)}: ${rows} rows for ${real} syllables (${sy.join(" ")})` : null;
    }).filter(Boolean));
    toneRows.forEach((b) => fail(`tone item on ${p}: ${b}`));
    // table scroll-shadow covers must be the colour of what the table sits on (Audit 02: white bands)
    const covers = await page.evaluate(() => [...document.querySelectorAll(".gtable-wrap")].map((w) => {
      const probe = document.createElement("i"); probe.style.background = "var(--cover)"; w.appendChild(probe);
      const cover = getComputedStyle(probe).backgroundColor; probe.remove();
      let a = w.parentElement, under = "rgb(255, 255, 255)";
      while (a) { const c = getComputedStyle(a).backgroundColor; if (c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent") { under = c; break; } a = a.parentElement; }
      return cover === under ? null : `${w.getAttribute("aria-label")}: cover ${cover} on ${under}`;
    }).filter(Boolean));
    covers.forEach((c) => fail(`table cover mismatch on ${p}: ${c}`));
  }
  await browser.close();
  console.log(`markup sweep: ${target.length} pages (${swept} with all feedback revealed)`);
}

// ---------- 4. throttled load (every lesson and test, one page of every other type) ----------
// Audit 01 §10: checking one lesson missed the heaviest. Budget 2 s (RUBRIC C10, a failure); target 1.5 s
// (reported as "over target", not a failure).
const PERF_TARGET = 1500;
if (BROWSERS.includes("chromium") && (!ONLY || PERF_ONLY)) {
  const browser = await chromium.launch();
  const types = ONLY ? target : ["index.html", "review.html", "patterns.html", "tones.html", "progress.html", "how-it-works.html"];
  if (!ONLY) { const u = pages.filter((q) => q.startsWith("unit/")); if (u.length) types.push(u[u.length - 1]); types.push(...pages.filter((q) => q.startsWith("lesson/") || q.startsWith("test/"))); }
  for (const p of types) {
    const ctx = await browser.newContext({ viewport: SIZES.phone });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    // "Fast 3G"-like profile: 1.6 Mb/s down, 750 kb/s up, 150 ms latency, cold cache
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    const t0 = Date.now();
    await page.goto(BASE + p, { waitUntil: "load" });
    const ms = Date.now() - t0;
    const lcp = await page.evaluate(() => new Promise((ok) => { new PerformanceObserver((l) => { const e = l.getEntries(); ok(Math.round(e[e.length - 1].startTime)); }).observe({ type: "largest-contentful-paint", buffered: true }); setTimeout(() => ok(null), 1500); }));
    report.perf[p] = { loadMs: ms, lcpMs: lcp };
    if (ms > 2000) fail(`perf: ${p} took ${ms} ms to load on throttled 3G`);
    await ctx.close();
  }
  await browser.close();
  const over = Object.entries(report.perf).filter(([, v]) => v.loadMs > PERF_TARGET).map(([k, v]) => `${k} ${v.loadMs}`);
  console.log(`perf: ${types.length} pages, slowest ${Math.max(...Object.values(report.perf).map((v) => v.loadMs))} ms; over the ${PERF_TARGET} ms target: ${over.join(", ") || "none"}`);
  console.log("perf:", JSON.stringify(report.perf));
}

// ---------- 5. smoke test of interactions (Chromium, phone) ----------
if (BROWSERS.includes("chromium") && !ONLY && !PERF_ONLY) {
  const { smoke } = await import("./smoke.mjs");
  try { report.smoke = await smoke(BASE, pages, DRAFT); } catch (e) { report.smoke = [`smoke crashed: ${e.message}`]; }
  report.smoke.filter((s) => !s.startsWith("ok")).forEach((s) => fail(`smoke: ${s}`));
  console.log("smoke:", report.smoke.length, "checks");
}

server.close();
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
const axeMinor = Object.values(report.axe).flat().filter((v) => !["serious", "critical"].includes(v.impact)).length;
console.log(`\n${report.failures.length} failures; ${axeMinor} minor/moderate axe findings (see qa/out/report.json)`);
for (const f of report.failures.slice(0, 60)) console.log(" ✗", f);
process.exit(report.failures.length ? 1 : 0);
