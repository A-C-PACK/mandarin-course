// Quick screenshots for review: node qa/shoot.mjs page[#hash] … [--fold]  (phone + desktop, Chromium) → qa/out/review/
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "../tools/serve.mjs";
const OUT = path.resolve("qa/out/review");
fs.mkdirSync(OUT, { recursive: true });
const server = await serve(8812);
const browser = await chromium.launch();
const pages = process.argv.slice(2).filter((a) => !a.startsWith("--"));
for (const [name, vp] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log("console", m.text()); });
  for (const p of pages) {
    await page.goto("http://127.0.0.1:8812/" + p, { waitUntil: "load" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${name}-${p.replace(/[\/#.]/g, "_")}.png`), fullPage: !process.argv.includes("--fold") });
  }
  await ctx.close();
}
await browser.close(); server.close();
