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
npm run serve        # http://localhost:8800/ (HOST=0.0.0.0 npm run serve to reach it from the network)
```

From a clean checkout it is `npm install && npm run build` (Node 24 and Python 3 with `venv` on the PATH).
The first build downloads the source fonts into `.cache/fonts/` (checked against their SHA-256) and, when no
`pyftsubset` is found, creates `.cache/venv` with fonttools and brotli for the CJK subsetting; later builds
reuse both. `PYFTSUBSET=/path/to/pyftsubset` picks another subsetter.

`dist/` is the whole site. It works offline after the first visit (service worker).
Its pages link to each other relatively, except `404.html`, which a host serves at any missed URL and so
uses root-relative links: publish the site at a domain root, or build with `SITE_BASE=/path/` for a project
path (for example `SITE_BASE=/kaikou-shuo/ npm run build`).

## Checks

```
npm test             # qa/crawl.mjs: every page in Chromium, Firefox and WebKit at 390×844 and 1440×900,
                     #   axe, Chinese under 18 px (every visible run, every step), throttled-3G load of every lesson
                     #   and test (2 s budget, 1.5 s target), smoke walk-through
                     #   (QA_PORT=… to run beside another crawl; node qa/crawl.mjs --perf-only for load times alone)
npm run lint         # qa/zh_lint.mjs: full-width punctuation, traditional characters, pinyin for every word, [[…]] marking, 一/不, US English
npm run contrast     # qa/contrast.mjs: every color pair in DESIGN.md §2
npm run langcheck    # qa/lang_check.mjs: language of parts on the built site (zh-Hans / zh-Latn-pinyin / en)
npm run a11y         # qa/a11y_walk.mjs: keyboard-only walk + ARIA tree of lesson 1.1, the test, tone gym, review (docs/ACCESSIBILITY.md)
node qa/shoot.mjs index.html "lesson/1-1.html#step-3" [--fold]   # screenshots → qa/out/review/
```

`npm test` checks links, anchors and assets (clips not yet recorded are listed, not counted,
in a draft build), console and page errors, horizontal overflow on every lesson step,
axe-core (WCAG 2.2 AA; any serious or critical finding fails), load time on throttled 3G,
leftover content markup, and a scripted learner walk-through (pinyin setting, exercises,
tone ID, typed pinyin, strokes and writing, finishing a lesson, review, patterns, tone gym,
export/import, a test), and ruby layout (§2c, every engine and size with all steps and answers shown:
closing punctuation within 1.5 px of its character; English blocks with inline Chinese keep one line height).
`--shots` saves full-page screenshots in `qa/out/shots/`.

## How the engine works

| Part | Files |
|---|---|
| Build | `build/build.mjs` (shell, pages, deck, gym data, verdict), `lesson.mjs` (nine steps), `test.mjs`, `exercises.mjs` (all exercise types, pitch pictures, whyWrong and key-balance checks) |
| Chinese text | `build/zh.mjs` (content markup → per-word `<ruby>` with per-character `<rt>`, `lang` attributes, full-line pinyin) on top of `build/pinyin.mjs` (segmentation and the display policy; the JS port of `tools/pinyin.py`) and `data/lexicon.json`. Without the lexicon it falls back to `build/fixtures/lexicon.stub.json`. |
| Fonts | `build/fonts.mjs` subsets Noto Sans SC 400/700, Noto Serif SC 600 and LXGW WenKai to the characters the built site uses (budget 600 KB); `src/fonts/` holds Source Sans 3 and Fraunces (Latin + pinyin vowels) |
| Strokes | `build/hanzi.mjs` vendors Hanzi Writer stroke data per character into `src/vendor/hanzi-writer-data/`; `src/vendor/hanzi-writer.min.js` (3.7.2) |
| Browser | `src/js/*.js` (joined in order into `assets/app.js`), `src/styles/app.css`, `src/sw.js` |

## Illustrations

```
PY=../curso-espanol/.venv/bin/python                # Pillow, read-only (D9)
$PY tools/images.py render ID… | --missing          # art/scenes.json → art/raw/ID.png (Ideogram 4, ~5 min each)
$PY tools/images.py crops ID                        # zoomed crops in art/crops/ for the full-size inspection
$PY tools/images.py accept ID "why"                 # verdict → art/review.json, publish src/img/ID-{1200,640}.webp
$PY tools/images.py reject ID "why"                 # → art/raw/ID_rejN.png, new seed, back in the queue
$PY tools/images.py check | status
```

Scenes, alt texts and seeds are in `art/scenes.json`; the cast's fixed descriptions in
`tools/images.py` (`PEOPLE`) and `art/cast.md`. Ideogram runs through
`tools/ideogram_lean.py` (stock weights, ~21 GB peak instead of ~41 GB) with
`HF_HUB_OFFLINE=1`, so it fits beside the resident vLLM and TTS servers. Every render is
inspected at full size before it is accepted; the reasons for each verdict are kept in
`art/review.json` (fake-character procedure: DESIGN.md §7). Raw renders are not committed;
the published WebPs are. Image ids: `hero`, `u00`–`u16` (unit covers, from `content/course.js`),
`l<unit>-<n>` (lesson scenes, `image.id` in the lesson file; copy the scene's `alt`).

## Watching progress

`tools/status.py` writes `status/index.html`: units and lessons with what each still waits
on (content, draft flag, clips without a passing QA record, images), audio progress per voice
from `audio/qa.json`, audit scores, open fix items from PLAN.md, illustrations (accepted,
waiting for review, to render, rejected with reasons) and recent commits.

```
nohup tools/status_loop.sh >/dev/null 2>&1 &   # rewrite every minute; serve on 127.0.0.1:
                                               #   http://localhost:8820/status/  dashboard
                                               #   http://localhost:8823/         draft preview (preview/, every 10 min)
kill <its PID>                                 # stops both servers (don't pkill -f)
../curso-espanol/.venv/bin/python tools/status.py --snapshot   # status/snapshot.html: one self-contained file for the phone
```

## Tools installed for this project (user space)

| Tool | Where | Used for |
|---|---|---|
| Node 24 | `~/tools/node` (`PATH=~/tools/node/bin:$PATH`) | build, QA |
| Playwright 1.64 + @axe-core/playwright | `node_modules` (`npm install`); browsers shared in `~/.cache/ms-playwright` | QA |
| WebKit system libraries | extracted into `~/.cache/ms-playwright/webkit-*/minibrowser-wpe/lib` (see the Spanish README); set `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` (`npm test` does) | WebKit runs |
| fonttools + brotli (`pyftsubset`) | `.cache/venv` (not committed), made by the first build (fonttools 4.66.1, brotli 1.2.0); an existing `pyftsubset` on the PATH or `PYFTSUBSET=` is used first | CJK subsetting |
| Source fonts | `.cache/fonts/` (not committed): the build downloads what is missing (`node tools/fetch_fonts.mjs` does it alone) | subsetting |

## Licences

Fonts: SIL Open Font License 1.1 (Noto Sans SC, Noto Serif SC, LXGW WenKai, Source Sans 3,
Fraunces; texts in `src/fonts/`). Hanzi Writer: MIT (`src/vendor/LICENSE-hanzi-writer.txt`).
Stroke data: hanzi-writer-data, from Make Me a Hanzi and the Arphic PL fonts, Arphic Public
License (`src/vendor/LICENSE-hanzi-writer-data-ARPHICPL.txt`). Tone-gym syllable sets and
starter words: the Mandarin Tone Trainer (Austin's). Language data: see `data/raw/SOURCES.md`.
Voices: synthetic (Qwen3-TTS). Illustrations: Ideogram 4 (non-commercial). Course content:
non-commercial educational use.
