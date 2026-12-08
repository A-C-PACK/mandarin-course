# Review guide (state at 2026-12-08, commit 11b4ea6)

## Built
- **Level 1 complete:** Units 0–5. That's 15 lessons, 4 unit tests and the HSK 1 mock exam.
- **Assets:** 1,444 audio clips and every illustration.
- **HSK 1 coverage:** 300/300 words, 246/246 characters, 70/70 grammar points.
- **Whole course (HSK 1–3):** 330 of 1,011 words, 263 of 655 characters, 70 of 244 grammar points.
- **Not started:** Units 6–16, the HSK 2 and HSK 3 mock exams, and the level finals.

## How to open it
```
cd ~/projects/zhongwen-course
export PATH=~/tools/node/bin:$PATH
npm run build        # about 30 s; on a fresh checkout run npm install first
npm run serve        # then open http://localhost:8800/
```
Microphone exercises (say it) need Chrome or Edge on localhost.

## What to look at first (about an hour)
1. **Home → How it works.** Check the course map and the progress page.
2. **Lesson 0-1 (sounds) and 1-1:** the first-time experience.
   - Tap the pinyin setting: All / New / Off.
   - Try the tone colors.
3. **One later lesson, 4-2 or 4-3,** taken in full: nine steps, about 110 minutes in two or three sittings.
4. **The HSK 1 mock exam:** `test/hsk1.html`.
   - It's 40 items and 32 minutes, and the score breaks down by section.
   - The question types follow the older official sample paper. The 2026 sample paper couldn't be fetched (docs/EXAMS.md).
5. **Review, 句型 and the tone gym (声调)** from the top menu.
6. **On a phone:** open the same pages at a narrow window width, or from a phone on the same network.

## Listening (Austin's ear)
- **`docs/AUDIO_LISTEN.md`:** three clips that passed the machine checks only under the names rule:
  - Carter是姓吗？
  - CHEN 李雅，现在几点？
  - LIU 李雅姐，中秋节快乐！
- **`docs/RERECORD_A4.md`:** two clips flagged for a human ear:
  - 我会说一点儿 (weak -r)
  - `b149fa834bd8` (Whisper hears 您 as 你)
- **`voices/auditions/index.html`:** six voices nobody has heard yet:
  - older woman, older man, young woman
  - Gāo Fēng, Dàwèi, Wú Lín
- **Dàwèi sounds native.** The TTS model can't produce a foreign accent. PROGRESS.md proposes a content fix.

## Open questions for you
- **Chinese accuracy is the weak point.** Audit 04 found 11 errors. All 11 are now fixed at their cause, with regression tests, but every audit so far has found new ones. A native Mainland speaker reading Units 0–5 (about 15 hours) is the most useful next step.
- **Continue to Units 6–16?** If yes: the same build-and-audit loop, with a native-speaker sign-off per unit.
- **Load time:** the exam page is 1.56 s on throttled 3G, against a 1.5 s target. Every other page is under the target.

## Last full check (clean checkout, 7161bbe)
- **Build:** 34 pages, 0 unrecorded clips, 27 s.
- **`npm test`:** 0 failures across Chromium, Firefox and WebKit at phone and desktop sizes. 0 axe findings and 7,096 links with 0 broken.

## Housekeeping you can do
These are gitignored build copies, and I'm blocked from deleting them:
- `dist`
- `.dist-a4`, `.dist-c6`, `.dist-c6b`
- `.dist-u5a` through `.dist-u5g`
- `~/zp`
- The partial preview artifact on claude.ai.
