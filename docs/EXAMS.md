# Level exams: format and sources

Research done 2026-12-07 for the HSK 1 mock exam (Unit 5). Sources are listed in `data/raw/SOURCES.md`
(section "Exam format"). Decisions: PROGRESS.md D84–D85.

## HSK 1 in the 2026 format (新版HSK, in force from July 2026)

| | Items | Time | Points |
|---|---|---|---|
| 听力 Listening | 20, each recording played twice | about 15 min | 100 |
| 阅读 Reading | 20 | 17 min | 100 |
| Answer sheet | | 3 min | |
| Total | 40 | about 40 min (with 5 min for personal details) | 200, pass 120 |

- **Agreed by every source:** HSK 1 has only listening and reading, with 40 items in all, 200 points and a
  pass mark of 120. The new 书写 (writing) section starts at HSK 2. The separate speaking test (HSKK) is
  offered only at levels 3–6. Sources: the cnhsk.org test-center page, hskmock.com, hsktest.io, and the
  Scribd "HSK 3.0 HSK1 mock".
- **Content:** the CLEC 新版HSK考试大纲 (2025) lists 15 tasks (任务) for HSK 1:
  1. personal information
  2. event information
  3. objects
  4. weather
  5. surroundings and places
  6. everyday social exchanges
  7. food preferences
  8. travel
  9. goods and prices
  10. illness
  11. leisure
  12. study
  13. school and after-class activities
  14. work
  15. traditional Chinese food

  It says comprehension is tested through listening and reading questions. The vocabulary is the 300
  HSK 1 words, and the grammar is the 70 HSK 1 points (G1-01–G1-70).
- **Part types:** these come from the official CTI sample paper H10901 and the HSK 1 introduction, which
  describe the format before 3.0 with the same 40 items.
  - Listening:
    1. a phrase and a picture: true or false (5 items);
    2. a sentence: choose one of 3 pictures (5);
    3. a short dialogue: match a picture A–F, with a worked example (5);
    4. a sentence plus a 问 question: choose one of 3 written answers (5).
  - Reading:
    1. a word and a picture: true or false (5);
    2. a sentence: match a picture A–F (5);
    3. a question: match its answer A–F (5);
    4. fill the gap from a word bank A–F (5).
  - Every reading item prints pinyin.

## What is uncertain

- The 3.0 sample paper on chinesetest.cn could not be fetched (the site's firewall blocks automated
  fetches), and hsktest.org.cn did not resolve.
- One search-engine summary of hsktest.org.cn described slightly different part types for 3.0. It could
  not be checked.
- The mock therefore uses:
  - the item counts, sections, timing and pass mark that every source agrees on;
  - the part types from the official pre-3.0 sample paper.
- If the official 3.0 HSK 1 sample paper becomes reachable, check the part types against it before the
  exam is called final.

## The course's HSK 1 mock exam (`content/tests/hsk1.js`, page `test/hsk1.html`)

- **Language:** only Level 1 language plus course words taught by Unit 4 (names, 星期四, 出租车 …). No glossed word
  in an answer option (D51). The questions are written for this course, not copied from any paper.
- **Timer:** 32 minutes (15 + 17), started by the learner, with pause and +5 minutes. A spoken warning at 5 minutes
  left; running out shows a message and never locks the paper (WCAG 2.2.1).
- **Answers:** a click only selects (aria-pressed); nothing is marked until "Hand in", which asks before handing in
  with questions unanswered. The button reads "Hand in and see my results". Then every item shows why it is right or wrong, and missed items go to 复习 Review.
- **Scoring:** 100 points per section (5 a question), 200 in all, 120 to pass, stored as the level exam's best and
  last score (pass shown at 60 %). A table gives right/5 for each of the eight parts with links to the lessons that
  taught what was missed (each item's `ref`).
- **Pinyin:** follows the learner's pinyin setting (the real HSK 1 prints pinyin). City names (北京, 成都, 杭州) are course names (data/src/names.txt), shown with pinyin even with pinyin off; their characters are not taught as such.
- **Numbers:** questions are numbered 1–40 across the parts, on screen and in the button and answer-group labels ("Play question 13", "Question 13: answers"). After hand-in the item feedback is silenced and only the results are announced.
- **Pictures:** lesson scenes reused (l0-2, l1-1, l1-3, l2-1, l3-1, l3-2, l4-2, l4-3) plus sixteen exam scenes
  `x1-*` in `art/scenes.json`. Each picture option has alt text from the exam's `pictures` map; A–F banks are
  ordered lists, and letter answers carry the picture's description for screen readers. Pictures load as the learner scrolls to them (data-src + IntersectionObserver, with a <noscript> copy), which keeps the page near the 3G load budget.
- **Speaking:** an optional, unscored 口语 part (five questions, then a one-minute self-introduction, with a model
  and a checklist) as practice for the HSKK, which starts at level 3.

### Item map (task numbers from the CLEC list above; lesson = `ref`)

| Part | Item | Tests | Task | Lesson |
|---|---|---|---|---|
| L1 true/false | 打电话 · 喝茶 · 谢谢 · 一只猫 · 很热 | verbs, objects, thanks, measure word, weather | 6, 3, 6, 3, 4 | 4.3, 3.2, 0.2, 2.1, 3.3 |
| L2 picture | 七点起床 · 一只小狗 · 去饭店吃饭 · 儿子是医生 · 下雨了 | time before verb, measure word, 吧, job, 了 | 13, 3, 7, 1, 4 | 4.2, 2.1, 3.2, 1.2, 4.3 |
| L3 dialogue A–F | 多少钱一斤 · 喜欢喝茶 · 在出租车上 · 几口人 · 在写汉字呢 | price, likes, place, family, 在…呢 | 9, 7, 8, 1, 12 | 3.1, 3.3, 4.3, 2.1, 4.3 |
| L4 问 + 3 options | 在成都工作 · 九岁 · 下午三点见 · 太贵了 · 在家睡觉 | place, age, time, 太…了, 没 | 14, 1, 2, 9, 10 | 1.2, 1.3, 4.1, 3.1, 4.3 |
| R1 word/picture | 苹果 · 飞机 · 米饭 · 猫 · 下雪 | nouns | 3, 8, 15, 3, 4 | 3.1, 2.3, 3.2, 2.1, 4.3 |
| R2 sentence A–F | 在做饭 · 坐飞机去北京 · 在学校上课 · 太热了 · 在看电视呢 | progressive, 坐 + transport, place, 太…了 | 7, 8, 13, 4, 11 | 3.3, 2.3, 2.3, 3.3, 2.2 |
| R3 question A–F | 手机在哪儿 · 想吃什么 · 您贵姓 · 星期几 · 附近有超市吗 | 在 + location, 想, 贵姓, dates, 有 | 3, 7, 6, 2, 5 | 2.2, 3.2, 1.1, 4.1, 2.3 |
| R4 gap A–F | 在 · 几 · 岁 · 块 · 会 | 在 + place, 几 + measure, age, money, 会 | 14, 1, 1, 9, 12 | 2.3, 2.1, 1.3, 3.1, 4.3 |

Every unit test can-do from Units 0–4 is listed on a section (`cando`). The grammar sampled spans word order (time
and place before the verb), measure words, 是/有/在, question words, 吗/呢/吧, 了 and 没, 在…呢, 太…了, 会, 想,
and 坐 + vehicle; G1-01, G1-28–31, G1-35–39, G1-45 and G1-59 (taught in 5.1) are in every sentence rather than
tested one by one.
