# SYLLABUS: 开口说 Kāikǒu shuō · Chinese out loud, zero to HSK 3

Scope and sequence for a self-study course that takes an English-speaking adult from zero
to HSK level 3 (≈ CEFR B1 functions) in Mainland Putonghua, written in simplified
characters with pinyin. It follows the shape of the Spanish course (`../curso-espanol`):
levels → units → lessons with a fixed step template → unit tests → level exams, with
spaced review (复习 Fùxí) and a sentence-pattern trainer (句型 Jùxíng) across the whole
course.

**References**
- Council of Europe (2020), *CEFR Companion Volume* (CV). Scale names below are the CV's own.
- Center for Language Education and Cooperation (2025), *新版HSK考试大纲* (the revised HSK
  exam syllabus, in force from 2026), levels 1–3: **words** (300 / +204 / +507 = 1,011),
  **characters** (the lists as published hold 655), **handwriting characters** (250 across levels 1–3) and **grammar points** (70 / 78 / 96). Grammar points are cited as
  **G1-01 … G3-96**, numbered in the syllabus's own order (`data/raw/krmanik/grammar2025-*.json`).
- Ministry of Education (2021), *国际中文教育中文水平等级标准* (GF 0025—2021, "HSK 3.0"):
  its level 1–3 lists (2,245 words) are larger than the 2026 exam lists. The course targets
  the 2026 exam lists and reports coverage against both (Decision D1 in PROGRESS.md).

## 1. Course shape

| Level | Units | Lessons | Can-dos | Exit |
|---|---|---|---|---|
| 1 *第一步 First steps* (HSK 1 · A1) | **0** (sounds) + 1–4 + **复习一** (5) | 2 + 12 + 1 review | P1–P2, L1-01 … L1-12 | Unit tests 1–4, **HSK 1 mock exam** |
| 2 *在城市里 In the city* (HSK 2 · A2) | 6–9 + **复习二** (10) | 12 + 1 review | L2-01 … L2-12 | Unit tests 6–9, **HSK 2 mock exam** |
| 3 *用自己的话 In my own words* (HSK 3 · B1) | 11–15 + **复习三** (16) | 15 + 1 review | L3-01 … L3-15 | Unit tests 11–15, **HSK 3 mock exam** |

**Total:** 17 units, 44 lessons (41 + 3 review lessons), 13 unit tests, 3 level exams.

**Why level 3 is the biggest.** The 2026 lists add 300, 204 and 507 words at levels 1–3, so
level 3 gets five units, not three. New words per content lesson: about 23 at level 1,
17 at level 2 and 34 at level 3, plus the review lessons. New characters per lesson: about
18, 10 and 19.

**Time.** A content lesson takes about 100–135 minutes (computed from its content and shown
before the learner starts; Decision D59): Unit 0 about 100–110, Unit 1, which carries the most
frequent function words and characters, 125–135, later level 1 and 2 lessons about 105–120.
The 字 Characters step is the longest (about 75 seconds a card and 90 a handwriting
character), so a lesson takes two or three sittings, and the learner can stop at any step.
With tests, that is about 100 guided hours, plus ten minutes of 复习 a day: about eight
months at three hour-long sittings a week. (The first plan said 60–80 minutes a lesson and
60–70 hours; that can't hold with ~18 new characters a lesson, which the HSK lists require,
unless the estimate leaves out the time the characters take.) The *How it works* page says honestly that this is fewer than the
classroom hours usually quoted for HSK 3, and that the course gets the learner to the
level's *functions* and word list; fluency comes from use.

**On HSK 3 and B1.** Mapping HSK levels to the CEFR is disputed. The course aims for B1
*functions* at its exit (narrate, give reasons and opinions, deal with problems) using the
HSK 3 language inventory, and says so on its *How it works* page without claiming a
certified equivalence.

### Every lesson (template; see DESIGN.md §7)
1. **听 Listen**: a voiced dialogue or text, a gist question before and detail questions
   after (input before explanation).
2. **看 Notice**: the grammar or function, explained briefly in English, every example
   taken from the input; a **tone focus** box at levels 1–2 (tone pairs, sandhi, neutral
   tone, question intonation), a **rhythm** box at level 3.
3. **练 Practice**: controlled → freer (choose, type in characters, order tiles, transform,
   listen and choose, tone ID, build your own sentence). Every wrong answer explained.
4. **词 Words**: the lesson's vocabulary, voiced, grouped by theme; enters 复习.
5. **字 Characters**: the lesson's new characters, each with components (radical +
   phonetic, using the Sixty Radicals data), a memory link, stroke-order animation, and a
   *write it* exercise for characters on the handwriting list; a component or sound-family
   spotlight (for example 青 → 请 清 晴 情).
6. **读 Read**: a short authentic-style text (WeChat chat, menu, sign, notice, post,
   article) with questions. Length grows from ~60 characters at level 1 to ~400 at level 3.
7. **文化 Culture**: a specific, fact-checked note tied to the theme.
8. **轮到你 Your turn**: the output task: a role play (record yourself / AI partner
   prompt) and a short piece of writing typed in characters (pinyin accepted in Unit 0–2),
   each with a voiced or written model answer and a checklist.
9. **我会了吗 Can I do it?**: self-check against the can-do; weak items go to 复习.

### Course-wide threads
- **复习 Review** (spaced practice, Leitner boxes 1→5 at 0, 1, 3, 7, 16 days): every word,
  every character (recognition; handwriting ones also *write it*), core phrases, every
  missed test item and the 句型 patterns as they are taught. It covers the whole course.
- **句型 Patterns**: 24 sentence patterns (§5), the Chinese counterpart of the Spanish
  course's Andamio. Each is introduced in one lesson, then drilled in 复习 and on the
  Patterns page (say it in Chinese, typed or spoken; the microphone fills the box).
- **Pronunciation strand**: Unit 0 teaches the sound system (reusing the Pinyin Starter
  and Mandarin Tone Trainer designs); every level 1–2 lesson then has a tone focus; tone
  ID items appear in every unit test.
- **声调 Tone gym** (Austin's request, 2026-12-05: weave the Mandarin Tone Trainer into
  the course): a standing page beside 复习 and 句型, built from the tone trainer's
  features but fed by the course. It's open from Unit 0 on and grows with the learner:
  - *One syllable*: the trainer's 36 syllable sets (妈 麻 马 骂), Pick the tone / Which word?
  - *Tone pairs*: the 20 pairs (1+1 … 4+4, each tone + neutral) using **words from lessons
    the learner has finished**, with the trainer's pitch pictures drawn as the pair is
    said (half third tone before another syllable, 3+3 drawn as 2+3; plain round-ended
    lines);
  - *Sandhi*: 一 and 不 before each tone, 3+3, in course words;
  - *Trouble spots* and a *60-second sprint* from the learner's own errors; *Your ear*
    shows which tone is taken for which;
  - every lesson's tone focus box links to the matching drill ("Practice 3+4 in the tone
    gym"), tone errors in lessons and tests feed the gym's trouble spots, and gym words the
    learner keeps missing go to 复习.
  Serena voices the single syllables and words (the trainer's checked clips are reused
  where they pass this course's QA).
- **Character strand**: every one of the 655 HSK 1–3 characters is taught in the 字 step
  of the lesson where it first appears in a taught word. The 250 handwriting-list
  characters get stroke-order practice; the rest are for recognition and typing.
  Components and sound families come from the Sixty Radicals data.
- **Story frame.** Leah Carter (李雅 Lǐ Yǎ, 27, a UX researcher from Portland, Oregon)
  spends a year in **Chengdu** on a transfer to a game studio's international team. She
  arrives in late August and leaves the next July (Unit 15). The learner meets the same
  people throughout:
  - 陈静 **Chén Jìng** (29, game designer at the studio, from Hangzhou), Leah's colleague
    and language-exchange partner;
  - 张阿姨 **Zhāng āyí** (Zhāng Shūfēn, 67, retired primary-school teacher, born in
    Chengdu), Leah's landlady, who lives across the landing;
  - 刘浩 **Liú Hào** (20, her grandson, computer-science student at Sichuan University;
    his surname is his father's, a culture point in 2.1);
  - 周明 **Zhōu Míng** (45, Leah's manager, from Harbin);
  - 马师傅 **Mǎ shīfu** (Mǎ Wénjūn, 58, Hui, from Lanzhou), who runs the beef-noodle shop
    downstairs;
  - 黄医生 **Dr. Huáng Lì** (52, community-clinic doctor, from Guangzhou, a Cantonese
    speaker);
  - service and minor roles voiced by two "various" voices (one male, one female).
  The learner speaks as themselves; Leah's lines are the model answers. Dates, places and
  who-knows-whom live in `docs/TIMELINE.md`.

### Variety, script, pinyin and register (decisions recorded in PROGRESS.md)
- **Mainland Putonghua** in all dialogues and audio; **simplified characters**; Mainland
  vocabulary (手机, 出租车/打车, 地铁, 微信, 外卖, 快递). Taiwan and Hong Kong usage
  (traditional characters, 計程車, 捷運, Cantonese) appears only in 文化 and 读 steps and
  is labeled. Sichuanese (四川话) appears in culture notes and, at most, one labeled phrase
  per unit from Zhāng āyí; it is never taught for production.
- **Pinyin display policy:** tone marks, words written as units (*Zhōngguó rén* style per
  GB/T 16159), **一 and 不 shown with their spoken tone** (*yí ge, bú shì*), third-tone
  sandhi **not** marked (*nǐ hǎo*), neutral tones unmarked, 儿化 written *-r*. This is the
  convention of most current textbooks; Unit 0 and the tone focus boxes teach the rules.
- **Pinyin fades**: level 1 shows pinyin over all Chinese by default; level 2 shows it over
  words new in the current unit (and glossed words), with tap-to-reveal for the rest;
  level 3 shows it only on glossed words. The learner can switch to *all / new only / off*
  at any time, and the choice is remembered.
- **Writing output** is typed in characters with the learner's own pinyin input method
  (Unit 0 shows how to install one on each platform); in Units 0–2 typed answers may be
  pinyin with tone marks or numbers. Handwriting is taught for the 250 handwriting-list
  characters (trace and write from memory), as the HSK syllabus distinguishes them.
- **Register:** 您 vs 你, titles (阿姨, 师傅, 医生, 老师, 经理), and names (surname first)
  are taught in 1.1; every dialogue states its register.

## 2. Scope and sequence by unit

Format for each unit: lessons with can-do goals (CEFR CV scale) · grammar (G codes) ·
vocabulary themes · characters (counts; exact lists generated in `data/lessons.json`) ·
pronunciation · functions · culture · skills · assessment · reuse.

---

### LEVEL 1 · 第一步 First steps (HSK 1 · A1)

#### Unit 0 · 声音 Sounds (Chengdu airport and the taxi queue)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 0.1 四个声调 The four tones | **P1** I can hear and say the four tones and the neutral tone, and read a syllable written in pinyin. | Phonological control A1; Overall oral comprehension A1 |
| 0.2 拼音和汉字 Pinyin and first characters | **P2** I can read pinyin aloud, say hello, thank you, sorry and goodbye, and recognize the characters of these greetings. | Phonological control A1; Sociolinguistic appropriateness A1 |

- **Grammar:** none formally; greetings as chunks (你好、谢谢、不客气、再见、对不起、没关系).
- **Vocabulary:** numbers 一 to 十 (as tone material) and the tone words 妈妈、马 (0.1); greetings, 中国、中文、中国人、人、大、口 (0.2).
- **Characters:** 31: 一 to 十, 妈, 马 (0.1); the 19 characters of the 0.2 words (你 好 谢 不 客 气 再 见 对 起 没 关 系 中 国 文 人 大 口); how strokes and stroke order work (0.1) and meaning parts (0.2).
- **Pronunciation:** initials and finals (the x/sh/s, q/ch/c, j/zh/z, ü sets), tones,
  tone pairs, third-tone sandhi, 一/不 sandhi, how pinyin spells (yi, wu, yu; ü after j q x).
- **Culture:** what "Mandarin", Putonghua and 汉语/中文 mean; simplified vs traditional; how to
  install a pinyin keyboard.
- **Skills:** L tone and syllable ID; R pinyin; W typing pinyin; S repeat-after-me and record.
- **Assessment:** part of the Unit 1 test (tone ID, pinyin reading).
- **Reuse:** adapts *Pinyin Starter* (initials/finals lessons, sound-alike sets, chart) and
  *Mandarin Tone Trainer* (tone ID, tone pairs) into two guided lessons; their Serena
  clips are reused where they pass this course's QA.

#### Unit 1 · 你好！ Hello! (the studio's first day; the language-exchange café)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 1.1 你叫什么名字？ | **L1-01** I can greet people, give my name and ask theirs, choosing 你 or 您 and the right title. | Sociolinguistic appropriateness A1; Overall spoken interaction A1 |
| 1.2 你是哪国人？ | **L1-02** I can say where I'm from, my nationality and my job, and ask others. | Information exchange A1; Overall spoken interaction A1 |
| 1.3 你的电话号码是多少？ | **L1-03** I can give my age, phone number and WeChat ID, and fill in a simple form. | Notes, messages and forms A1; Information exchange A1 |

- **Grammar:** personal pronouns G1-09; verb-predicate and declarative sentences G1-42, G1-46; 是 G1-52; 吗 questions G1-47; question-word questions G1-48; 不 G1-20; 呢1 G1-26;
  question words 什么、谁、哪、哪儿、几、多少、多大 G1-08; 也 G1-19; 都 G1-16; -们 G1-02;
  numbers to 100 G1-11; 岁 G1-14; noun/number predicates (我二十七岁) G1-36, G1-44; 个 G1-12;
  第 G1-68.
- **Vocabulary:** greetings, names and titles, countries and nationalities, jobs, numbers,
  phone and WeChat.
- **Characters:** 76 (31 + 21 + 24; the exact lists are in `data/plan/assignment.json` and the lessons' `teaches.chars`).
- **Load moved after Audit 01** (D59): 1.1 had 37 characters and 10 grammar codes (150 min). Moved: 同学 (同 学) to 1.2;
  女士 (女 士) to 2.1, with 男/女; 欢迎 (欢 迎) glossed in 1.1 and taught in 2.2; the 也 grammar point
  (G1-19) to 1.2, with 都 (1.1 keeps 也 as a word in 我也很高兴认识你); in 1.3, 二维码 and 扫 (维 扫)
  glossed in the culture note and left to 12.1 (扫, 打扫) as first planned. Now 1.1 = 135, 1.2 = 125,
  1.3 = 130 minutes.
- **Pronunciation:** 是/四/十 contrasts; question intonation with 吗.
- **Functions:** greet, introduce oneself, ask names politely (您贵姓？), ask for and give
  personal information.
- **Culture:** surname first; 贵姓 and titles; Chengdu and its Sichuanese (1.2); adding someone on WeChat by scanning a QR
  code; name-giving for foreigners (how Leah got 李雅).
- **Skills:** L dialogues at the studio and the café; R a WeChat profile, a staff card;
  W a sign-up form + three-sentence self-introduction; S/I role play meeting someone at
  a language exchange.
- **Assessment:** Unit 1 test (listening, tones, reading, language, writing a profile,
  speaking self-introduction with checklist).
- **Reuse:** new.

#### Unit 2 · 我的家 My home (Zhāng āyí's flat in the Yùlín neighborhood)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 2.1 这是我家人 | **L1-04** I can talk about my family and ask about someone else's. | Information exchange A1; Sustained monologue (describing experience) A1 |
| 2.2 我的房间 | **L1-05** I can describe my home and say where things are. | Sustained monologue A1; Information exchange A1 |
| 2.3 附近有什么？ | **L1-06** I can ask and say what there is in a neighborhood and where it is. | Information exchange A1; Understanding conversation A1 |

- **Grammar:** 有/没有 G1-53, G1-20; 的1 G1-24; 口、个 G1-12; A-not-A questions G1-49; 在
  (location) G1-21; location words 上、下、里、外、前、后 G1-03; existence 处所+有/是 G1-54,
  G1-55; 这、那、这儿、那儿、这些 G1-10; location phrases G1-34; serial verbs 去超市买东西,
  坐车去 G1-56, G1-57; 在 + place + verb G1-33, G1-40.
- **Vocabulary:** family, rooms and furniture, places in the neighborhood; 女士 (2.1, from 1.1)
  and 欢迎 (2.2, glossed in 1.1 and 0.2) (D59).
- **Characters:** ~68 (22 + 24 + 22, `data/plan/assignment.json`).
- **Pronunciation:** neutral tone in kin terms (爸爸、妈妈、哥哥); 3+3 sandhi in 有没有、
  可以.
- **Functions:** describe family, describe a place, locate things, ask what there is.
- **Culture:** kinship terms (奶奶 vs 外婆; 阿姨 and 叔叔 for non-relatives); children take
  the father's surname; grandparents raising grandchildren; Chengdu 小区 (gated housing
  estates) and the 小卖部.
- **Skills:** L Zhāng āyí shows Leah the flat; R a rental ad, a family WeChat group; W a
  message describing your home; S/I role play asking about a flat.
- **Assessment:** Unit 2 test.
- **Reuse:** room and furniture vocabulary ideas only (the Spanish 2.2 house tour).

#### Unit 3 · 吃饭了吗？ Have you eaten? (Mǎ shīfu's noodle shop, the wet market)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 3.1 多少钱？ | **L1-07** I can buy food at a market: ask prices, say how much I want, and pay. | Goal-oriented cooperation (obtaining goods) A1; Information exchange A1 |
| 3.2 我要一碗牛肉面 | **L1-08** I can order food and drink and ask for the bill. | Obtaining goods and services A1 |
| 3.3 我喜欢吃辣的 | **L1-09** I can say what I like and don't like, and react to food. | Conversation A1; Sustained monologue A1 |

- **Grammar:** money 块/元/毛 G1-67; measure words 杯 G1-13, 个、块、只 G1-12; number +
  measure phrases G1-32; 想/要 G1-05; 可以 G1-06; double objects (给我一杯水) G1-58;
  imperatives with 请 G1-50; 太…了, 很, 非常, 真, 有点儿 G1-15; adjective predicates
  G1-43; 吧1 G1-26; exclamations G1-51; 也/还 linking G1-60, G1-61.
- **Vocabulary:** food and drink, fruit and vegetables, tastes, money, restaurant words.
  碗 and 斤 (HSK 3 words) are glossed here and taught formally in 13.1.
- **Characters:** ~50.
- **Pronunciation:** 一 sandhi in 一个、一碗、一杯; neutral tone in 东西 / 多少.
- **Functions:** buy and order, ask the price, state preferences, react (好吃！太辣了！).
- **Culture:** "吃了吗？" as a greeting; Lanzhou beef noodles and Hui Muslim cuisine
  (清真); Sichuan flavor words (麻、辣); paying by QR code (微信支付、支付宝); the 斤.
- **Skills:** L a market purchase, an order at the noodle shop; R a menu, a price board;
  W an order message to a friend; S/I role play ordering for two.
- **Assessment:** Unit 3 test.
- **Reuse:** Sixty Radicals FARM & TABLE set (禾 米 皿 …) for the character step.

#### Unit 4 · 我的一天 My day (the studio, the park, Mid-Autumn plans)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 4.1 现在几点？ | **L1-10** I can tell the time and the date and make a time to meet. | Information exchange A1; Goal-oriented cooperation A1 |
| 4.2 我每天七点起床 | **L1-11** I can describe my daily routine and ask about someone else's. | Sustained monologue A1 |
| 4.3 你在做什么？ | **L1-12** I can say what I'm doing now, what I can do, and what happened today, on the phone or in a message. | Overall spoken interaction A1; Notes, messages and forms A1 |

- **Grammar:** dates and days G1-69; clock time G1-70; 点、分、号、年、天 G1-14; time words
  before the verb G1-40; separable verbs 上班、睡觉、上课 G1-07; verb + number of times
  G1-41; 再1 G1-18; progressive 在/正在…(呢) G1-17, G1-64–66; 会/能 G1-04; 了1 completion
  G1-25, G1-62; 了2 change G1-63; 和、对 G1-22, G1-23; 喂 on the phone G1-27.
- **Vocabulary:** times, days, months, routine verbs, weather basics, phone talk.
- **Characters:** ~55.
- **Pronunciation:** 十/四 in times; tone pairs in weekday names.
- **Functions:** tell and ask the time, arrange a meeting, describe routine, answer the
  phone, say what you are doing.
- **Culture:** the lunar and solar calendars; 中秋节 Mid-Autumn (mooncakes, family); the
  996 debate kept neutral and short; square dancing (广场舞) and tea in the park.
- **Skills:** L a phone call, a voice message; R a schedule, a WeChat chat; W a message
  arranging a meeting; S/I role play making plans by phone.
- **Assessment:** Unit 4 test.
- **Reuse:** new.

#### Unit 5 · 复习一 Review 1 + HSK 1 mock exam (Leah's first month)
- **5.1 我的第一个月** review lesson: a narrated letter home and a Mid-Autumn dinner at
  Zhāng āyí's, recycling Units 0–4; G1-01 (小-, 第-), G1-45 (non-subject sentences), G1-59
  (clauses without connectors) made explicit; the structure types G1-28–G1-39 are taught
  implicitly throughout level 1 and listed here.
- **HSK 1 mock exam** in the style of HSK 1 (listening with pictures, reading with
  pictures and short texts; sample tasks, not copies) plus an HSKK-style speaking task
  (repeat, answer, introduce yourself), each with explanations; missed items go to 复习.

---

### LEVEL 2 · 在城市里 In the city (HSK 2 · A2)

#### Unit 6 · 怎么走？ Getting around (the metro, taxis, a high-speed train)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 6.1 往前走 | **L2-01** I can ask for and follow directions in a neighborhood. | Understanding instructions A2; Information exchange A2 |
| 6.2 坐地铁去 | **L2-02** I can use the metro, a bus or a ride-hailing app and say how long a trip takes. | Goal-oriented cooperation A2; Information exchange A2 |
| 6.3 我是坐高铁来的 | **L2-03** I can buy a train ticket and tell someone how, when and where I traveled. | Obtaining goods and services A2; Sustained monologue A2 |

- **Grammar:** 往 G2-22; 左/右 G2-02; -面 G2-01; 从…到 G2-21, G2-23; duration complements
  G2-53; 就1, 再2 G2-19; 一…就 G2-71; approximate numbers (二十多分钟, 几个) G2-76–G2-78; 是…的
  G2-65; choice questions with 还是 G2-56, G2-68; ordinal 数+量 (三号车厢) G2-75.
- **Vocabulary:** directions, transport, tickets, stations, durations.
- **Characters:** ~30.
- **Pronunciation:** 儿化 in 一会儿、哪儿 vs. southern 哪里; tone pairs in station names.
- **Functions:** ask the way, give directions, buy a ticket, tell how a trip went.
- **Culture:** the Chengdu Metro and Tianfu Tong; DiDi; the high-speed rail network (12306,
  ID checks, seat classes); north–south differences in 儿化.
- **Skills:** L directions, a metro announcement; R a map, a train ticket; W directions in
  a message; S/I role play at a ticket window.
- **Assessment:** Unit 6 test.
- **Reuse:** idea of the Spanish 6.1–6.3 sequence (directions → transport → ticket) only.

#### Unit 7 · 买东西 Shopping (a clothes market, online shopping, a return)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 7.1 哪件好看？ | **L2-04** I can describe clothes and compare two things. | Sustained monologue (describing) A2; Conversation A2 |
| 7.2 网上买的 | **L2-05** I can buy something online, track it, and return it if it's wrong. | Goal-oriented cooperation A2; Notes, messages and forms A2 |
| 7.3 便宜一点儿吧 | **L2-06** I can bargain politely and make a decision. | Goal-oriented cooperation A2; Informal discussion A2 |

- **Grammar:** 比 G2-25, G2-61–G2-64; 最 G2-14; 条、件、位、间、名 G2-11; 的-phrases (红的)
  G2-35; adjective reduplication G2-09; verb reduplication (看看, 试一试) G2-03; result
  complements 完/好/错/懂 G2-48; 已经, 快要…了 G2-16, G2-43; 可能 G2-04; 但是, 虽然…但是
  G2-29, G2-69; 还是1, 还是…吧 G2-20, G2-42; 啊, 吧2 G2-33.
- **Vocabulary:** clothes, colors, sizes, online shopping, delivery.
- **Characters:** ~30.
- **Pronunciation:** the particles 啊/吧/呢 and their intonation; 比较 vs. 比.
- **Functions:** describe, compare, bargain, complain politely, decide.
- **Culture:** Double 11 (双十一); express delivery and pick-up lockers; when bargaining is
  and isn't normal; lucky and unlucky colors (with care not to overgeneralize).
- **Skills:** L a fitting room, a call to customer service; R an online product page, a
  return form; W a short product review; S/I role play bargaining.
- **Assessment:** Unit 7 test.
- **Reuse:** new.

#### Unit 8 · 一起去吧 Plans and invitations (hobbies, a weekend, hotpot)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 8.1 你周末有空吗？ | **L2-07** I can invite someone, accept or decline, and make an arrangement. | Conversation A2; Goal-oriented cooperation A2 |
| 8.2 你游泳游得怎么样？ | **L2-08** I can talk about my hobbies, how well I do them, and things I have done. | Sustained monologue A2; Conversation A2 |
| 8.3 火锅店里 | **L2-09** I can describe a scene and the people in it. | Sustained monologue (describing) A2 |

- **Grammar:** 一起 G2-15; 请/叫/让 + person + verb G2-66, G2-37; 给 G2-24, G2-67; 得 and 地
  G2-30; V得 + adjective G2-52; 游泳、跳舞、跑步、帮忙 G2-05; 过 G2-31, G2-74; 常、经常
  G2-17; 有时候 G2-16; 着 G2-32, G2-72, G2-73; existence with V着 G2-60; directional
  complements 来/去, 进/出/回…, 进来/出去… G2-49–G2-51; clauses as modifiers
  (我昨天买的衣服) G2-47.
- **Vocabulary:** hobbies, sports, invitations, hotpot, describing people.
- **Characters:** ~30.
- **Pronunciation:** 得/的/地 all *de*; directional complements in neutral tone.
- **Functions:** invite, accept, refuse politely, describe ability and experience,
  describe a scene.
- **Culture:** Chengdu hotpot and 鸳鸯锅; who pays (抢着付, AA制); mahjong and teahouses;
  being invited home.
- **Skills:** L an invitation call, a hotpot scene; R an event poster, a group chat; W a
  reply to an invitation; S/I role play inviting a friend.
- **Assessment:** Unit 8 test.
- **Reuse:** Spanish 8.1 invitation structure only.

#### Unit 9 · 怎么了？ What happened? (a weekend, the clinic, a lost phone)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 9.1 上个周末 | **L2-10** I can tell someone what I did and why. | Sustained monologue (describing experience) A2 |
| 9.2 我头疼 | **L2-11** I can describe symptoms to a doctor and understand simple advice. | Goal-oriented cooperation A2; Understanding instructions A2 |
| 9.3 我的手机不见了 | **L2-12** I can report a simple problem and say what happened. | Goal-oriented cooperation A2; Notes, messages and forms A2 |

- **Grammar:** 了 review with 都…了 G2-44; 因为…所以 G2-27, G2-70; 为什么 G2-06; 别 G2-18,
  G2-57; patient-first sentences (药吃了吗？) G2-45; 自己 G2-07; topic-comment (我头疼)
  G2-55; 是 describing G2-58; 有 for reaching a size (有一米八) G2-59; 这么/那么/每 G2-08;
  万 G2-10; 包 G2-12; 次 G2-13; 跟 G2-26, G2-28; 什么的 G2-41; adjective + amount (高一点儿)
  G2-54; noun-phrase predicates G2-46.
- **Vocabulary:** body, illness, medicine, lost property, past-time words.
- **Characters:** ~30.
- **Pronunciation:** 疼/痛; 不 sandhi review (不舒服、不要).
- **Functions:** narrate simply, explain causes, describe symptoms, report a loss.
- **Culture:** community clinics and big hospitals (挂号); Chinese and Western medicine side
  by side; drinking hot water (多喝热水); lost-and-found and finding a phone in a taxi.
- **Skills:** L a doctor's visit; R a medicine label, a lost-item notice; W a message
  explaining an absence; S/I role play at the clinic.
- **Assessment:** Unit 9 test.
- **Reuse:** Spanish 9.2 clinic sequence only.

#### Unit 10 · 复习二 Review 2 + HSK 2 mock exam (Spring Festival)
- **10.1 过年** review lesson: Leah spends Spring Festival with Chén Jìng's family in
  Hangzhou; travel, food, a narrated diary, recycling Units 6–9; G2-34, G2-36, G2-38–G2-40
  made explicit.
- **HSK 2 mock exam** (HSK 2 style listening and reading; sample tasks, not copies) +
  HSKK-style speaking.

---

### LEVEL 3 · 用自己的话 In my own words (HSK 3 · B1)

#### Unit 11 · 工作和学习 Work and study (the studio)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 11.1 我的工作 | **L3-01** I can describe my job and my workplace in detail. | Sustained monologue (describing) B1 |
| 11.2 开会 | **L3-02** I can follow a short meeting and give my view on a plan, with reasons. | Formal discussion (meetings) B1; Understanding interaction between others B1 |
| 11.3 学中文学了半年 | **L3-03** I can talk about how long I've been doing things and about my learning. | Sustained monologue (describing experience) B1; Conversation B1 |

- **Grammar:** -家、-员、-子 G3-02; 只、一共、就3 G3-17; 先、马上、刚、一直 G3-18; 先…再/然后
  G3-82; 为、向、关于 G3-24; several modifiers in a row G3-56; 根据 G3-28; 在…看来 G3-38;
  对…来说 G3-46; 一般来说 G3-42; 不但…而且 G3-30, G3-87; 从…起 G3-45; time since (来成都
  半年了) G3-64; verb copying (学中文学了半年) G3-81; 需要、应该、愿意、得 G3-04; 只有…才,
  只要…就 G3-91, G3-92.
- **Vocabulary:** jobs, office, projects, studying, meetings.
- **Characters:** ~60.
- **Pronunciation (rhythm):** stress in two-syllable words; pausing in long sentences.
- **Functions:** describe work, agree and disagree politely, give reasons, talk about
  duration.
- **Culture:** workplace hierarchy and titles; 面子 in meetings; Chengdu's game and tech
  industry; WeChat work groups.
- **Skills:** L a team meeting; R an internal notice, a job ad; W an email to a manager
  (120–160 characters); S/I role play proposing an idea in a meeting.
- **Assessment:** Unit 11 test.
- **Reuse:** new.

#### Unit 12 · 麻烦了 Things go wrong (repairs, delays, a complaint)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 12.1 空调坏了 | **L3-04** I can explain a problem at home and arrange a repair. | Goal-oriented cooperation B1 |
| 12.2 火车晚点了 | **L3-05** I can deal with a delay or a change of plan and find a solution. | Goal-oriented cooperation B1; Obtaining goods and services B1 |
| 12.3 我的快递被拿走了 | **L3-06** I can make a complaint and explain what happened in order. | Obtaining goods and services B1; Sustained monologue B1 |

- **Grammar:** 把 G3-27, G3-67–G3-69; result complements 到/住/走/上 G3-57, G3-33; 坏了/极了
  G3-63; 得很 G3-62; potential complements (来不及, 打不开) G3-61; 终于、其实、才 G3-22; 不用,
  不必 G3-23; …了…就 G3-94; 被 G3-70, G3-71; 虽然…可是 G3-88; 不是…吗？ G3-66; X什么(啊)
  G3-51.
- **Vocabulary:** household items and faults, travel disruption, deliveries, complaints.
- **Characters:** ~55.
- **Pronunciation (rhythm):** intonation of complaints and rhetorical questions.
- **Functions:** explain a problem, ask for help, complain, negotiate a solution.
- **Culture:** property management (物业); railway rebooking (改签); the delivery and
  courier economy; staying polite in a complaint.
- **Skills:** L a call to the property office, a station announcement; R a delay notice,
  an app chat with customer service; W a complaint (120–160 characters); S/I role play
  rebooking a ticket.
- **Assessment:** Unit 12 test.
- **Reuse:** Spanish Unit 12 *Imprevistos* situations as inspiration.

#### Unit 13 · 去旅行 Travel (Leshan and Mount Emei)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 13.1 我们打算去峨眉山 | **L3-07** I can plan a trip with someone, comparing options and conditions. | Goal-oriented cooperation B1; Informal discussion B1 |
| 13.2 一边爬山一边聊天 | **L3-08** I can describe what is happening around me on a trip. | Sustained monologue (describing) B1 |
| 13.3 那次旅行 | **L3-09** I can tell the story of a trip in order, with my feelings about it. | Sustained monologue (describing experience) B1; Creative writing B1 |

- **Grammar:** 如果…就, …的话 G3-89, G3-90, G3-31; 或者 G3-29, G3-83; 为了 G3-26, G3-93; 大概、
  必须、一定、好像 G3-21; approximate numbers G3-95, G3-96; measure words 把、双、张、种…;
  碗、盘; 口、回、遍、声 G3-12–G3-14; extended directional complements G3-58–G3-60;
  一边…一边 G3-20, G3-86; 向 for direction (向东走) G3-25; V着V G3-72; appearance and disappearance (前面走过来一个人)
  G3-78, G3-79; 东南西北 G3-03; 以前/以后 G3-50; 一会儿…一会儿 G3-84; 又…又 G3-85;
  不一会儿 G3-36; 是…的 for attitude G3-80.
- **Vocabulary:** travel planning, nature, weather, hotels, feelings.
- **Characters:** ~60.
- **Functions:** plan, compare options, describe, narrate in sequence.
- **Culture:** the Leshan Giant Buddha and Mount Emei (UNESCO, 1996); Golden Week crowds;
  regional variety across China (climate, food, language).
- **Skills:** L planning a trip, a guide's talk; R a travel blog, a hotel notice; W a travel
  post (150–200 characters); S/I role play planning a trip.
- **Assessment:** Unit 13 test.
- **Reuse:** new.

#### Unit 14 · 我的看法 Opinions (city life, phones, traditions)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 14.1 大城市还是小城市？ | **L3-10** I can compare places and ways of life and say which I prefer, with reasons. | Informal discussion B1; Sustained monologue (putting a case) B1 |
| 14.2 离不开手机 | **L3-11** I can give and justify my opinion on an everyday issue and respond to others. | Informal discussion B1; Conversation B1 |
| 14.3 除了春节以外 | **L3-12** I can explain a custom or tradition and compare it with my own. | Sustained monologue (describing) B1; Mediation: explaining data / cultural space B1 |

- **Grammar:** comparisons: 更/还, 跟…一样, 不比, 比…多/早 + V G3-73–G3-77; 越…越, 越来越
  G3-49, G3-39; 比较、更、特别、挺、有些、极 G3-16; 看起来, 看上去, 看来 G3-40, G3-41, G3-37;
  indefinite question words (谁都、什么都) G3-08, G3-09; 一…也/都不 G3-47; 一点儿也不 G3-48;
  verb-phrase and clause subjects G3-54, G3-55; 除了…以外 G3-44; 咱们、别人 G3-10; 别的、其他
  G3-11; 个个 G3-15; number reduplication G3-34; 老- G3-01; 在…上/下/中 G3-53.
- **Vocabulary:** city and countryside, technology, opinions, festivals.
- **Characters:** ~55.
- **Functions:** compare, give and justify opinions, agree and disagree, explain a custom.
- **Culture:** urban and rural China and migration; super-apps; the traditional festivals
  (春节、清明、端午、中秋) and how they're kept today; one Taiwan or Singapore comparison.
- **Skills:** L a two-person discussion; R an opinion article (≈ 350 characters); W an
  opinion post (150–200 characters); S/I role play a friendly debate.
- **Assessment:** Unit 14 test.
- **Reuse:** Spanish 13.1 opinion-post task design.

#### Unit 15 · 故事和将来 Stories and the future (a legend, plans, goodbye)
| Lesson | Can-do | CEFR CV scale |
|---|---|---|
| 15.1 李冰和都江堰 | **L3-13** I can understand and retell a short story or piece of history. | Reading for information B1; Sustained monologue (describing experience) B1 |
| 15.2 我的打算 | **L3-14** I can talk about my hopes and plans and the conditions for them. | Sustained monologue B1; Conversation B1 |
| 15.3 再见，成都 | **L3-15** I can say goodbye, thank people, and sum up an experience. | Sociolinguistic appropriateness B1; Sustained monologue B1 |

- **Grammar:** appositive phrases (我的朋友陈静) G3-32; 该…了 G3-52; 不A不B G3-35; 不怎么样
  G3-43; 怎样 G3-07, G3-65; separable verbs 放假、见面、结婚、离开、完成 G3-05, G3-06; 又、总是
  G3-19; 可、可是、然后 G3-30; review of 把/被/complements in narration.
- **Vocabulary:** history and stories, plans, feelings, farewells.
- **Characters:** ~50.
- **Functions:** retell, speculate, express hopes, thank and say goodbye.
- **Culture:** Li Bing and the Dujiangyan irrigation system (3rd century BCE, UNESCO 2000);
  farewell customs (送行, gifts); keeping in touch on WeChat.
- **Skills:** L a museum guide's story; R a history text (≈ 400 characters); W a thank-you
  letter (150–200 characters); S/I role play a farewell dinner.
- **Assessment:** Unit 15 test.
- **Reuse:** new.

#### Unit 16 · 复习三 Review 3 + HSK 3 mock exam (Leah's year)
- **16.1 这一年** review lesson: Leah's blog post about her year, a last conversation with
  Zhāng āyí, recycling Units 11–15.
- **HSK 3 mock exam** (HSK 3 style listening, reading and writing: sentence building and
  character writing; sample tasks, not copies) + HSKK-style speaking.

## 3. Can-do coverage check
Every can-do (P1–P2, L1-01 … L1-12, L2-01 … L2-12, L3-01 … L3-15) has exactly one lesson that
teaches it (tables above) and at least one unit-test task that checks it. `tools/coverage.py`
checks this against the built content, and also reports:
- every 2026 HSK 1–3 word, character and grammar point and the lesson that teaches it
  (target: 100 % of words, characters and grammar points, or a documented reason);
- the same against the 2021 standard (informational);
- forward use: any word, character or grammar point used before its lesson without a gloss.

## 4. Skills balance (per level)
| Skill | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Listening | Dialogues in every lesson, tone/syllable ID, announcements | + messages, longer dialogues | + meetings, a guide's talk, discussions |
| Reading | Pinyin + characters, signs, menus, chats (60–120 characters) | Notices, product pages, posters (120–250) | Blogs, articles, stories (250–400) |
| Writing | Forms, short messages (pinyin allowed to Unit 2) | Messages, reviews (60–100 characters) | Emails, posts, letters (120–200 characters); handwriting list |
| Speaking / interaction | Role plays + AI partner every lesson | same | + discussion, narration, monologue |

## 5. 句型 Patterns: where each is taught
| # | Pattern | Example | Lesson |
|---|---|---|---|
| 1 | A 是 B | 我是美国人。 | 1.2 |
| 2 | …吗？ | 你是老师吗？ | 1.1 |
| 3 | 有 / 没有 | 我有一个哥哥。 | 2.1 |
| 4 | Place + 有 + thing | 附近有一个超市。 | 2.3 |
| 5 | 在 + place + verb | 我在公司工作。 | 2.3 |
| 6 | 想 / 要 + verb | 我想喝茶。 | 3.2 |
| 7 | 喜欢 + verb | 我喜欢吃辣的。 | 3.3 |
| 8 | Time + verb (time before the verb) | 我每天七点起床。 | 4.2 |
| 9 | 会 / 能 / 可以 + verb | 我会说一点儿中文。 | 4.3 |
| 10 | 在 / 正在 + verb (呢) | 我在做饭呢。 | 4.3 |
| 11 | 从 A 到 B | 从这儿到地铁站… | 6.2 |
| 12 | 是…的 | 我是坐高铁来的。 | 6.3 |
| 13 | A 比 B + adjective | 这件比那件便宜。 | 7.1 |
| 14 | Verb + 过 | 我去过北京。 | 8.2 |
| 15 | Verb + 得 + adjective | 她说得很快。 | 8.2 |
| 16 | 因为…所以… | 因为下雨，所以我没去。 | 9.1 |
| 17 | 一…就… | 我一到家就给你打电话。 | 6.2 |
| 18 | 先…然后… | 先吃饭，然后去看电影。 | 11.1 |
| 19 | 不但…而且… | 他不但会唱，而且唱得很好。 | 11.2 |
| 20 | 把 + object + verb + result | 请把门关上。 | 12.1 |
| 21 | 被 + (agent) + verb | 我的快递被拿走了。 | 12.3 |
| 22 | 如果…就… | 如果明天下雨，我们就不去了。 | 13.1 |
| 23 | 越来越 / 越…越… | 成都越来越热了。 | 14.1 |
| 24 | 除了…以外，还… | 除了春节以外，我还喜欢中秋节。 | 14.3 |

## 6. Assessment summary
- **Unit tests** (13): listening (including tone and syllable ID at levels 1–2), reading in
  characters, language (grammar and measure words, typed answers in characters), character
  recognition (and *write it* for handwriting-list characters), a writing task with model
  and checklist, a speaking task with model and checklist. Every choice item explains every
  wrong option. Missed items go to 复习.
- **Level exams** (3): HSK 1, 2 and 3 style sections with suggested times and the same
  mechanics, plus an HSKK-style speaking section. Sample tasks, not copies of real papers.
- **Self-check** (每课): the can-do as 3–5 "I can…" bullets; weak ones go to 复习.
