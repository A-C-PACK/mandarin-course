// Interaction smoke test (Chromium, phone size): a learner's path through the course.
// Each check returns "ok: …" or a failure message. Ported from the Spanish course; audio checks
// run only on a full build (a draft build has no recordings yet and must say so instead).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const KEY = "kks-progress-v1";
const DIST_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", process.env.SERVE_DIR || "dist");
export async function smoke(BASE, pages, draft) {
  const out = [];
  const ok = (c, msg) => out.push((c ? "ok: " : "") + msg);
  const lesson = pages.find((p) => p.startsWith("lesson/"));
  const test = pages.find((p) => p.startsWith("test/"));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(BASE + "index.html");
  ok(await page.locator("[data-start] .btn-primary").isVisible(), "home shows a Start button on the first visit");

  // pinyin setting: Off hides the ruby, the choice is remembered
  await page.goto(BASE + lesson);
  ok(await page.locator("#step-1 rt >> visible=true").count() > 0, "pinyin shows over the characters at HSK 1 by default");
  await page.locator("[data-pyset-toggle]").click();
  await page.locator('input[name="pyset"][value="off"]').check();
  await page.reload();
  ok(!(await page.locator("#step-1 .callout + .exercise rt, #step-1 rt").first().isVisible()), "the pinyin setting Off hides pinyin and is remembered");
  await page.locator("[data-pyset-toggle]").click();
  await page.locator('input[name="pyset"][value="all"]').check();
  await page.locator("[data-pyset-toggle]").click();

  // audio
  if (!draft) {
    const audioResp = page.waitForResponse((r) => r.url().endsWith(".mp3"), { timeout: 5000 }).catch(() => null);
    await page.locator("#step-1 [data-audio]").first().click();
    const r = await audioResp;
    ok(r && r.status() < 400, "a play button loads its MP3");
  } else {
    await page.locator("#step-1 [data-audio]").first().click();
    ok(await page.locator(".toast:not([hidden])").isVisible(), "in a draft build, a play button without a recording says so");
  }

  await page.locator("#step-1 .exercise .opt").first().click();
  ok(await page.locator("#step-1 .exercise .feedback").first().isVisible(), "answering a question shows feedback");

  await page.locator("#step-1 .step-nav .btn-primary").click();
  await page.waitForTimeout(200);
  ok(await page.locator("#step-2").isVisible(), "Next goes to step 2");
  await page.goto(BASE + lesson.split("#")[0]);
  await page.waitForTimeout(200);
  ok(await page.locator("#step-2").isVisible(), "reopening the lesson resumes at the saved step");

  // tone ID in the tone focus box
  const toneEx = page.locator("#step-2 .exercise[data-type=tone]").first();
  if (await toneEx.count()) {
    const item = toneEx.locator(".item").first();
    const rows = item.locator(".tone-row");
    for (let i = 0; i < await rows.count(); i++) await rows.nth(i).locator(".tone-opt").first().click();
    ok(await item.locator(".feedback").isVisible(), "a tone ID item gives feedback after every syllable is answered");
  }

  // practice: gap (typed characters and pinyin), say
  await page.goto(BASE + lesson + "#step-3");
  await page.waitForTimeout(200);
  const gapEx = page.locator("#step-3 .exercise[data-type=gap]").first();
  if (await gapEx.count()) {
    await gapEx.locator(".gap").first().fill("xyz");
    await gapEx.locator("[data-check]").click();
    ok(await gapEx.locator(".feedback.no").first().isVisible(), "a wrong typed answer is explained");
    await gapEx.locator("[data-retry]").click();
    const g2 = page.locator("#step-3 .exercise[data-type=gap]").first();
    const item = g2.locator(".item").nth(1);
    // the item's own answer, in pinyin with tone numbers (works for any first lesson: Unit 0 or Unit 1)
    const exi = Number(await g2.getAttribute("data-ex"));
    const pyAns = await page.evaluate((i) => JSON.parse(document.getElementById("lesson-data").textContent).exercises[i].items[1].py[0][0], exi);
    await item.locator(".gap").fill(toneNumbers(pyAns));
    await g2.locator("[data-check]").click();
    ok(await item.locator(".feedback.ok").isVisible(), "pinyin with tone numbers is accepted where the exercise allows it");
  }
  const sayEx = page.locator("#step-3 .exercise[data-type=say]").first();
  if (await sayEx.count()) {
    const it = sayEx.locator(".item").nth(1);
    const exs = Number(await sayEx.getAttribute("data-ex"));
    const zhAns = await page.evaluate((i) => JSON.parse(document.getElementById("lesson-data").textContent).exercises[i].items[1].zh[0], exs);
    await it.locator("input").fill(zhAns.replace(/[，。！？、：；,.!?\s]/g, ""));
    await it.locator("[data-check-say]").click();
    ok(await it.locator(".feedback.ok").isVisible(), "a typed say-it answer in characters is checked (punctuation ignored)");
  }

  // 复习 cards join when a step is completed, not when it is opened (Audit 02 §7, review flood)
  const deckSize = () => page.evaluate((k) => Object.keys(JSON.parse(localStorage.getItem(k)).deck || {}).length, KEY);
  const before = await deckSize();
  await page.goto(BASE + lesson + "#step-4");
  await page.waitForTimeout(300);
  await page.goto(BASE + lesson + "#step-5");
  await page.waitForTimeout(300);
  const browsed = await deckSize();
  ok(browsed === before, `opening the Words and Characters steps adds no cards to Review (${before} → ${browsed})`);
  await page.goto(BASE + lesson + "#step-4");
  await page.waitForTimeout(300);
  await page.locator("#step-4 .step-nav .btn-primary").click();
  await page.waitForTimeout(300);
  const deck = await deckSize();
  ok(deck > browsed, `finishing the Words step (Next at its bottom) adds its words to Review (${browsed} → ${deck})`);

  // characters: strokes and write it
  await page.goto(BASE + lesson + "#step-5");
  await page.waitForTimeout(300);
  const sb = page.locator("#step-5 [data-strokes]").first();
  if (await sb.count()) {
    await sb.click();
    await page.waitForTimeout(800);
    ok(await page.locator("#step-5 .cc-anim svg").first().isVisible(), "Show strokes draws the character");
  }
  const wc = page.locator("#step-5 [data-write]").first();
  if (await wc.count()) {
    await wc.locator('[data-wmode="memory"]').click();
    await page.waitForTimeout(600);
    ok(await wc.locator("[data-pad] svg").count() > 0, "Write it opens a writing pad");
  }

  await page.goto(BASE + lesson + "#step-9");
  await page.waitForTimeout(200);
  const chips = page.locator("#step-9 .chip.c-yes");
  for (let i = 0; i < await chips.count(); i++) await chips.nth(i).click();
  await page.locator("[data-finish]").click();
  ok(await page.locator("[data-summary]").isVisible(), "finishing the lesson shows the summary and next step");

  // pattern practice needs a finished lesson that teaches a pattern (Unit 0 teaches none): finish the first one
  for (const lp of pages.filter((p) => p.startsWith("lesson/"))) {
    await page.goto(BASE + lp + "#step-9");
    await page.waitForTimeout(150);
    const pats = await page.evaluate(() => JSON.parse(document.getElementById("lesson-data").textContent).patterns.length);
    if (!pats) continue;
    const c2 = page.locator("#step-9 .chip.c-yes");
    for (let i = 0; i < await c2.count(); i++) await c2.nth(i).click();
    await page.locator("[data-finish]").click();
    break;
  }

  await page.goto(BASE + "index.html");
  ok(await page.locator("[data-continue]").isVisible(), "home offers 'continue where you left off'");
  ok(await page.locator(".lesson-list .st-done").count() > 0, "the course map marks the lesson as done");

  await page.goto(BASE + "review.html");
  await page.waitForTimeout(200);
  await page.locator("[data-start-all]").click();
  await page.locator("[data-flip]").click();
  await page.locator('[data-knew="1"]').click();
  ok(await page.locator("[data-session] .card-flash").isVisible(), "a review session runs");

  await page.goto(BASE + "patterns.html");
  await page.locator("[data-pat-start]").click();
  ok(await page.locator("[data-pat-session] .exercise").isVisible(), "pattern practice opens once its lesson is finished");

  await page.goto(BASE + "tones.html#tones");
  await page.waitForTimeout(500);
  await page.locator(".gym-opt").first().click();
  ok(await page.locator(".q-fb:not([hidden])").isVisible(), "a tone gym round asks and answers");
  await page.goto(BASE + "tones.html#p-33");
  await page.waitForTimeout(300);
  ok(await page.locator(".pair-head").isVisible(), "the tone focus link opens the matching tone-pair drill");

  await page.goto(BASE + "progress.html");
  const dl = page.waitForEvent("download");
  await page.locator("[data-export]").click();
  const file = path.join(os.tmpdir(), "kks-export.json");
  await (await dl).saveAs(file);
  const exported = JSON.parse(fs.readFileSync(file, "utf8"));
  ok(exported.v === 1 && Object.keys(exported.lessons).length > 0 && exported.gym, "progress exports to a JSON file (lessons, deck, tone gym)");
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + "progress.html");
  await p2.locator("[data-import]").setInputFiles(file);
  await p2.waitForTimeout(1800);
  const imported = await p2.evaluate((k) => Object.keys(JSON.parse(localStorage.getItem(k) || "{}").lessons || {}).length, KEY);
  ok(imported > 0, "a fresh browser imports the progress file");
  await ctx2.close();

  if (test) {
    await page.goto(BASE + test);
    const firsts = page.locator(".exercise[data-type=choice] .item .opt:nth-child(1)");
    for (let i = 0; i < await firsts.count(); i++) await firsts.nth(i).click();
    await page.locator("[data-finish-test]").click();
    await page.locator("[data-finish-test]").click();
    await page.waitForTimeout(200);
    ok(await page.locator("[data-results] .score-big").isVisible(), "a test shows a score");
  }
  ok(errors.length === 0, `no page errors during the walk-through${errors.length ? ": " + errors.join(" | ") : ""}`);

  // graceful degradation (Audit 01 §10): a browser with no speech recognition and no Hanzi Writer
  // (deleted before any script runs; the script request fails) still runs the lesson with no errors
  const lessonWith = (sel) => pages.filter((p) => p.startsWith("lesson/")).find((p) => fs.readFileSync(path.join(DIST_DIR, p), "utf8").includes(sel)) || lesson;
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx3.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; });
  await ctx3.route(/hanzi-writer\.min\.js/, (r) => r.abort());
  const p3 = await ctx3.newPage();
  const errs3 = [];
  p3.on("pageerror", (e) => errs3.push(e.message));
  await p3.goto(BASE + lessonWith('data-type="say"'));
  await p3.evaluate(() => document.querySelectorAll(".step").forEach((s) => s.classList.add("active")));
  await p3.waitForTimeout(300);
  const sayNote = await p3.locator(".exercise[data-type=say] [data-say-note]").first().textContent().catch(() => "");
  const micShown = await p3.locator(".exercise[data-type=say] [data-mic]:visible").count();
  ok(/can't listen/.test(sayNote || "") && micShown === 0, "without speech recognition, say-it hides the microphone and asks for typing");
  const w = p3.locator(".exercise[data-type=write]").first();
  if (await w.count()) {
    await w.scrollIntoViewIfNeeded();
    await p3.waitForTimeout(800);
    const st = await w.locator("[data-wstatus]").first().textContent();
    ok(/paper/i.test(st || ""), "without Hanzi Writer, write-it falls back to copying on paper");
  }
  ok(errs3.length === 0, `no page errors without speech recognition or Hanzi Writer${errs3.length ? ": " + errs3.join(" | ") : ""}`);
  await ctx3.close();
  await browser.close();
  return out;
}

// "Shénme?" → "shen2me5": tone marks to tone numbers, syllable by syllable (light tone = 5)
function toneNumbers(py) {
  const MARK = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
  const t = py.toLowerCase().replace(/[.?!,]/g, "").normalize("NFD");
  return t.split(/\s+/).map((w) => {
    // split a written word into syllables: each syllable carries at most one mark
    const syl = w.match(/[^aeiouü\u0300-\u030c\u0308]*[aeiouü\u0308]+[\u0300-\u030c]?[aeiouü\u0308]*(?:ng|n(?![aeiouü])|r(?![aeiouü]))?/g) || [w];
    return syl.map((x) => { const m = x.match(/[\u0300\u0301\u0304\u030c]/); return x.replace(/[\u0300\u0301\u0304\u030c]/g, "").replace(/u\u0308/g, "v") + (m ? MARK[m[0]] : 5); }).join("");
  }).join("");
}
