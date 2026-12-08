# Content guide: how to write a lesson or a test

Read this, SYLLABUS.md (scope and sequence), DESIGN.md §8 (lesson template) and RUBRIC.md
first. The sample lesson is `content/lessons/1-1.js` and the sample test `content/tests/u01.js`
(both `draft: true`: they show the format, their content is provisional). Check your work with:

```
npm run draft        # must build with no ERROR lines (warnings about draft content are expected)
npm run lint         # qa/zh_lint.mjs: must report 0 issues
node qa/lang_check.mjs   # language of parts, on the built site
```

## 1. The rules that the build enforces
- **Every choice item explains every wrong option.** Choice, listen and pinyin↔character items
  need `why` (for the key) and `whyWrong`: one entry per option, `null` for the key, a real
  sentence for each wrong option. The build fails without it, in draft mode too.
- **Options are shuffled at build time with a seed** (same order on every build). Two-option
  items, yes/no or true/false sets, letter keys, all-number options and items with
  `fixed: true` keep their written order.
- **Key-length balance:** on each page, the key may be the strictly longest option in at most
  a third of the items with three or more options. Write distractors as long as the key.
- **Every Chinese string must get pinyin.** The engine segments it and reads it from the
  lexicon; an unknown character or an unresolved polyphone (多音字) is an error in a full build
  (a warning in a draft). Fix it with `{字|pīnyīn}`.
- **Pinyin is written by word** (GB/T 16159, DESIGN §4): *huānyíng, wǎn'ān, qù nǎr, bú kèqi, dì-yī*,
  never syllable by syllable. `npm run lint` fails on a lexicon word spelled with spaces between its
  syllables in a `{字|pīnyīn}` override, a `[[字]] <<pīnyīn>>` pair, a lone `<<…>>`, the tone gym's
  word list, or (after a build) the tooltips, gym and 复习 deck of `dist/`. Names that are also words
  (高峰 *Gāo Fēng*) are written as names.
- **Draft content can't be published:** a full build (`npm run build`) refuses `draft: true`,
  missing audio and missing images.

## 2. Markup
Content strings are either **Chinese** (dialogue lines, options in `lang: "zh"` exercises, word
lists, readings, models, `zh` fields) or **English** (instructions, explanations, feedback,
culture notes). Never write raw HTML.

In a **Chinese** string:

| Markup | Meaning |
|---|---|
| `你好` | plain characters: segmented into words, pinyin from `data/lexicon.json`, the display policy applied |
| `{行|háng}` | fix the reading of a polyphone (多音字) |
| `{李雅|Lǐ Yǎ}` | force a word and its pinyin (names, words not in the lexicon, a surname after 姓: `我姓{李|Lǐ}`) |
| `{{咖啡馆|café}}` | a glossed word in a reading: pinyin always shown, tap for the English |
| `((English))` | English inside Chinese → `lang="en"` |
| `<<nǐ hǎo>>` | pinyin only → `lang="zh-Latn-pinyin"` |
| `**粗**`, `^^重点^^` | bold, highlighted form |

In an **English** string:

| Markup | Meaning |
|---|---|
| `[[中文]]` | Chinese inside English, with ruby pinyin (all the Chinese markup works inside) |
| `[[=亻]]` | Chinese inside English **without** pinyin: radicals, components, characters discussed as shapes |
| `[[#國語]]` | **traditional** characters inside English, as shapes (`lang="zh-Hant"`, no pinyin): only where the text labels them as traditional, Taiwan or Hong Kong usage (the lint allows traditional forms nowhere else) |
| `<<pīnyīn>>` | pinyin inside English, in tone colors. When the pinyin follows the Chinese inline, write `[[=七]] <<qī>>`, not `[[七]] <<qī>>` (no ruby over what the line spells out) |
| `_[Title]_`, `**bold**`, `^^form^^` | italic title, bold, highlight |

Any Chinese character in an English string outside `[[…]]` is a lint error (it would be read
with the wrong language). Use typographic quotes freely; escape `"` as `\"` in JS strings.

**Pinyin display policy** (SYLLABUS §1, D5; applied by `build/pinyin.mjs`): 一 and 不 written
with their spoken tones (*yí ge, bú shì*, but *dì-yī*, *shíyī*), third-tone sandhi not
marked (*nǐ hǎo*), neutral tones unmarked, erhua as *-r*. When you write pinyin by hand
(`<<…>>`, overrides), follow the same policy; the lint checks 一/不 before a fourth tone.
Capitals start a sentence only. A colon doesn't end one (*Wǒ jiā yǒu sì kǒu rén: bàba, māma…*),
except after a speaker or field label of one or two words (*A: Nǐ hǎo. Zìwǒ jièshào: Dàjiā hǎo!*)
and before a quotation (*Tā shuō: "Nǐ hǎo."*). In a gap or choice item, 一 or 不 right before the
blank takes its spoken tone from the key (我有一___哥哥 → *yí*, because the key is 个): the build
does it with `fillBlanks` (build/pinyin.mjs; `fill_blanks` in tools/pinyin.py).

**Punctuation:** Chinese text uses full-width punctuation (，。？！：；“”《》、…), no spaces
between characters. English uses US spelling (the lint has a word list).

## 3. Characters and voices
Speaker keys for dialogue lines (`[WHO, 中文, English]`): `LEAH` (李雅, the learner's model;
her lines are correct Putonghua), `CHEN` (陈静), `ZHANG` (张阿姨), `LIU` (刘浩), `ZHOU`
(周明), `MA` (马师傅), `HUANG` (黄医生), `NARRATOR`, `SERENA` (single words and syllables).
Minor roles: `VARIOUS_F/<Name>/<avatar char>` and `VARIOUS_M/<Name>/<avatar char>`, e.g.
`"VARIOUS_F/Wáng Fāng/王"`. Facts about the cast live in SYLLABUS §1 and `docs/TIMELINE.md`.

## 4. Lesson file (`content/lessons/<unit>-<n>.js`)
```js
export default {
  draft: true,                                   // provisional content; a full build refuses it
  scales: [...],                                 // optional; defaults to the course map's CEFR scales
  register: "English, with [[你]]/[[您]] marked",
  image: { id: "l1-1", alt: "what the picture shows, as it matters" },
  teaches: { words: ["你好", …], chars: ["你", …], grammar: ["G1-09", …], patterns: [2] },
  summary: { grammar: [...], vocab: [...], culture: [...] },          // shown on the unit page
  instructions: { listen: "…" },                                     // optional per-step overrides
  listen: { situation, gist: {q, options, answer, why, whyWrong}, lines: [[WHO, zh, en], …],
            questions: [choice items], more: [{ title, situation, lines, questions }] },
  notice: {
    grammar: [{ title, formula: "Subject + [[叫]] + name", body, table?: {head, rows, zhCols, caption},
                examples: [[WHO, zh, en]], watch }],
    tone: { title, contours: [[3], [3, 3]], body, words: [[zh, en]], check: ["你好", …],
            drill: "p-33", drillLabel },        // tone gym route: p-<pair>, s-<syllable>, sandhi, mix…
  },
  practice: [exercises…],
  words: [{ zh: "问候", group: "Greetings", items: [[zh, en, {pos, mw}?], …] }],
  chars: { intro?, cards: [{ ch, mean, py?, parts: [[component, note]], memory, word? }],
           spotlight: { title, body, chars: [[component, note]] }, check: [pychar items], write: ["你", …] },
  read: { genre, label, intro, doc, questions, voice?: false },
  culture: { title, body: [para…], elsewhere?, sources: [...], check?: [choice items] },
  turn: { roleplay: { title, situation, you: [...], partner: {name, steps}, model: [[WHO, zh, en]],
                      ai: { name, role, scene, lead, recast, twist, start } },
          writing: { title, task, min, max, model: [zh…], modelEn?, checklist: [...] } },
  selfCheck: ["I can …", …],                     // 3–5 bullets for 我会了吗
};
```
- **listen.lines:** 8–16 lines (register stated). Examples in `notice.grammar` are copied
  **exactly** from the lines (same WHO and text: they reuse the same audio).
- **words:** 12–34 items in 2–4 groups; items enter 复习. Measure words come from the lexicon
  (`mw`) or `{mw}` in the third element.
- **chars.cards:** parts are `[component, note]`; notes are English with `[[=字]]` for shapes.
  Stroke data comes from `src/vendor/hanzi-writer-data/` (fetched once by the build). `write`
  lists handwriting-list characters only (D7).
- **read.genre:** `chat` ({title, messages: [{from, who, me?, text, time}]}: every message
  needs `who`, its sender's voice), `profile` ({initial, name, lines}), `form`/`card`
  ({title, fields: [[label, value]], note}), `notice`/`sign` ({title, paras}), `text`
  ({title?, paras}). Length: HSK 1 60–120 characters, HSK 2 120–250, HSK 3 250–400.
- **turn.roleplay.model:** the learner's part is spoken by `LEAH`. The AI prompt plays one
  person only; the page adds the 帮助/help and 结束/finish rules.

## 5. Exercises
| type | fields |
|---|---|
| `choice` | `lang: "zh"` when options are Chinese; items `{q, zhq?, options, answer, why, whyWrong, card?}` |
| `listen` | items `{who, text (zh), q?, lang?: "en", options, answer, why, whyWrong}` |
| `gap` | `pinyin: true` to accept pinyin (Units 0–2), with `example: "sān"`: a syllable already taught and not among the answers, shown in the hint as *sān* or *san1*; items `{text: "我___李。", answers: ["姓"] or [["姓"],["叫"]], en, why}` |
| `order` | items `{tiles: ["你","叫","什么","名字"], end: "？", en, why, alt?: [[…]]}` |
| `match` | `pairs: [[zh, en], …]` |
| `say` | items `{en, zh: [accepted answers…], who?, note?}`: the microphone (zh-CN) fills the box, the learner corrects it and checks |
| `build` | `{task, model: [zh…], checklist}` |
| `tone` | items `{zh, who?, q?}`: one row of tone buttons per syllable; answers come from the pinyin (3 + 3: the first may be 2 or 3) |
| `pychar` | items `{zh, show: "py" | "zh", options, answer, why, whyWrong}`: show the pinyin and choose characters, or the reverse |
| `write` | `{chars: ["你", …]}`: Hanzi Writer, watch / trace / from memory |

Practice (step 3): 4–6 exercises, controlled → freer, including one typed in characters,
one listening, one tone or pinyin item and a final `build`.

## 6. Tests (`content/tests/uNN.js`, `hsk1.js` …)
`{ draft?, title (zh), en, intro, sections: [{ skill (zh: 听力, 阅读, 语言, 汉字, 写作, 口语), en,
cando: ["1-1", …], tasks: [exercises], reading?, writing?, speaking? }] }`. The `reading` text is
shown in characters only, whatever the pinyin setting (D60): glossed words and names the course
hasn't taught as words keep their pinyin, so gloss ({{…}}) every word the covered lessons haven't
taught. Cover every
lesson's can-do, include tone and character items, a writing task (model + checklist) and a
speaking task (`prompts`, `model` lines, `checklist`). A `write` task in a test is written **from
memory**: the engine (build/test.mjs → exercises.mjs) shows each character's pinyin, its meaning (from
the lesson's character card) and a Listen button, never the character itself; the character, its
stroke count and the Watch and Trace buttons appear only after the learner has written it or pressed
*Show me*, and Hanzi Writer gives no hints before then. Lessons keep watch / trace / from memory. Add `card: [zh, en]` to auto-scored
items (missed items go to 复习; gap items with `en` and listen items get one automatically).

## 7. 句型 patterns and the tone gym
`content/patterns.js`: `{n, formula, en, lesson, examples: [{en, zh: [accepted…]}]}`; a pattern
appears once its lesson is published. `content/tonegym/trainer.json` is the Mandarin Tone
Trainer's syllable sets and starter words; `content/tonegym/sandhi.js` the 一/不/3+3 drills. Write the gym's pinyin by word, as the lessons do
(`["欢迎", "huānyíng", "welcome"]`, `{第一|dì-yī}`): the clip key includes it, so a re-spelling means
re-keying the clips (D68).
Two-syllable words from each lesson's word list join the gym's tone pairs automatically.

## 8. Audio
The build registers every clip and (draft builds) writes `audio/manifest.json`:
`{id, who, text, pinyin, kind: "line" | "word" | "syllable"}`, the contract of
`tools/audio.py`. A clip is published only with `audio/<id>.mp3` and a passing record in
`audio/qa.json` whose `key` matches (text unchanged since recording).

## 9. Accuracy conventions (D72, `docs/ACCURACY_SWEEP.md`)
Audits count every Chinese error, and three caps C3 at 2. Check these before calling a lesson done.

**Light tone.** The lexicon decides, and `python3 tools/test_pinyin.py` guards it (`tools/tests/light_tone.tsv`):
- A syllable that 现代汉语词典 marks always light (·, no tone) is written light: *péngyou, dōngxi, rènshi, yīfu,
  shíhou, xiānsheng, xǐhuan, piàoliang, dìfang, yìsi, kèqi, shūfu, míngbai*.
- Place suffixes are light: 里 (*fángjiān li, jiāli, zhèli, nàli, nǎli*), 边/面 after 上下里外前后左右
  (*shàngbian, qiánmian*), 上 after a noun (*zhuōzi shang*), and directional complements (*jìnlai, huíqu*).
- A compound keeps its part's light tone (*xiǎopéngyou, nánpéngyou, bú kèqi, méi guānxi*), except
  大学生/中学生/小学生/留学生 (*-xuéshēng*, as 现汉).
- Words 现汉 marks only "usually light" keep their tone: *zhīdào, shēngrì, pángbiān, zhèbiān, nàbiān*.
- Don't write a reading by hand to get around the lexicon. If a word reads wrong, fix `data/src/*.txt`, rebuild
  the lexicon, and add a row to `light_tone.tsv`. A multi-character dialect or course word goes into
  `extra_words.txt` (要得 *yàodé*), or the engine splits it (要 + 得 *yào de*).
- Words are written whole (GB/T 16159): *liánxìrén, péngyouquān*. A number + measure + noun phrase is spaced
  (*yì jiā rén*). Watch for number strings that form a word by accident: 三元五一斤 reads 五一 "May Day". Write
  三块五一斤 or `{一|yì}`.
- **Word or free phrase (D76):** a free verb + object or adjective + noun is two words (*hē chá*, *chī yú*). It is
  one word only if it's in the HSK 2026/2021 lists or 现汉 has it as an entry (*chīfàn, shuìjiào, liángshuǐ*). If
  CC-CEDICT joins a free phrase, add it to `FREE_PHRASES` in `tools/lexicon/build_lexicon.py`, rebuild, and add a
  case to `tools/tests/pinyin_cases.tsv`. The tone gym spells such pairs the same way (`["喝茶", "hē chá", …]`).

- **Nationality + 人 (Audit 04 N12):** the course writes a country or city + 人 as two words, *Zhōngguó rén,
  Měiguó rén, Chéngdū rén*: place name + 人, so the place name stays visible as the word the learner already
  knows. The HSK Standard Course textbooks join them (*Zhōngguórén*); both are in use, and the course keeps one
  spelling everywhere (pages, transcripts, tone gym).
- **Capitals (Audit 04 E9, E10):** a proper noun keeps its capital even in a lowercase word prompt (*Zhōngguó*,
  *Hànyǔ*); a sentence after "！……" or "？……" starts with a capital (*Kěyǐ!... Lái*).
- **Polyphones cited alone (Audit 04 E1):** a polyphone written on its own (a word list, "个、只、口", a heading)
  takes the reading the lesson teaches. 只 alone is the measure word *zhī*; add a rule in `resolveSingle`
  (both generators) and a case in `pinyin_cases.tsv` for any other such character.
- **Sound parts and radical names (Audit 04 E5–E8):** a card names a sound part only when Dong Chinese marks it
  as the sound part and its reading is still the same or rhymes (`soundPartOK` in build/lesson.mjs); otherwise
  it says nothing. A content `sound:` note needs `soundSrc:` (e.g. 《说文》), and `npm run lint` fails without
  it. 月 is named 肉月旁 only where the sources say the 月 is flesh.
- **儿化 is not a syllable (Audit 04 E4):** tone items, tone pictures and the tone gym treat 哪儿 as one
  syllable (*nǎr* = 3). `npm test` fails a tone item with a row for 儿.
- **Glossed words keep their context (Audit 04 E3):** `{{床|bed}}上` is read with 床 in front, so 上 is light.

**Questions and answers.**
- The answer answers the question asked. 你在哪儿工作？ needs a place, not a job.
- A short answer reuses the question's verb: 你住在成都吗？ → 不，… / 住 / 不住, never 不在. Only a 在 question takes 在 / 不在.
- Confirming something you've heard takes 对 (外婆说你有一只狗？ → 对，…).
- A wrong option must be wrong Chinese, or clearly wrong for the prompt. If natives say it (你好 to an older woman,
  这书, emphatic 菜是有点儿辣), it isn't a distractor. Or make the prompt require the key ("politely, with 您").

**Story facts.** Check every place, time, duration, floor, price, family member, job and map relation in
TIMELINE before writing, and add new facts to it. The Yùlín map is one line from the street: restaurant, school,
movie theater, big supermarket (with the bookstore), hospital; the small supermarket is outside the gate. Note
that X后边是Y fills the spot: never put two places behind the same thing.

**Naturalness.**
- Say it the way a Mainland speaker would, using only what's been taught. When the natural form needs one new
  word, gloss it ({{可以|may}}, {{就行|is fine}}, {{打字|to type}}) rather than keep a stiff line.
- Written numbers (forms, cards, messages) use digits (138 2657 0418). 幺 is for speech only.
- Avoid calques from English: 周末怎么样？, not 你的周末怎么样？ Drinking water is 凉水, not 冷水. Use a comma in 是，也不是.
