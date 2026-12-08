# Accessibility: keyboard and screen-reader check

Audit 01 (§9) asked for a recorded manual pass, because axe-core alone can't show that the course is
"usable by keyboard" or that ruby reads sensibly. This file records that pass and what it fixed. Rerun
it with `node qa/a11y_walk.mjs` (logs in `qa/out/a11y/`; exit code 1 on any problem).

- **Date:** 2026-12-07 (Audit 01 fixes, D62).
- **Scope:** lesson 1.1 end to end (all nine steps), the Unit 1 test, the 声调 Tone gym and 复习 Review,
  in Chromium at 390×844 and 1440×900.
- **Method.** No NVDA or VoiceOver runs on this machine (a headless Linux box), so the screen-reader
  side is checked on what those readers consume: Playwright's ARIA snapshot of each step (the
  accessibility tree: roles, names, states, text in reading order). The keyboard side is real key
  presses, with no mouse and no programmatic clicks:
  1. **Tab walk.** From the top of each page (each lesson step), Tab until focus wraps. Every stop is
     logged with its role and accessible name and checked for: a visible focus indicator (outline or
     box-shadow), being on screen, not hidden under the sticky header, not covered by anything else
     (the fixed tab bar, a toast), and having a name.
  2. **Operating every exercise from the keyboard.** For each exercise in lesson 1.1 and the test:
     Enter or Space on an option in every answer group (choice, listen, pinyin/characters, tone ID),
     typing into gaps then Enter, Enter on each order tile then Check, Enter/Space on a match pair,
     typing a say-it answer then Enter, and the write-it buttons. It passes when a live region
     (`aria-live`) announces the result or the chosen button is `aria-pressed`.
  3. **Two flows.** Review: Tab to "Review due cards", Enter, Enter (Show answer), Enter (I knew it),
     checking where focus lands each time. Tone gym: Tab to "Pick the tone", Enter, Tab to an answer,
     Enter, and read what the live region announces.

## Results

| Page | Tab stops | Problems found | After fixes |
|---|---|---|---|
| Lesson 1.1, steps 1–9 | 70, 79, 117, 52, 141, 22, 16, 34, 25 | 96 focus stops hidden under the phone tab bar; 16 (desktop) and some phone stops under a toast | 0 |
| Unit 1 test | 227 | 25 stops hidden under the phone tab bar | 0 |
| Tone gym | 104 | 2 under the tab bar | 0 |
| Review | 21 | 2 under the tab bar | 0 |

Every stop has a visible focus ring (`:focus-visible`, 3 px indigo) and an accessible name at both
sizes. All 15 exercises in lesson 1.1 and all 9 in the test answer from the keyboard with a spoken
result. The review and tone-gym flows work end to end: focus moves to "Show answer", then "I knew it",
then the next card's "Show answer"; in the gym, the result ("Not quite. 姓 xìng … 4th tone · falling.
You heard high and level…") is announced.

## Fixed

1. **Focus hidden under the fixed tab bar (phone; WCAG 2.2 2.4.11 Focus Not Obscured).** Tabbing
   scrolls the focused control just into view, which on a phone is behind the 60 px bottom tab bar:
   125 stops across the four pages. Fix: `scroll-padding-bottom` on `html` under 720 px (the sticky
   header already had `scroll-padding-top`). 125 → 0.
2. **Focus hidden under a toast.** "12 words added to your review deck" sits over the bottom of the
   screen for 4 s, over whatever the learner tabs to next. Fix: a toast hides itself when the focused
   element moves under it (`toast()` in `src/js/03-ui.js`).
3. **Nondescript play buttons in exercises.** Every item's play button in listen, tone ID,
   pinyin/characters and gap items was named "Listen": a screen-reader user tabbing through 20 of them
   heard the same word 20 times. They are now "Listen to item 1", "Listen to item 2", … (dialogue
   lines were already "Listen to line n").
4. **Doubled exercise headings.** A heading read "Tone ID Tone ID: listen and choose…": the visual
   type chip plus a title that starts with the same words. The chip is now `aria-hidden` when the
   title already starts with it, and otherwise followed by a hidden colon ("Choose: Listen once…").

## How the course reads in a screen reader (checked in the ARIA tree)

- **Ruby.** Every `<rt>` is `aria-hidden`, so a line reads as characters only ("你好！请问，你是李雅吗？"),
  not "你 nǐ 好 hǎo". Pinyin is one button away ("Pīnyīn line", which shows the whole line in pinyin
  under `lang="zh-Latn-pinyin"`), and every dialogue has a transcript with characters, pinyin and
  English. Words are separate `<ruby>` elements, which some readers pause between; meaning is unaffected.
- **Glossed words** are buttons, so the gloss is reachable without hovering. Each is named by
  `aria-labelledby` from two elements, the word (`lang="zh-Hans"`) and its English gloss (`lang="en"`, in the
  tooltip), so its name ("欢迎 welcome" in the accessibility tree of Chromium, Firefox and WebKit) never mixes
  languages in one attribute (A3-C9; it was `aria-label="欢迎: welcome"` inside `lang="zh-Hans"`).
- **Tone ID** reads "Listen to item 1 · Listen. Which tone does each syllable have? · Syllable 1 ·
  group Tone of syllable 1: Tone 1: high, Tone 2: rising, Tone 3: low, Tone 4: falling". The chosen
  tone is `aria-pressed`, and the result names the tones in words ("3 + 3 (said 2 + 3), rising, then
  low, with a dip"), never by color alone. Pitch pictures are `role="img"` with a spoken description
  ("Pitch: falling").
- **Answer options** are buttons in a group named "Answers"; the letter key (A, B, C) is
  `aria-hidden`, and Chinese options carry `lang="zh-Hans"`.
- **Order the tiles:** each tile is a button; Enter moves it between the pool and the answer and
  keeps focus on it, so the order can be built and corrected from the keyboard.
- **Match:** buttons with `aria-pressed` for the selected half; a wrong pair is announced ("你 doesn't
  mean …. Try again."), a right pair names the word, its pinyin and meaning.
- **Review cards** are a region "Review session" whose card says which card it is ("Word · card 2 ·
  18 left after this").

## Known limits (not failures)

- **Write it** (drawing strokes with Hanzi Writer) needs a pointer or touch: handwriting is
  path-dependent input, the exception in WCAG 2.1.1. Keyboard users get "Watch" (the stroke-order
  animation, or numbered stroke frames with reduced motion) and the text "Copy it on paper, stroke by
  stroke". Write-it never counts toward a test score.
- **"Listen first, then show the characters"** blurs the dialogue text for sighted learners; a screen
  reader still reads it. Hiding it from the accessibility tree would leave a blind learner with no way
  to reveal it, so the text stays readable.
- No real NVDA/VoiceOver session has been recorded: this machine can't run them. The ARIA tree is
  what they read, so the remaining risk is reader-specific (for example how a reader voices `lang`
  switches mid-line), worth a check on a Mac or Windows machine.
