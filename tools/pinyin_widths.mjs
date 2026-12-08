// Advance widths of the pinyin font (Source Sans 3 at weight 500, as rt sets it) → build/fixtures/pinyin-widths.json,
// in em. build/zh.mjs uses them to know how far a word's pinyin overhangs its characters (A3-C6).
// Rerun after changing the pinyin font or weight:  node tools/pinyin_widths.mjs
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const font = fs.readFileSync(path.join(ROOT, "src", "fonts", "source-sans-3.woff2")).toString("base64");
const chars = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙÜ' -’.…?"];
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:200 900}</style>`);
const widths = await page.evaluate(async (chars) => {
  await document.fonts.load('500 100px P');
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = '500 1000px P';
  return Object.fromEntries(chars.map((c) => [c, Math.round(ctx.measureText(c).width) / 1000]));
}, chars);
await browser.close();
fs.writeFileSync(path.join(ROOT, "build", "fixtures", "pinyin-widths.json"), JSON.stringify({ font: "Source Sans 3", weight: 500, unit: "em", widths }) + "\n");
console.log(`wrote build/fixtures/pinyin-widths.json (${chars.length} characters; a = ${widths.a} em, m = ${widths.m} em)`);
