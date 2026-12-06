# 开口说 Kāikǒu shuō · Chinese out loud

A self-study Mandarin Chinese course from zero to HSK 3 (≈ CEFR B1): Mainland Putonghua,
simplified characters and pinyin, set in a year in Chengdu. Levels → units → nine-step
lessons → unit tests → HSK-style level exams, with spaced review (复习), sentence patterns
(句型) and a tone gym (声调). It is a static website: no server, no accounts; progress is
saved in the browser and can be exported. The Chinese twin of `../curso-espanol`, whose
engine it ports.

- **What and why:** [SYLLABUS.md](SYLLABUS.md), [DESIGN.md](DESIGN.md), [RUBRIC.md](RUBRIC.md),
  [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) (how to write lessons and tests).
- **Status:** [PLAN.md](PLAN.md), [PROGRESS.md](PROGRESS.md), [audits/](audits/).

## Build (one command)

```
npm run build        # content/ + data/ + audio/ + src/  ->  dist/   (fails on draft content, missing audio or images)
npm run draft        # the same, but builds without audio and images (for writing); writes audio/manifest.json
npm run serve        # http://localhost:8800/
```

`dist/` is the whole site. It works offline after the first visit (service worker).

## Checks

```
npm test             # qa/crawl.mjs: every page in Chromium, Firefox and WebKit at 390×844 and 1440×900
npm run lint         # qa/zh_lint.mjs: full-width punctuation, traditional characters, pinyin for every word, [[…]] marking, 一/不, US English
npm run contrast     # qa/contrast.mjs: every color pair in DESIGN.md §2
npm run langcheck    # qa/lang_check.mjs: language of parts on the built site (zh-Hans / zh-Latn-pinyin / en)
node qa/shoot.mjs index.html "lesson/1-1.html#step-3" [--fold]   # screenshots → qa/out/review/
```

`npm test` checks links, anchors and assets (clips not yet recorded are listed, not counted,
in a draft build), console and page errors, horizontal overflow on every lesson step,
axe-core (WCAG 2.2 AA; any serious or critical finding fails), load time on throttled 3G,
leftover content markup, and a scripted learner walk-through (pinyin setting, exercises,
tone ID, typed pinyin, strokes and writing, finishing a lesson, review, patterns, tone gym,
export/import, a test). `--shots` saves full-page screenshots in `qa/out/shots/`.

## How the engine works

| Part | Files |
|---|---|
| Build | `build/build.mjs` (shell, pages, deck, gym data, verdict), `lesson.mjs` (nine steps), `test.mjs`, `exercises.mjs` (all exercise types, pitch pictures, whyWrong and key-balance checks) |
| Chinese text | `build/zh.mjs` (content markup → per-word `<ruby>` with per-character `<rt>`, `lang` attributes, full-line pinyin) on top of `build/pinyin.mjs` (segmentation and the display policy; the JS port of `tools/pinyin.py`) and `data/lexicon.json`. Without the lexicon it falls back to `build/fixtures/lexicon.stub.json`. |
| Fonts | `build/fonts.mjs` subsets Noto Sans SC 400/700, Noto Serif SC 600 and LXGW WenKai to the characters the built site uses (budget 600 KB); `src/fonts/` holds Source Sans 3 and Fraunces (Latin + pinyin vowels) |
| Strokes | `build/hanzi.mjs` vendors Hanzi Writer stroke data per character into `src/vendor/hanzi-writer-data/`; `src/vendor/hanzi-writer.min.js` (3.7.2) |
| Browser | `src/js/*.js` (joined in order into `assets/app.js`), `src/styles/app.css`, `src/sw.js` |

## Tools installed for this project (user space)

| Tool | Where | Used for |
|---|---|---|
| Node 24 | `~/tools/node` (`PATH=~/tools/node/bin:$PATH`) | build, QA |
| Playwright 1.64 + @axe-core/playwright | `node_modules` (`npm install`); browsers shared in `~/.cache/ms-playwright` | QA |
| WebKit system libraries | extracted into `~/.cache/ms-playwright/webkit-*/minibrowser-wpe/lib` (see the Spanish README); set `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` (`npm test` does) | WebKit runs |
| fonttools + brotli (`pyftsubset`) | the Spanish course's `.venv`, read-only (Decision D9); override with `PYFTSUBSET=` | CJK subsetting |
| Source fonts | `.cache/fonts/` (not committed): `node tools/fetch_fonts.mjs` downloads them | subsetting |

## Licences

Fonts: SIL Open Font License 1.1 (Noto Sans SC, Noto Serif SC, LXGW WenKai, Source Sans 3,
Fraunces; texts in `src/fonts/`). Hanzi Writer: MIT (`src/vendor/LICENSE-hanzi-writer.txt`).
Stroke data: hanzi-writer-data, from Make Me a Hanzi and the Arphic PL fonts, Arphic Public
License (`src/vendor/LICENSE-hanzi-writer-data-ARPHICPL.txt`). Tone-gym syllable sets and
starter words: the Mandarin Tone Trainer (Austin's). Language data: see `data/raw/SOURCES.md`.
Voices: synthetic (Qwen3-TTS). Illustrations: Ideogram 4 (non-commercial). Course content:
non-commercial educational use.
