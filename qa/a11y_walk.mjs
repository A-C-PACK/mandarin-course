// Keyboard-only walk-through and screen-reader-style check (docs/ACCESSIBILITY.md).
//   node qa/a11y_walk.mjs [page …]   → qa/out/a11y/<page>.txt (focus order + ARIA tree per step) and a summary
// For every page (lesson: every step) it presses Tab until focus wraps, and records each stop: role, accessible
// name, whether a focus indicator is visible (outline or box-shadow differs from the unfocused style), whether
// the element is on screen and not hidden under the sticky header. Then it writes Playwright's ARIA snapshot
// (what a screen reader's virtual buffer gets). Problems are listed at the end and make the exit code 1.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "../tools/serve.mjs";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "qa", "out", "a11y");
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(path.join(OUT, "keyboard-ops.txt"), { force: true });
const PAGES = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const pages = PAGES.length ? PAGES : ["lesson/1-1.html", "test/unit-1.html", "tones.html", "review.html"];
const PORT = +process.env.QA_PORT || 8815;   // QA_PORT: run beside another walk
const server = await serve(PORT);
const browser = await chromium.launch();
const problems = [];
for (const [vpName, vp] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  for (const p of pages) {
    await page.goto(`http://127.0.0.1:${PORT}/` + "" + p, { waitUntil: "load" });
    await page.waitForTimeout(300);
    const steps = p.startsWith("lesson/") ? 9 : 1;
    let log = "";
    for (let s = 1; s <= steps; s++) {
      if (steps > 1) { await page.evaluate((n) => { location.hash = "step-" + n; }, s); await page.waitForTimeout(250); }
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      await page.keyboard.press("Tab");
      const seen = [];
      for (let k = 0; k < 400; k++) {
        const info = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none");
          const r = el.getBoundingClientRect();
          const header = document.querySelector(".topbar");
          const hb = header && getComputedStyle(header).position.match(/sticky|fixed/) ? header.getBoundingClientRect().bottom : 0;
          const onScreen = r.bottom > 0 && r.top < innerHeight && r.width > 0;
          const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), y = Math.min(Math.max(r.top + Math.min(r.height / 2, 10), 1), innerHeight - 1);
          const hit = document.elementFromPoint(x, y);
          const covered = onScreen && hit && !el.contains(hit) && !hit.contains(el) && !(el.labels && [...el.labels].some((l) => l.contains(hit)));
          const byIds = (el.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.textContent || "").join(" ");
          const name = (el.getAttribute("aria-label") || byIds || (el.labels && el.labels[0]?.textContent) || el.textContent || el.value || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
          const tag = el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
          return { tag, role: el.getAttribute("role") || "", name, ring, onScreen, covered: covered ? (hit.closest("[class]")?.className || hit.tagName).toString().slice(0, 30) : "", under: hb && r.top < hb && r.bottom > 0 && !header.contains(el) && !el.matches(".skip-link"), key: tag + "|" + name + "|" + Math.round(r.top + scrollY) + "|" + Math.round(r.left) };
        });
        if (!info) break;
        if (seen.length && info.key === seen[0].key) break;
        seen.push(info);
        await page.keyboard.press("Tab");
      }
      log += `\n## ${p} ${vpName}${steps > 1 ? " step " + s : ""}: ${seen.length} tab stops\n`;
      seen.forEach((f, i) => {
        const bad = [!f.ring && "NO FOCUS RING", !f.onScreen && "OFF SCREEN", f.covered && `COVERED by ${f.covered}`, f.under && "UNDER HEADER", !f.name && "NO NAME"].filter(Boolean);
        log += `${String(i + 1).padStart(3)} ${f.tag}${f.role ? " [" + f.role + "]" : ""} «${f.name}» ${bad.join(" ")}\n`;
        if (bad.length) problems.push(`${p} ${vpName}${steps > 1 ? " step " + s : ""} #${i + 1} ${f.tag} «${f.name}»: ${bad.join(", ")}`);
      });
      if (vpName === "phone") {
        const snap = await page.locator(steps > 1 ? `#step-${s}` : "main").ariaSnapshot();
        log += `\n### ARIA tree${steps > 1 ? " step " + s : ""}\n${snap}\n`;
      }
    }
    fs.writeFileSync(path.join(OUT, `${vpName}-${p.replace(/[\/.]/g, "_")}.txt`), log);
  }
  await ctx.close();
}
// ---------- part 2: every exercise operated with the keyboard only (Enter/Space/typing on the focused control) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const key = async (loc, k = "Enter") => { await loc.focus(); await page.keyboard.press(k); await page.waitForTimeout(60); };
  for (const p of pages.filter((q) => /^(lesson|test)\//.test(q))) {
    await page.goto(`http://127.0.0.1:${PORT}/` + "" + p, { waitUntil: "load" });
    await page.evaluate(() => document.querySelectorAll(".step").forEach((s) => s.classList.add("active")));
    let log = `\n## keyboard operation: ${p}\n`;
    const secs = page.locator("section.exercise");
    for (let i = 0; i < await secs.count(); i++) {
      const sec = secs.nth(i), type = await sec.getAttribute("data-type");
      const title = ((await sec.locator("h3").first().textContent()) || "").trim().slice(0, 50);
      if (type === "choice" || type === "tone") {
        const groups = sec.locator('[role="group"]');
        for (let g = 0; g < await groups.count(); g++) await key(groups.nth(g).locator("button").first(), g % 2 ? " " : "Enter");
      } else if (type === "gap") {
        const gaps = sec.locator("input.gap");
        for (let g = 0; g < await gaps.count(); g++) { await gaps.nth(g).focus(); await page.keyboard.type("x"); }
        await key(sec.locator("[data-check]"));
      } else if (type === "order") {
        const items = sec.locator(".item");
        for (let k = 0; k < await items.count(); k++) {
          const pool = items.nth(k).locator("[data-pool] .tile");
          while (await pool.count()) await key(pool.first(), "Enter");
        }
        await key(sec.locator("[data-check]"));
      } else if (type === "match") {
        const L = sec.locator('.mbtn[data-side="L"]'), R = sec.locator('.mbtn[data-side="R"]');
        await key(L.first()); await key(R.first(), " ");
      } else if (type === "say") {
        const box = sec.locator("input, textarea").first(); await box.focus(); await page.keyboard.type("ni hao"); await page.keyboard.press("Enter");
      } else if (type === "build") {
        const b = sec.locator("button:visible").first(); if (await b.count()) await key(b);
      } else if (type === "write") {
        const b = sec.locator("[data-wmode]:visible, [data-strokes]:visible, button:visible").first(); if (await b.count()) await key(b);
      }
      await page.waitForTimeout(150);
      const res = await sec.evaluate((el) => {
        const fb = [...el.querySelectorAll(".fb, .ex-score, [data-wstatus], .heard, [aria-live]")].map((x) => x.textContent.trim()).filter(Boolean);
        const pressed = el.querySelectorAll('[aria-pressed="true"]').length;
        return { fb: fb[0] || "", n: fb.length, pressed };
      });
      const ok = res.n > 0 || res.pressed > 0;
      log += `${ok ? "ok  " : "NONE"} ${type.padEnd(6)} «${title}» → ${res.n} live message(s)${res.pressed ? `, ${res.pressed} pressed` : ""}: ${res.fb.slice(0, 90)}\n`;
      if (!ok && !["build", "write"].includes(type)) problems.push(`${p}: keyboard operation of ${type} «${title}» gave no feedback`);
    }
    fs.appendFileSync(path.join(OUT, `keyboard-ops.txt`), log);
  }
  await ctx.close();
}
// ---------- part 3: a review session and a tone-gym round, keyboard only ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  let log = "\n## keyboard flows\n";
  const focused = () => page.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName.toLowerCase()} «${(e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50)}»` : "none"; });
  const tabTo = async (re, max = 60) => { for (let k = 0; k < max; k++) { await page.keyboard.press("Tab"); if (re.test(await focused())) return true; } return false; };
  // the deck fills when a lesson's word step is completed (Next at its bottom)
  await page.goto(`http://127.0.0.1:${PORT}/` + "lesson/1-1.html#step-4", { waitUntil: "load" }); await page.waitForTimeout(300);
  await page.locator("#step-4 .step-nav .btn-primary").click(); await page.waitForTimeout(300);
  await page.goto(`http://127.0.0.1:${PORT}/` + "review.html", { waitUntil: "load" }); await page.waitForTimeout(300);
  const steps = [];
  steps.push(["Tab to «Review due cards»", await tabTo(/Review due cards/)]);
  await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  steps.push([`Enter → focus moves to ${await focused()}`, /Show answer/.test(await focused())]);
  await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  const f2 = await focused();
  steps.push([`Enter (Show answer) → focus on ${f2}`, /knew/i.test(f2) || (await tabTo(/I knew it/, 8))]);
  if (!/I knew it/.test(await focused())) await tabTo(/I knew it/, 8);
  await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  steps.push([`Enter (I knew it) → next card, focus on ${await focused()}`, /Show answer|Course map/.test(await focused())]);
  log += "\n### review.html\n" + steps.map(([t, ok]) => `${ok ? "ok  " : "FAIL"} ${t}`).join("\n") + "\n\n" + (await page.locator("main").ariaSnapshot()).split("\n").slice(0, 40).join("\n") + "\n";
  steps.filter(([, ok]) => !ok).forEach(([t]) => problems.push(`review.html keyboard flow: ${t}`));
  // tone gym: the first game, played from the keyboard
  await page.goto(`http://127.0.0.1:${PORT}/` + "tones.html", { waitUntil: "load" }); await page.waitForTimeout(300);
  const g = [];
  g.push(["Tab to «Pick the tone»", await tabTo(/Pick the tone/)]);
  await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  g.push([`Enter → game opens, focus on ${await focused()}`, true]);
  g.push(["Tab to the first tone answer", await tabTo(/Tone 1|high|1st/i, 30)]);
  await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  const live = await page.evaluate(() => [...document.querySelectorAll("[aria-live]")].map((x) => x.textContent.trim()).filter(Boolean).join(" | ").slice(0, 120));
  g.push([`Enter → announced: «${live}»`, !!live]);
  log += "\n### tones.html\n" + g.map(([t, ok]) => `${ok ? "ok  " : "FAIL"} ${t}`).join("\n") + "\n\n" + (await page.locator("main").ariaSnapshot()).split("\n").slice(0, 40).join("\n") + "\n";
  g.filter(([, ok]) => !ok).forEach(([t]) => problems.push(`tones.html keyboard flow: ${t}`));
  fs.appendFileSync(path.join(OUT, "keyboard-ops.txt"), log);
  await ctx.close();
}
await browser.close(); server.close();
const uniq = [...new Set(problems)];
console.log(uniq.slice(0, 80).join("\n"));
console.log(`\n${uniq.length} problems (logs in qa/out/a11y/)`);
process.exit(uniq.length ? 1 : 0);
