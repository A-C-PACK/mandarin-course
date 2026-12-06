// Stroke data for Hanzi Writer, vendored so stroke animation and "Write it" work offline.
// Source: hanzi-writer-data 2.0 (Make Me a Hanzi; Arphic Public License, src/vendor/LICENSE-hanzi-writer-data-ARPHICPL.txt).
// Each character is stored once in src/vendor/hanzi-writer-data/<char>.json (committed). Missing ones are
// copied from the Sixty Radicals cache (../radicals-site/cache/hw/<hex>.json, same data) or fetched from jsDelivr.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.mjs";

const DIR = path.join(ROOT, "src", "vendor", "hanzi-writer-data");
const RADICALS = path.join(ROOT, "..", "radicals-site", "cache", "hw");
const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";

export async function ensureStrokeData(chars) {
  fs.mkdirSync(DIR, { recursive: true });
  const missing = [];
  for (const c of chars) {
    const f = path.join(DIR, `${c}.json`);
    if (fs.existsSync(f)) continue;
    const cached = path.join(RADICALS, c.codePointAt(0).toString(16) + ".json");
    let data = null;
    if (fs.existsSync(cached)) data = JSON.parse(fs.readFileSync(cached, "utf8"));
    else {
      try {
        const r = await fetch(CDN + encodeURIComponent(c) + ".json");
        if (r.ok) data = await r.json();
      } catch { /* offline: the card simply has no stroke animation */ }
    }
    if (data && data.strokes && data.medians) fs.writeFileSync(f, JSON.stringify({ strokes: data.strokes, medians: data.medians, radStrokes: data.radStrokes }));
    else missing.push(c);
  }
  return missing;
}
