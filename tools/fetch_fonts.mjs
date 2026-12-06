// Download the source fonts the build subsets (DESIGN §3) into .cache/fonts. Run once:  node tools/fetch_fonts.mjs
// Sources and licences (all SIL Open Font License 1.1; texts in src/fonts/):
//   Noto Sans SC Regular/Bold, Noto Serif SC SemiBold  github.com/notofonts/noto-cjk (SubsetOTF/SC)
//   LXGW WenKai Regular v1.530                          github.com/lxgw/LxgwWenKai (releases)
//   Source Sans 3, Fraunces (variable)                  github.com/google/fonts (ofl/sourcesans3, ofl/fraunces)
// Source Sans 3 and Fraunces are subset once by hand into src/fonts/ (Latin + Latin Extended-A + the pinyin
// vowels ǎ ǐ ǒ ǔ ǖ ǘ ǚ ǜ); see README "Fonts". The CJK fonts are subset on every build (build/fonts.mjs).
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, ".cache", "fonts");
const FILES = {
  "NotoSansSC-Regular.otf": "https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf",
  "NotoSansSC-Bold.otf": "https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Bold.otf",
  "NotoSerifSC-SemiBold.otf": "https://github.com/notofonts/noto-cjk/raw/main/Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf",
  "LXGWWenKai-Regular.ttf": "https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf",
  "SourceSans3[wght].ttf": "https://github.com/google/fonts/raw/main/ofl/sourcesans3/SourceSans3%5Bwght%5D.ttf",
  "SourceSans3-Italic[wght].ttf": "https://github.com/google/fonts/raw/main/ofl/sourcesans3/SourceSans3-Italic%5Bwght%5D.ttf",
  "Fraunces[SOFT,WONK,opsz,wght].ttf": "https://github.com/google/fonts/raw/main/ofl/fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf",
};
fs.mkdirSync(DIR, { recursive: true });
for (const [name, url] of Object.entries(FILES)) {
  const f = path.join(DIR, name);
  if (fs.existsSync(f) && fs.statSync(f).size > 100000) { console.log("have", name); continue; }
  const r = await fetch(url);
  if (!r.ok) { console.error("failed", name, r.status); process.exitCode = 1; continue; }
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  console.log("got", name, fs.statSync(f).size);
}
