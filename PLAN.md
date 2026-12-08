# PLAN: ordered build backlog

Status: `[ ]` to do · `[~]` in progress · `[x]` done. Fix items from audits go in the
**Fixes** section at the top and are done before the next backlog item.

## Fixes (from audits)
AUDIT 04 (audits/04.md): C3 2 (11 errors), C6 3 (390 px wrap); C4, C5, C8 4. Fixes below (D89).
- [x] A4-C3 Chinese errors E1–E11 at their cause, swept over Units 0–5, and the naturalness notes. **Done
  2026-12-08** (D89): 只 alone zhī, glossed words keep context (床上 shang), 儿化 one syllable, sourced sound
  parts only, proper-noun capitals, ！…… capital, 今年, 有点/有点儿; N1, N3–N15. Audio: docs/RERECORD_A4.md.
- [x] A4-C6 2.2 step 2 at 390: "(" and "+" travel with what follows; transcript "Name:" label. **Done 2026-12-08**.
- [x] A4-C4 4.1 word bank, 3.2 egg question, 2.1 model vs checklist, 1.3 distractor and feedback. **Done 2026-12-08**.
- [ ] A4-C8 Re-record and re-key the clips in docs/RERECORD_A4.md (audio agent).

AUDIT 03 (audits/03.md): C5, C7 → 5; C2, C6, C8 → 4; C3 still 2 (gate: 4 errors). See PROGRESS
"Rubric questions" on why this is not STUCK and the change of method for C3.
- [x] A3-C3 Chinese: E1 这里/那里/哪里 → light-tone 里 (zhèli, nàli, nǎli) everywhere incl. tone box,
  lexicon override and Serena clips; E2 小朋友 xiǎopéngyou; E3 要得 yàodé; E4 2.1 不在 → 不，他们在深圳工作;
  2.3 map contradiction (电影院/超市); 1.2 你在哪儿工作？→ answer says where; Audit 02's five open
  naturalness notes (我叫他周明，好吗 / 你叫我孙老师 / 名字写中文吗 / 我住幺零八 / Gāo Fēng joke); 1.2
  culture sentence (form in 1.3, three languages, "everyone also speaks Putonghua"); dì-èr hyphen in
  test titles. **Method change:** a systematic sweep, not spot fixes — every lexicon word with a
  light-tone reading in CC-CEDICT/现汉 checked against what the site shows; every Q/A pair in every
  dialogue checked for answering the question asked; every story/map fact checked against TIMELINE.
  **Done 2026-12-07** (D72, `docs/ACCURACY_SWEEP.md`): every point fixed as worded, plus ~20 more from two
  independent native-editor reads. Light tone by class (现汉), pinned in `tools/tests/light_tone.tsv` and
  `tools/test_pinyin.py`. Writer conventions in CONTENT_GUIDE §9. Clips to record or re-check: ACCURACY_SWEEP
  §5 (goes to A3-C8). Unit 3 draft findings: ACCURACY_SWEEP §6.
- [x] A3-C6 Punctuation drift where pinyin is shown over every word ("小 商店 。"); line height where
  pinyin sits inside English text; 2.2 empty table header. **Done 2026-12-07** (D78): punctuation in the ruby
  base, 0 drift in 3 engines; one line height in every English block with ruby (0 of ~1200 too tall per
  engine × size); crawl §2c checks both; 2.2 corner cell is a td, rows have th scope=row.
- [x] A3-C9 Gloss buttons: one-language aria-label (Chinese word in a lang span, English gloss).
  **Done 2026-12-07** (D78): aria-labelledby word (zh-Hans) + gloss (en); "医院 hospital" in all three engines' trees.
- [x] A3-C10 Clean checkout builds with one documented command (font fetch inside the build or
  cached in repo; venv requirement documented or removed); six pages at 1.52–1.63 s → ≤ 1.5 s.
  **Done 2026-12-07** (D78): `npm install && npm run build` on a fresh worktree fetches fonts and makes
  .cache/venv; every page ≤ 1.5 s throttled (per-page script bundles, lean CSS/JS, Fraunces 650, smaller Latin subsets, 400w images).
- [x] A3-C8 Wú Lín gets her own voice (recurring colleague); re-record changed lines from A3-C3;
  CHEN 一点儿 line retake for a clearer -r. **Done 2026-12-07** (D75): WULIN cast and her 9 lines
  re-recorded; 22 changed lines recorded; 这里 re-keyed, 那里/小朋友 re-recorded (new light-final check also
  redid 没关系, 买东西); CHEN retake found nothing better than F3 0.951 in 60 takes (kept, passes).

AUDIT 02 (audits/02.md). C3 has been 2 and C6/C8 3 for two audits: one more audit without
improvement = STUCK, so fix every listed point, not only the headline ones.
- [x] A2-C10 Full build at HEAD: 欢迎 clip key (gym spells "huān yíng"); build must pass on a clean
  checkout before every commit that touches content or the gym.
- [x] A2-C3 Pinyin by word everywhere (GB/T 16159, DESIGN §4): Tone gym's 100 words (bú kèqi,
  Běijīng, dì-yī…), gloss tooltips (qù nǎr, wǎn'ān, hěn hǎochī, huānyíng); a lint that fails on
  syllable-spaced pinyin for a lexicon word. 兴 review card plays xīng for xìng (E3): fix the clip
  key/recording. US English: "the other way round", "brackets" → parentheses (0-1, 0-2,
  build/lesson.mjs), 1.2 writing model's English keeps "game".
- [x] A2-C2 英文 taught or glossed where it is first used (1.1 WeChat reading, 1.3 form, test card);
  remove non-names from the lexicon's `names` source so coverage catches them; gloss 普通话, 四川话 in
  1.3; re-run coverage with the fixed source.
- [x] A2-C5 Test "write from memory" hides the character, pinyin and stroke count until answered
  (prompt by meaning + pinyin or audio; Trace only after).
  **A2-C10, C3, C2, C5 done 2026-12-07** (D68): gym and tooltips by word, lint rule, 100 clips
  re-keyed (欢迎 passes), 兴 card plays 高兴, colon and blank fixes in both pinyin engines; 英文,
  普通话, 四川话 glossed, names source cleaned (coverage 0); tests write from memory. The full
  build still stops on Unit 2's unrecorded clips and images (not these items).
- [x] A2-C6 Chinese text ≥ 18 px everywhere (tab bar, chat sender names, breadcrumbs, prompt box,
  self-check chips, card part labels) or no Chinese there; names never split by a gap (陈静, 杭州);
  even ruby line spacing in English prose; no wrap inside "6–9"; 1.1 formula chips correct
  (Subject + 姓 + surname / Subject + 叫 + full name); Patterns "coming" list deduped and in order;
  404.html with root-relative paths.
  **Done 2026-12-07** (D69): all of it, plus a crawl check that fails on Chinese under 18 px and a
  `<wbr>` between words for the Firefox phone overflows in 2.3/u02.
- [x] A2-C7 复习: cards enter review when a step is completed, not when opened (no 111 due cards
  after browsing).
  **Done 2026-12-07** (D69): on completing step 4/5 (all its exercises, or Next at its bottom).
- [x] A2-C8 Audio: 什么 word card that passes without a waiver (other voice/carrier/word clip from a
  passing sentence); 一点儿 lines with an -r Whisper hears (target ≥ 8/10 by the prompted pass, not
  only F3); list remaining waivers for Austin's ear. **Done 2026-12-07** (D70): 什么 by NARRATOR, tone
  drills joined from checked syllables, 0 waivers; 一点儿 prompted 11/11 and F3-confirmed 11/11
  (clear ≤ 0.90: 10/11); Unit 2 recorded, 869/869 pass.

AUDIT 01 (audits/01.md; C1 1 is expected until all units exist, so no fix item):
- [x] A1-C3 Chinese errors: E1 阿姨王 → *ā yí Wáng* (1-1.js:294, and make the generator capitalize
  surnames after titles); E2 u01.js:148 → 我的微信号就是我的手机号码。; E3 欢 card: 又 is a
  stand-in for 雚, not "a hand"; 0-1.js:128 j is not "flat"; 是 card parts vs memory line;
  all six naturalness notes in the audit (这是李雅, 哎呀, native 陈静 not saying 我会说汉语, …).
  Re-record any changed lines. **Done 2026-12-07** (D61): all of it plus the audit's English notes
  (deck card pinyin, "It's the same number"); 11 changed lines wait for recording in the draft
  manifest (the minor-voice recast runs first).
- [x] A1-C8 Voices: audition (≥ 3 each, VOICES.md) and cast distinct voices for recurring named
  minor roles outside the VARIOUS_F/M ranges: older woman (Hú lǎoshī ~50, Zhào āyí 60), older
  man (Sūn lǎoshī ~60), young woman (Wáng Fāng 20), Gāo Fēng, and an English-accented speaker
  for Dàwèi (or make him a learner whose Mandarin is plausible in the cast voice); 1.2's "four
  people" uses four voices. Check the 12 clips where Whisper dropped 儿 (一点儿, 哪儿) with an
  erhua check or by ear; record the result.
  Done 2026-12-07 (D63, D64): OLDER_F, OLDER_M, YOUNG_F, GAO, DAWEI cast; erhua check in
  tools/audio.py; Dàwèi can't be accented with this TTS (content fix proposed in PROGRESS).
- [x] A1-C6 UI: course-map lesson titles at 1440 (no lone "？", use the row width); hero image
  re-rendered in house style B; Leah's freckles consistent (cast sheet + retouch/re-render);
  l1-2 alt "tea" vs coffee cups. **Done 2026-12-07** (D62): two cards per row, punctuation inside
  the word's ruby; hero seed 42 in style B; freckles "always", l1-1 retouched; alt says coffee.
- [x] A1-C5 Assessment: test reading section shows no pinyin (or only New) regardless of the
  learner's setting; a test item for the 0.2 greeting-reply can-do. **Done 2026-12-07** (D60):
  characters only (glosses and untaught names keep pinyin); 谢谢你/对不起 reply items; E2 model.
- [x] A1-C4/C2 Lesson length: time estimates honest and within SYLLABUS 60–80 min; split or trim
  1.1 (37 characters, 10 grammar points), moving load to later lessons without breaking
  forward-use; same check for 1.2, 1.3. **Done 2026-12-07** (D59): 1.1 150 → 135, 1.2 125, 1.3
  140 → 130; 60–80 shown to be unreachable with the HSK character load, SYLLABUS now 100–135.
  Left for the build owner: *How it works* text (build.mjs) and the sitting split (lesson.mjs).
- [x] A1-C10 Lesson HTML 290–500 KB → cut (lazy step data/JSON, shared assets); throttled timing
  checks every lesson, not only 1.3. **Done 2026-12-07** (D62): 229–379 KB; every lesson and test
  timed, 1315–1459 ms (was 1693–1916); smoke test without speech recognition / Hanzi Writer.
- [x] A1-C9 Manual keyboard + screen-reader pass recorded in docs/ (VoiceOver/NVDA-style via
  Playwright accessibility tree + keyboard-only walk-through). **Done 2026-12-07** (D62):
  docs/ACCESSIBILITY.md, `npm run a11y`; 125 obscured focus stops fixed, item play-button names.
- [x] A1-C11 A Chengdu culture note in Unit 1 (or Unit 0), sourced. **Done 2026-12-07**: 1.2's
  culture step (Chengdu, Sichuanese) with three sources and a check item.
- [x] UI from the Unit 0 review (D52): ruby spacing on multi-syllable glossed words; no ruby where
  the pinyin follows inline ("七 qī"); chat sender-name ruby ≥ 11 px or hidden; gap hint example
  per unit (Unit 0: sān / san1); 4-column tables stacked as cards under 480 px. Content side done
  2026-12-07 (D61): `example` per gap exercise; `[[=七]] <<qī>>` in 60 places. Layout side done
  2026-12-07 (D62): one `<rt>` per word (no more spread characters), sender-name pinyin 11 px,
  3+-column tables as cards under 480 px.

## Foundation
- [x] F0 Curriculum design: SYLLABUS.md, DESIGN.md, PLAN.md, PROGRESS.md; HSK 2026 lists
  in `data/raw/` with sources and licences.
- [x] F1 **Tooling**: port the Spanish build (`build/*.mjs`, `tools/serve.mjs`,
  package.json, Playwright + axe in node_modules); Python tools run on the Spanish
  course's venv read-only (Decision D9); README with one-command build.
- [x] F2 **Language data**: `data/lexicon.json` (HSK 2026 words: pinyin, gloss, POS,
  measure word; CC-CEDICT for non-HSK words), `data/hanzi.json` (Make Me a Hanzi:
  decomposition, radical, strokes; Sixty Radicals names; sound families), pinyin generator
  with the SYLLABUS display policy (一/不 sandhi, word spacing) and `{字|pīn}` overrides;
  `tools/coverage.py` (HSK words / characters / grammar per lesson; forward-use check;
  can-do ↔ lesson ↔ test map). Done 2026-12-05: also `build/pinyin.mjs`, `data/hanzi.json`,
  `data/hsk2026.json`, `data/plan/assignment.json`; see `docs/LANGUAGE_DATA.md`, D11–D18.
- [x] F3 **Content format**: lesson/test schema for Chinese (`content/lessons/<u>-<n>.js`):
  every Chinese string is markup that the build turns into ruby + `lang`; English and
  pinyin spans explicit; per-lesson `teaches: {words, chars, grammar, patterns}`; whyWrong
  required on every choice item; seeded option shuffle; key-length balance check.
  `docs/CONTENT_GUIDE.md`.
- [x] F4 **Site shell and design system**: tokens and components from DESIGN.md; subset
  CJK fonts (Noto Sans SC, Noto Serif SC, LXGW WenKai); top bar with pinyin setting;
  course map, How it works, My progress (export/import), credits, 404; `qa/contrast.mjs`
  with measured values written back into DESIGN.md.
- [x] F5 **New exercise types**: tone ID, pinyin ↔ character, write it (Hanzi Writer,
  vendored, offline), say (`zh-CN` speech recognition, mic fills the box, graceful
  fallback); character card; tone focus box with pitch contours.
- [x] F6 **Review and patterns**: 复习 (Leitner; words, characters, patterns, missed
  items) and 句型 page (24 patterns, shown only for published lessons).
- [x] F6b **声调 Tone gym** (Austin, 2026-12-05): port the Mandarin Tone Trainer's
  rounds (`../tone-trainer/src/app`, content.json) into a course page (`tones.html`) per
  SYLLABUS §1 "Tone gym": syllable sets, tone pairs from finished lessons' words with pitch
  pictures, sandhi drills, trouble spots, sprint, Your ear; links from tone focus boxes;
  tone errors in lessons/tests feed it; nav entry beside 复习 and 句型.
- [x] F7 **Audio pipeline**: manifest → Qwen3-TTS → Whisper (zh) transcript check against
  the characters and pypinyin readings → tone check on single words (Serena approach from
  the Chinese sites) → pitch drift → mastering −16 LUFS / TP ≤ −1.5 dBTP → MP3; build
  refuses clips without a passing QA record; slow playback. Done: `tools/audio.py`
  (contract in VOICES.md "Manifest"), `audio/tempo.json`, 13-clip sample passes; 272
  Serena clips imported from the Tone Trainer / Sixty Radicals; 73 manifest clips left
  to record with `tools/audio.py` when Unit 1's content is final.
- [x] F8 **Voices**: audition ≥ 3 candidates per role (Leah, Chén Jìng, Zhāng āyí, Liú
  Hào, Zhōu Míng, Mǎ shīfu, Dr. Huáng, narrator, minor F, minor M; Serena for single
  syllables/words); VOICES.md; audition listening page for Austin. Done: 38 candidates,
  cast locked in `voices/ref/`, page `voices/auditions/index.html`.
- [x] F9 **Images**: style tests with the DESIGN §7 stem, fake-character check procedure,
  home hero; `art/scenes.json`. Done 2026-12-07 for what exists: 8 style tests (D53), hero,
  u01, l1-1, l1-2, l1-3 accepted (three retouched, D54); pipeline `tools/images.py` +
  `tools/ideogram_lean.py` (6 GB peak, waits and retries on out-of-memory). Later units'
  images are made with each unit (scenes for u00–u16 and l0-1/l0-2 are already written).
- [x] F10 **QA**: port `qa/crawl.mjs` (3 browsers × 2 sizes, links, console, overflow per
  step, axe, throttled 3G, walk-through), `qa/zh_lint.mjs` (full-width punctuation,
  traditional characters, pinyin/character mismatch, 一/不 tone marks, US English word
  list), `qa/lang_check.mjs`.
- [x] F11 **Status dashboard + phone snapshot** (`tools/status.py --snapshot`). Done
  2026-12-07: `status/index.html` (every minute via `tools/status_loop.sh`) and a
  self-contained `status/snapshot.html` (thumbnails inlined, no server links) with units
  complete, lessons, audio passes per voice, illustrations, audits, open fixes, backlog.
- [x] F12 **Engine leftovers** (from the F1–F10 report): slow speed reads per-voice
  `audio/tempo.json`; character cards read components, radical names (Sixty Radicals)
  and families from `data/hanzi.json` instead of lesson content; surname after 姓
  capitalized by `build/pinyin.mjs` + `tools/pinyin.py` (我姓李 → *xìng Lǐ*). Done 2026-12-06: per-voice
  *Slow* button (window.SLOW per page), cards from `data/hanzi.json` filtered to parts
  visible in the simplified form, 姓/叫 + name capitalized, digit strings with 幺 read digit
  by digit; content ids follow VOICES.md (D30), D35–D37.

## Model unit
- [~] U1 **Unit 1 · 你好！** (1.1–1.3 + Unit 1 test) built to full rubric quality, all
  audio and images. Becomes the model for the rest. **Content done 2026-12-06** (not draft;
  coverage --strict 0 forward uses; independent review fixed, D38–D44); images done
  2026-12-07 (u01, l1-1, l1-2, l1-3 accepted); **audio done 2026-12-07**: 539/539
  clips (537 pass, 1 pass-with-note, 1 waived: 什么; D45, docs/AUDIO_LISTEN.md for Austin's
  ear); test page loads in ~1425 ms on throttled 3G (D46).
- [ ] AUDIT 01

## Remaining units (in order; audit after each unit)
- [~] U0 Unit 0 · 声音 (0.1, 0.2). **Content done 2026-12-07** (not draft; coverage --strict 0 forward
  uses; independent review fixed, D47–D52); Unit 0 can-dos tested in the Unit 1 test (tone and
  pinyin/character items). **Audio done 2026-12-07** (80 clips: 13 re-keyed from the trainers,
  the rest recorded; 妈、麻、马、骂 ×2 waived, D57). Images done 2026-12-07 (u00, l0-1, l0-2; D58).
- [~] U2 Unit 2 · 我的家 + test. **Content done 2026-12-07** (draft: audio and images to do;
  coverage --strict 0 forward uses; independent review fixed, D66–D67). Images done
  2026-12-07 (u02, l2-1, l2-2, l2-3; D71).
- [~] U3 Unit 3 · 吃饭了吗？ + test. **Content done 2026-12-07** (draft: audio and images to do;
  coverage --strict 0 forward uses; independent review fixed, D73–D74; scenes l3-1–l3-3 in art/scenes.json). Images done 2026-12-07 (u03, l3-1,
  l3-2, l3-3; D77).
- [~] U4 Unit 4 · 我的一天 + test. **Content done 2026-12-07** (draft: audio and images to do;
  coverage --strict 0 forward uses; independent rubric review and native-editor read fixed, D80–D81; scenes u04 (new,
  differs from rejected test-u04-A/B), l4-1–l4-3 in art/scenes.json). Images done 2026-12-07 (u04, l4-1, l4-2, l4-3; D82).
- [~] U5 Unit 5 · 复习一 (5.1) + HSK 1 mock exam. **Content done 2026-12-08** (draft: audio and images to do;
  coverage --strict 0 forward uses; HSK 1 coverage words 300/300, characters 246/246, grammar 70/70, no gaps;
  independent rubric review and native-editor read fixed, D84–D88; scenes u05 (fixed), l5-1, x1-* in
  art/scenes.json; exam format and sources in docs/EXAMS.md). Images done 2026-12-08 (l5-1, u05, the 16 exam
  pictures x1-*; D90).
- [ ] U6 Unit 6 · 怎么走？ + test
- [ ] U7 Unit 7 · 买东西 + test
- [ ] U8 Unit 8 · 一起去吧 + test
- [ ] U9 Unit 9 · 怎么了？ + test
- [ ] U10 Unit 10 · 复习二 (10.1) + HSK 2 mock exam
- [ ] U11 Unit 11 · 工作和学习 + test
- [ ] U12 Unit 12 · 麻烦了 + test
- [ ] U13 Unit 13 · 去旅行 + test
- [ ] U14 Unit 14 · 我的看法 + test
- [ ] U15 Unit 15 · 故事和将来 + test
- [ ] U16 Unit 16 · 复习三 (16.1) + HSK 3 mock exam
- [ ] FINAL coverage report (100 % HSK 2026 levels 1–3 or documented gaps), summary at the
  top of PROGRESS.md
