# Rubric: what "professional" means for this course

This rubric is the quality bar for the zero-to-HSK 3 (CEFR A1–B1) Mandarin Chinese course.
A separate reviewer scores the course against it after each finished unit, and the build
loop stops only when it passes (see "Passing" at the end). It is adapted from the rubric of
the Spanish course (`../curso-espanol/RUBRIC.md`), which went through ten audits.

"Professional" means: **a paying adult learner, a Chinese teacher reviewing it for adoption,
and a UX designer would all find nothing to complain about.** Benchmarks are published
course materials such as *Integrated Chinese*, *New Practical Chinese Reader*, the *HSK
Standard Course*, *Assimil Chinese*, and the best paid apps for polish (Hello Chinese, Du
Chinese, Pleco for dictionary quality). The content inventory follows the *Chinese
Proficiency Grading Standards for International Chinese Language Education* (GF 0025—2021,
"HSK 3.0") levels 1–3 and the CEFR Companion Volume (2020).

## How to score

- Each criterion is scored 1–5. Descriptors are given for 1, 3 and 5. A 2 or 4 means
  "between those".
- Every score needs **evidence**: file paths, screenshots, quoted Chinese (characters and
  pinyin), measurements. A score with no evidence doesn't count.
- Score what is actually built. Planned work counts for nothing. A unit that isn't built
  yet makes "Coverage" fail, not any other criterion.
- If a criterion has a **gate**, failing the gate caps the score at the number shown,
  however good the rest is.
- Sample, don't skim. Each audit must open at least 3 lessons at random (one per level
  where possible), every assessment built so far, and the home page and navigation, on
  both a phone-sized screen (390×844) and a desktop screen (1440×900).

---

## 1. Coverage and level alignment

Does the course actually take a learner from zero to HSK 3 / B1?

- **1:** Units are a list of topics. Many HSK 1–3 syllabus items or CEFR A1–B1 functions
  are missing, or the levels are mislabeled.
- **3:** Every can-do in SYLLABUS.md is taught. Grammar, vocabulary and characters roughly
  follow the HSK 3.0 levels 1–3 lists, but there are gaps. Listening, reading (in
  characters) and writing are thinner than speaking.
- **5:** SYLLABUS.md maps every unit to CEFR descriptors and to the HSK 3.0 syllabus
  (syllables, characters, words, grammar points, topics, tasks), and the built course
  matches the syllabus exactly. Coverage of the HSK 3.0 level 1–3 word, character and
  grammar lists is measured by a script and reported. All four skills plus interaction
  appear at every level, in proportions a teacher would recognize. Level 3 exit content
  really is B1-level: narrating past events, giving opinions with reasons, handling
  unexpected problems.
- **Gate:** any can-do statement with no lesson teaching it → max 3.

## 2. Progression and recycling

Does each lesson build on the last, and does old material come back?

- **1:** Lessons are standalone. New grammar or characters show up before they are taught,
  and nothing is reviewed.
- **3:** The order is sensible and each unit has a review section, but words, characters
  and structures rarely reappear after their own unit.
- **5:** No structure, word or character is required before it's taught (or it's glossed
  with pinyin and meaning). Pinyin support fades on a documented, consistent schedule as
  characters are learned. Every unit deliberately recycles earlier material, and there are
  review units at the end of each level. Spaced practice (words, characters and sentence
  patterns) covers the whole course, not just one unit.
- **Gate:** finding a structure, word or character used actively before it was taught
  (unglossed) → max 3.

## 3. Accuracy and naturalness of the Chinese

Is the Chinese right, and does it sound like real people?

- **1:** Wrong characters, wrong pinyin or tones, calques from English, or mixed
  traditional/simplified forms.
- **3:** Error-free, but stiff: textbook dialogues nobody would actually say, no particles
  or fillers, everyone speaks in complete sentences.
- **5:** Error-free: characters (simplified, standard forms), pinyin with tone marks that
  match the characters (including the course's documented policy on tone sandhi for 一,
  不 and third tones, neutral tones and 儿化), word segmentation in pinyin, measure words,
  word order and punctuation (full-width Chinese punctuation in Chinese text). It's
  idiomatic contemporary Mainland Putonghua with natural particles and discourse markers
  (吧、呢、啊、嗯、那个、对了 where appropriate), and register fits each situation (您/你,
  names and titles). English glosses are accurate.
- **Gate:** each error the reviewer finds (character, pinyin/tone, measure word, grammar,
  wrong word) is listed. Three or more errors → max 2. One or two → max 4.

## 4. Teaching design

Does each lesson actually teach?

- **1:** Content is presented but there's no practice, or only multiple choice.
- **3:** Lessons follow a cycle of input → practice → output, but the practice is
  mechanical and the output task is vague.
- **5:** Every lesson has: a clear can-do goal at the top; meaningful input (a dialogue
  or text with audio) before any explanation; grammar explained briefly in English with
  examples drawn from the input; pronunciation and tone work where the lesson needs it;
  characters taught explicitly (components, stroke order, meaning–sound links), not just
  shown; controlled practice that moves to freer practice; and a real communicative output
  task (a role play, the AI-partner prompt, a short piece of writing in characters or
  pinyin as the level allows). It ends with a self-check against the can-do. Instructions
  are short enough that a learner never wonders what to do.
- **Gate:** any lesson without an output task → max 3.

## 5. Assessment

Can learners and teachers tell what has been learned?

- **1:** No tests, or tests that only check recognition.
- **3:** Each unit has a quiz with feedback, and there's a score.
- **5:** Each unit has a test covering all of its can-dos, including a speaking or
  writing task with a model answer and a checklist, and items that test tones and
  characters, not only meaning. Each level has an exit test in the style of HSK 1, 2 and 3
  (listening, reading and, at level 3, writing sections; sample tasks, not copies). Wrong
  answers get an explanation, not just "Incorrect". Results feed back into review: missed
  items return in spaced practice.

## 6. User interface and visual design

Does it look and feel like a finished product?

- **1:** Default browser styles, inconsistent layouts, or anything broken visually.
- **3:** Consistent and clean, but generic. Some pages are cramped or awkward on a phone.
- **5:** A documented design system (colors, type scale, spacing, components in
  `DESIGN.md`) used on every page without exceptions. Chinese text is set in a proper CJK
  font at a readable size, pinyin sits cleanly above or beside characters (ruby) without
  collisions, and tone colors (if used) are consistent everywhere. Clear visual hierarchy,
  and it looks intentional on both phone and desktop. Illustrations share one style, have
  no AI artifacts (wrong hands, garbled or fake Chinese text, odd objects), and support
  the meaning instead of decorating. Nothing overflows, overlaps or shifts at 390 px or
  1440 px.
- **Gate:** any visual bug at either size, or any illustration containing wrong or fake
  Chinese characters → max 3.

## 7. Navigation, progress and learner experience

Can a learner find their way, pick up where they left off, and want to continue?

- **1:** Unclear where to start or where you are, progress is lost, dead ends.
- **3:** A course map and per-lesson navigation, and progress is saved in the browser.
- **5:** A first-time learner knows within 10 seconds where to start. You always know
  where you are (level, unit, lesson, step) and what's next. Progress is saved, and
  "continue where I left off" works. Progress can be exported and imported. Pinyin and
  English display can be toggled where the design allows it, and the choice is
  remembered. The tone is encouraging without being childish. Every lesson takes an
  honest amount of time, shown up front.
- **Gate:** any dead end, or any page with no way back to the course map → max 3.

## 8. Audio

Is every spoken line clear, consistent and from the right speaker?

- **1:** Missing audio, robotic voices, or the wrong accent for the variety.
- **3:** All dialogues voiced, but with uneven volume, occasional wrong tones or readings,
  or inconsistent speed.
- **5:** Every dialogue, example sentence, word and listening task is voiced with an
  approved voice from a consistent cast. Voices sound like native Mainland Putonghua
  speakers, with no foreign accent. Tones and readings are correct, including
  polyphonic characters (了、得、还、行、长、觉 …), neutral tones and sandhi, checked by
  an automatic transcript check on every clip and a tone check on single words. No voice
  drift (a pitch check passes on every file), and loudness is normalized (about −16 LUFS,
  peaks below −1 dBTP). A slower playback option is available at levels 1–2.
- **Gate:** any line using a voice that wasn't chosen through the audition process → max
  3. The process: at least 3 candidates per character, each judged against the
  character's description for accent, sex and age, and the choice and reasons recorded in
  `VOICES.md` along with the candidate files. Austin may override a choice later.
  Placeholder audio is allowed while building but caps this criterion.

## 9. Accessibility

Can everyone use it?

- **1:** Fails basic contrast or keyboard use, and audio has no text.
- **3:** Contrast is fine and transcripts exist, but keyboard or screen-reader use breaks
  in places.
- **5:** Meets WCAG 2.2 AA: text contrast of at least 4.5:1, every control reachable and
  usable by keyboard with a visible focus, correct `lang="zh-Hans"`, `lang="zh-Latn-pinyin"`
  (or an equivalent documented choice) and `lang="en"` on text, ruby markup that screen
  readers handle sensibly, alt text on meaningful images, a transcript for every audio, no
  information conveyed by color alone (tone colors always come with tone marks or
  numbers), and respect for `prefers-reduced-motion`. An automated accessibility check
  (axe-core or similar) reports zero serious or critical issues.
- **Gate:** any serious or critical automated finding → max 3.

## 10. Technical quality

Does it work every time?

- **1:** Console errors, broken links or missing files.
- **3:** Works in Chrome. Occasional slow loads or warnings.
- **5:** Zero console errors and zero broken links or missing assets across the whole
  site, checked by an automated crawl. Works in Chrome, Firefox and Safari/WebKit (for
  example with Playwright). Pages load fast: under 2 s on a throttled connection, with
  images, audio and CJK fonts compressed or subset. The site works offline after the first
  visit wherever that's practical. Speech-recognition and handwriting features degrade
  gracefully where they're not supported. Building it is one documented command.
- **Gate:** any console error or broken link → max 2.

## 11. Cultural content and representation

Does it teach the Chinese-speaking world, not just the language?

- **1:** No cultural content, or stereotypes.
- **3:** Cultural notes in some units, mostly about one city, a bit superficial.
- **5:** Every unit has accurate, specific cultural content tied to its theme (customs,
  everyday life, history, regional variety across China and the wider Chinese-speaking
  world, with the course's home city as base). The characters are varied in age,
  background and region, and are not stereotypes. Facts are correct, and politically
  sensitive topics are handled neutrally or left out.

---

## Passing

The course **passes** when all of the following are true:

1. Every unit in SYLLABUS.md is built (criterion 1 measures this).
2. Two consecutive audits, with at least one build cycle between them, score **every
   criterion 5**. A **4** is accepted only if the reviewer explains why a 5 isn't
   achievable with the tools on this machine, and that same explanation appears in both
   audits.
3. Neither audit finds any Chinese error (criterion 3), console error or broken link
   (criterion 10).
4. Nothing is waiting on Austin. Things he might want to check later (voice choices,
   judgment calls) are listed under "For Austin to review" in PROGRESS.md, but they
   never block passing.

## Audit file format

Save each audit as `audits/NN.md`, containing:

- the date and the commit that was audited
- a table: criterion | score | gate triggered? | evidence summary
- for each criterion below 5: the specific problems, each with a file path or screenshot
  and a suggested fix
- a full list of the Chinese errors found, quoting each one (characters and pinyin) and its
  correction
- what changed since the previous audit: scores up or down, and why
