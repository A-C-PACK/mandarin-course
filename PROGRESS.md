# PROGRESS

## Log
- **2026-12-05** Project started at Austin's request ("make a Chinese course like the
  Spanish course we made"); he chose zero → HSK 3 / B1, Mainland simplified, fully
  autonomous. RUBRIC.md (adapted from the Spanish one) and START_PROMPT.md written.
  Data: HSK 2026 syllabus lists (words, characters, handwriting characters, grammar) for
  levels 1–3 and the complete-hsk-vocabulary dataset saved to `data/raw/`. SYLLABUS.md,
  DESIGN.md and PLAN.md written (F0).

## Decisions
- **D1 Target list: the 2026 HSK exam syllabus** (1,011 words, 652 characters, 244 grammar
  points for levels 1–3), not the 2021 standard's 2,245 words: it is what learners are
  examined on from 2026, and it fits a 60–70 hour self-study course. Coverage against the
  2021 lists is reported too.
- **D2 Shape: 17 units, 44 lessons** (Unit 0 for sounds; levels of 4 + 4 + 5 content
  units): level 3 adds 507 words, so it gets five units.
- **D3 Home city Chengdu**, protagonist Leah Carter (李雅): a different city, cast and
  protagonist from the Spanish course; Chengdu gives food, teahouses, a tech industry and
  nearby UNESCO sites, and Sichuanese offers a labeled contrast with Putonghua.
- **D4 Leah's lines are voiced as fluent Putonghua**: her lines are the model answers, so
  they must be correct models, not a learner accent.
- **D5 Pinyin display**: 一/不 written with their spoken tones, third-tone sandhi
  unmarked, neutral tone unmarked, word-based spacing (most current textbooks do the same).
- **D6 Pinyin fades by level** (all → new words → glossed only), with a remembered
  *All / New / Off* setting: support early, reading pressure later.
- **D7 Handwriting is taught only for the 248 handwriting-list characters**, the HSK
  syllabus's own split; everything else is recognition + typing with a pinyin IME.
- **D8 Ruby per word, rt hidden from screen readers**, with full pinyin in the transcript
  panel: reading "中 zhōng 国 guó" aloud character by character is worse than reading the
  line once.
- **D9 Python tools run on the Spanish course's venv** (Whisper, pyloudnorm, PyTorch: 5.9
  GB) read-only, instead of a second copy; anything new goes in a small venv of this
  project.
- **D10 Grammar codes G1-01 … G3-96** number the 2026 syllabus grammar list in its own
  order, because that list has no official codes.

## For Austin to review
(none yet)

## Rubric questions
(none yet)
