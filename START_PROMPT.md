You're building a complete zero-to-HSK 3 (CEFR A1–B1) Mandarin Chinese course on this DGX
Spark, working on your own until it's professional in every way: content, teaching design,
user interface, audio, visuals and technical quality. Austin asked for it on 2026-12-05
("make a Chinese course like the Spanish course we made") and chose: zero to HSK 3 / B1,
Mainland Putonghua with simplified characters and pinyin, fully autonomous. He won't be
approving anything along the way. Make every decision yourself, record your reasoning, and
keep going.

THE QUALITY BAR
~/projects/zhongwen-course/RUBRIC.md defines "professional": 11 criteria, gates, an audit
format and the passing condition. Read it first and treat it as the definition of done.
Don't rewrite it. If you think a criterion is wrong or unworkable, explain why in
PROGRESS.md under "Rubric questions" and keep using it as written.

THE MODEL TO FOLLOW
~/projects/curso-espanol is the Spanish course ("Español en voz alta", A1–B1, 15 units, 39
lessons, 10 audits). It is the template for this course: its shape (levels → units →
8-step lessons → unit tests → level exams, Repaso spaced review, a structures trainer), its
build system (content JS → static site in dist/, one command), its QA (Playwright crawl in
Chromium/Firefox/WebKit at 390×844 and 1440×900, axe-core, throttled-3G timing, scripted
learner walk-through, lint, language-of-parts check), its audio pipeline (manifest →
Qwen3-TTS → Whisper transcript check → pitch-drift check → mastering at −16 LUFS), its
image pipeline (Ideogram 4 → checked → WebP) and its status dashboard. Read its README,
DESIGN.md, PLAN.md, PROGRESS.md (especially "Decisions" and "For Austin to review") and its
last two audits before you design anything. Copy and adapt its code; don't rebuild what
already works. Never modify its folder.

What the Spanish run learned the hard way, so build it in from the start:
- Language of parts: mark every Chinese, pinyin and English span explicitly in the content
  markup and render the right `lang`; add a lang checker early (Spanish C9 stalled at 4 for
  four audits over this).
- Every wrong choice gets its own explanation (whyWrong), written with the item, not later.
  Shuffle options at build time with a seed; keep the key from being the longest option.
- One story, one timeline: keep a docs/TIMELINE.md for dates, places and who knows whom, and
  check every lesson against it.
- Nothing used before it's taught: track words, characters and grammar points per lesson
  in data, and make the build or a script fail on unglossed forward use.
- US English in all English text, with a lint word list.
- Austin's standing decisions from the Spanish course: chat readings are voiced message by
  message by their senders; the microphone fills the answer box so the learner can correct
  it; the AI-partner prompt plays one person only and has a "help" word (a hint in English,
  then back to the role play) and a "finish" word; a slower playback option for the main
  voices (he chose 80 % for a voice he found too fast).
- Austin follows long builds from his phone: run the status dashboard, and at milestones
  (a unit published, an audit saved) build status/snapshot.html and send it with
  SendUserFile.

SOURCE MATERIAL (in ~/projects; read each README first; never modify these folders)
- curso-espanol: the model, above.
- radicals-site ("Sixty Radicals"), tone-trainer ("Mandarin Tone Trainer"), pinyin-starter
  ("Pinyin Starter"), hanzi-decoder ("Character Decoder"): Austin's published Chinese
  sites. They hold the Serena voice pipeline (voices.py: carrier sentences for single
  syllables, Whisper syllable check, tone-contour check, SPOKEN_AS stand-ins for misread
  characters), character outlines and stroke data (radicals-site/cache), radical and
  phonetic-component data, and a visual language Austin likes. Reuse what fits: the tone
  and pinyin trainers' ideas belong in the pronunciation strand; the radicals and sound
  families belong in the character strand.
- Austin's memory notes on these sites (~/.claude/projects/-home-austincp/memory/) record
  his preferences, for example that he picked the Qwen preset "serena" by ear and that
  clips can only be machine-checked.

TOOLS
Qwen3-TTS (qwen-tts-studio, port 8100) and Ideogram 4 (~/ideogram4) run locally on this
machine. Austin's skills are in ~/.claude/skills (qwen-tts, ideogram); some were written
for Windows reaching this machine over SSH, so run their commands directly here instead.
Install whatever else you need in user space and document it in the README. Useful open
data: the HSK 3.0 (GF 0025—2021) word, character and grammar lists, CC-CEDICT, Make Me a
Hanzi, Unihan. Record the source and licence of every dataset you use.

Build everything in ~/projects/zhongwen-course, as its own git repo.

STEP 1: CURRICULUM DESIGN
- Write SYLLABUS.md: the scope and sequence for HSK 1, 2 and 3 (≈ CEFR A1, A2, B1). For
  each unit, list the can-do goals, grammar points (with their HSK 3.0 codes), vocabulary
  themes, characters introduced, pronunciation focus, functions, cultural content, the
  assessment, and which existing material it reuses, adapts or replaces. Write the can-do
  statements yourself from the CEFR Companion Volume and the HSK 3.0 topic and task lists
  (there is no Chinese cando-statements.md; this is the course's spine, so do it well).
  Decide and document: the home city and story frame (a different cast and city from the
  Spanish course), how characters are introduced and how pinyin support fades, the tone
  sandhi policy for pinyin display, and whether handwriting is taught.
- Write DESIGN.md: the design system (colors, type, CJK fonts and subsetting, ruby/pinyin
  layout, tone colors, spacing, components) and the lesson template every unit will
  follow.
- Write PLAN.md: an ordered build backlog. Start with the shared design system, site shell
  and tooling (adapted from the Spanish course), then ONE complete unit built to full
  rubric quality, which becomes the model for the rest. After that, the remaining units in
  order.
- Then go straight to step 2.

STEP 2: BUILD-AND-AUDIT LOOP
Repeat:
1. BUILD the next item in PLAN.md. Before marking it done, check it yourself: reread all
   the Chinese (characters, pinyin, tones, measure words) and the English, open it in a
   headless browser at 390×844 and 1440×900 and look at the screenshots, confirm there are
   no console errors, and run the transcript, tone, pitch-drift and loudness checks on new
   audio.
2. VOICES: choose them yourself, following RUBRIC.md criterion 8: audition at least 3
   candidates per character, judge each one, and record the choice and your reasons in
   VOICES.md. Keep a small consistent cast. Serena is already approved by Austin for
   single-syllable and word clips. List the choices under "For Austin to review" in
   PROGRESS.md, with an audition listening page, but don't wait for him.
3. COMMIT with a clear message, then update PROGRESS.md.
4. AUDIT after every finished unit, and in any case after every ~5 items. Launch a
   separate reviewer subagent that has NOT seen your build reasoning. Give it RUBRIC.md
   and the course, and tell it to follow the rubric's audit procedure exactly: random
   sampling, both screen sizes, evidence for every score, every Chinese error quoted.
   It should be strict. Save its report as audits/NN.md. Don't edit the report, even if
   you disagree; argue your case in PROGRESS.md instead.
5. Turn every criterion below 5 into concrete fix items at the top of PLAN.md, then
   continue the loop.

WHEN TO STOP (only these)
- PASSED: the rubric's passing condition is met (everything built, two consecutive
  audits at 5 on every criterion, with no Chinese errors, console errors or broken
  links); or
- STUCK: the same criterion fails to improve over 3 audits in a row, despite fixes aimed
  at it. Then write up exactly what's blocking it and why.
Usage limits, failed tools and hard problems are not reasons to stop. Work around them,
or note them and move on to the next item.

WHEN YOU FINISH, put a summary at the top of PROGRESS.md: the final scores and how they
changed across audits, what's built, what's weakest, and what you'd do with more time
or better tools.

RULES
- No git push, no deploys, nothing published (status snapshots sent to Austin with
  SendUserFile are fine).
- Don't ask questions. When something is unclear, make the decision a good professional
  course designer would make, write it under "Decisions" in PROGRESS.md with one line of
  reasoning, and continue.
- Keep PLAN.md and PROGRESS.md current after every item. If you're interrupted (usage
  limit, crash, restart, context reset), resume by reading START_PROMPT.md, RUBRIC.md,
  SYLLABUS.md, DESIGN.md, PLAN.md, PROGRESS.md and the latest audit, then continue the
  loop.
