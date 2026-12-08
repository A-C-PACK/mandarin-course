// The source fonts the build subsets (DESIGN §3), downloaded into .cache/fonts. The build calls fetchFonts() itself
// when a source is missing (A3-C10: a clean checkout builds with `npm run build`); to fetch ahead of time:
//   node tools/fetch_fonts.mjs
// Sources and licences (all SIL Open Font License 1.1; texts in src/fonts/):
//   Noto Sans SC Regular/Bold, Noto Serif SC SemiBold  github.com/notofonts/noto-cjk (SubsetOTF/SC)
//   LXGW WenKai Regular v1.530                          github.com/lxgw/LxgwWenKai (releases)
//   Source Sans 3, Fraunces (variable)                  github.com/google/fonts (ofl/sourcesans3, ofl/fraunces)
// Source Sans 3 and Fraunces are subset once by hand into src/fonts/ (Latin + Latin Extended-A + the pinyin
// vowels ǎ ǐ ǒ ǔ ǖ ǘ ǚ ǜ); see README "Fonts". The CJK fonts are subset on every build (build/fonts.mjs).
// sha256 is the file the course was built with (2026-12-05); an upstream change is reported, not refused.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const FONT_DIR = path.join(ROOT, ".cache", "fonts");
export const FONTS = {
  "NotoSansSC-Regular.otf": ["https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf", "faa6c9df652116dde789d351359f3d7e5d2285a2b2a1f04a2d7244df706d5ea9"],
  "NotoSansSC-Bold.otf": ["https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Bold.otf", "c6cb5a93abaa9edc8ee7463b7ebb7f42d618d40e6ed2f7a5371c97b0b64767c0"],
  "NotoSerifSC-SemiBold.otf": ["https://github.com/notofonts/noto-cjk/raw/main/Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf", "517d9736136b3b4e9aea742a7e1acda1922aea91a4425bd8db79281934055bf5"],
  "LXGWWenKai-Regular.ttf": ["https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf", "2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b"],
  "SourceSans3[wght].ttf": ["https://github.com/google/fonts/raw/main/ofl/sourcesans3/SourceSans3%5Bwght%5D.ttf", "042fe2cc0b933e328410d7acbd0aa6a1873dca5aef81875f4bc214b08825c7b9"],
  "SourceSans3-Italic[wght].ttf": ["https://github.com/google/fonts/raw/main/ofl/sourcesans3/SourceSans3-Italic%5Bwght%5D.ttf", "39e3ab05ccd7cb94907c31005bb5bec1d5432f0b096a2b782976e217a540eb6c"],
  "Fraunces[SOFT,WONK,opsz,wght].ttf": ["https://github.com/google/fonts/raw/main/ofl/fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf", "177ff6c0f14e5550a3c624247cd1189611d4eb65d000b14944c63d967958abbb"],
};

/** Download the named sources (default: all) that aren't in .cache/fonts yet. Throws if one can't be fetched. */
export async function fetchFonts(names = Object.keys(FONTS), log = console.log) {
  fs.mkdirSync(FONT_DIR, { recursive: true });
  for (const name of names) {
    const [url, sha] = FONTS[name];
    const f = path.join(FONT_DIR, name);
    if (fs.existsSync(f) && fs.statSync(f).size > 100000) continue;
    log(`fonts: downloading ${name} …`);
    const r = await fetch(url);
    if (!r.ok) throw new Error(`font download failed: ${name} (HTTP ${r.status} from ${url})`);
    const buf = Buffer.from(await r.arrayBuffer());
    const got = crypto.createHash("sha256").update(buf).digest("hex");
    if (got !== sha) log(`fonts: note: ${name} differs from the version the course was built with (sha256 ${got.slice(0, 12)}…)`);
    fs.writeFileSync(f + ".part", buf);
    fs.renameSync(f + ".part", f);
    log(`fonts: got ${name} (${(buf.length / 1048576).toFixed(1)} MB)`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await fetchFonts(); console.log("fonts: all sources in .cache/fonts"); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
