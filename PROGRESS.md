# PROGRESS

## Log
- **2026-12-05** Project started at Austin's request ("make a Chinese course like the
  Spanish course we made"); he chose zero → HSK 3 / B1, Mainland simplified, fully
  autonomous. RUBRIC.md (adapted from the Spanish one) and START_PROMPT.md written.
  Data: HSK 2026 syllabus lists (words, characters, handwriting characters, grammar) for
  levels 1–3 and the complete-hsk-vocabulary dataset saved to `data/raw/`. SYLLABUS.md,
  DESIGN.md and PLAN.md written (F0).
- **2026-12-05** F2 language data done (see `docs/LANGUAGE_DATA.md`). `data/lexicon.json`:
  all 1,011 HSK 2026 level 1–3 items with hand-written pinyin, POS, measure word and learner
  gloss (`data/src/hsk_words.txt`), 54 course names/places, 58 course words, 17,197 common
  CC-CEDICT words (CC BY-SA, recorded in `data/raw/SOURCES.md`), readings for 9,630
  characters. `data/hanzi.json`: 655 HSK characters (+343 more) with readings, strokes,
  radical, decomposition, components, sound-part hints, Sixty Radicals names, families,
  sourced etymology and memory notes. `tools/pinyin.py` + `build/pinyin.mjs` (same output;
  159 shared test cases pass in both). `tools/coverage.py` runs on the draft content.
  `data/plan/assignment.json`: every word item and character placed in a lesson.
  Found: the raw 2026 lists hold **655 characters** (246 + 125 + 284) and **250
  handwriting characters** (100 + 150), not 652 / 248 as SYLLABUS.md and D1/D7 say (D17);
  SYLLABUS.md cites no lesson for grammar points **G1-42, G1-46, G1-48, G3-25, G3-33**
  (`tools/coverage.py` lists them); now placed: G1-42, G1-46, G1-48 in 1.1, G3-33 in 12.1, G3-25 in 13.2.

## Decisions
- **D1 Target list: the 2026 HSK exam syllabus** (1,011 words, 655 characters, 244 grammar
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
- **D7 Handwriting is taught only for the 250 handwriting-list characters**, the HSK
  syllabus's own split; everything else is recognition + typing with a pinyin IME.
- **D8 Ruby per word, rt hidden from screen readers**, with full pinyin in the transcript
  panel: reading "中 zhōng 国 guó" aloud character by character is worse than reading the
  line once.
- **D9 Python tools run on the Spanish course's venv** (Whisper, pyloudnorm, PyTorch: 5.9
  GB) read-only, instead of a second copy; anything new goes in a small venv of this
  project.
- **D10 Grammar codes G1-01 … G3-96** number the 2026 syllabus grammar list in its own
  order, because that list has no official codes.

- **D11 HSK glosses are written by hand, not cleaned from CC-CEDICT**: all 1,011 items
  (`data/src/hsk_words.txt`) have a short US-English learner gloss, core meaning first,
  with the sense the syllabus means (点2 "order (food)", 会2 "meeting"); CC-CEDICT supplies
  only the 17k non-HSK words, whose auto-cleaned glosses are marked `src: cedict`.
- **D12 Particles written as separate pinyin words** (*kàn le, qù guo, kāi zhe, pǎo de
  kuài*), not joined to the verb as GB/T 16159 prescribes for 了/着/过: the learner sees
  each particle, and ruby is per word anyway. Otherwise GB/T: *dì-yī*, *Měiguó rén*,
  *Lǐ Yǎ*, *Zhāng āyí* (title lowercase), *yìbǎi líng bā*, *liǎng-sān ge*, *Éméi Shān*.
- **D13 Unstressed 个, 上, 里 written neutral** (*yí ge, zhè ge, zhuōzi shang, jiā li*);
  一/不 sandhi uses the underlying tone (*yí ge*); X一X and X不X neutral (*kàn yi kàn,
  shì bu shì*); 一 keeps *yī* in months, dates, ordinals, digit strings, after a numeral
  and at the end; AABB adjectives keep their tones (*gāogāoxìngxìng*).
- **D14 Polyphones: word → context rule → build error.** A polyphone inside a lexicon
  word takes the word's reading; a lone one goes through a small rule set (得 after a verb
  *de*, after a pronoun *děi*; 还 before a verb *hái*, before a noun/pronoun *huán*; 只 after
  a number *zhī* …); when no rule decides, `AmbiguousReading` names the character and the
  content must write `{字|pīnyīn}`. Characters whose other reading only occurs inside
  words get their standalone reading (了 *le*, 都 *dōu*, 觉 *jiào*, 便 *biàn*).
- **D15 Sense-split syllabus items stay separate** (点1/点2, 会1/会2, 花1/花2, 站1/站2,
  得 ×3, 地 ×2, 还, 长, 只, 过 ×2, and the level-3 re-listings of 分 回 家 头 有些 一会儿):
  each has its own gloss, level and lesson; the lexicon keeps one entry per written form
  with the others under `senses`.
- **D16 Assignment pulls 11 items forward** because the story needs them from the start
  (姓, 阿姨, 经理 in 1.1; 同事 1.2; 号码 1.3; 奶奶, 爷爷, 叔叔 2.1; 附近 2.3; 每 4.2; 周末
  8.1) and glosses 12 more early (小区, 斤, 碗, 菜单, 筷子, 辣, 床, 路口, 红绿灯, 丢, 不见);
  碗 and 斤 are taught formally in 13.1 as SYLLABUS says.
- **D17 The raw 2026 lists are the reference**: 655 characters and 250 handwriting
  characters (not 652 / 248); counts in SYLLABUS.md and D1/D7 are approximate.
- **D18 Forward use inside English explanations is reported apart** (`[[贵]]` in a "watch
  out" note is explained by the English around it) and does not fail `coverage.py
  --strict`; forward use in Chinese text does.

## For Austin to review
(none yet)

## Rubric questions
(none yet)
