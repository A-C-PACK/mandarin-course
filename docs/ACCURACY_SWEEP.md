# Chinese accuracy sweep (A3-C3, 2026-12-07)

Audit 03 found four Chinese errors in C3. Every error from audits 01 and 02 had been fixed, but each audit
found new ones. So this sweep checks whole classes of error across Units 0–2 (and the Unit 3 drafts), not
single lines. The policy it settles is **D72** in PROGRESS.md. The conventions for writers are in
CONTENT_GUIDE §9. Re-run the checks below before each audit and whenever a unit is written.

| Check | How | Re-run with |
|---|---|---|
| Light tone | Every multi-character word the built site shows in ruby (325 pairs, from `dist/**/*.html`) and every word in `qa/out/words_used.json` (330), compared with CC-CEDICT (`data/raw/cedict`) and with 现代汉语词典's light-tone marks (·) | `python3 tools/test_pinyin.py` (pinned readings + compound rule + both engines) |
| Dialogue logic | Every question–answer pair in every dialogue, chat, reading, exercise and test item of 0.1–2.3, u01, u02 (and 3.1–3.3, u03 as drafts) | read; two independent "strict native editor" passes, then mine |
| Story facts | Places, dates, durations, floors, family, jobs and the 2.3 map against `docs/TIMELINE.md` and the other lessons | read |
| Naturalness | Every Chinese line, read as a Mainland editor would; fixes kept inside what's taught | `python3 tools/coverage.py --strict` stays at 0 |

## 1. Light tone

### Policy (D72)
1. **现汉 always-light (· and no tone) → written light, always.** 朋友 péngyou, 东西 dōngxi, 认识 rènshi,
   衣服 yīfu, 时候 shíhou, 先生 xiānsheng, 喜欢 xǐhuan, 漂亮 piàoliang, 地方 dìfang, 意思 yìsi, 客气 kèqi,
   舒服 shūfu, 明白 míngbai, and kinship doubles (妈妈 māma).
2. **Place suffixes are light:** 里 after a noun or 这/那/哪 (房间里 fángjiān li, 家里 jiāli, 这里 zhèli, 那里 nàli,
   哪里 nǎli); 边 and 面 after 上/下/里/外/前/后/左/右 (上边 shàngbian, 前面 qiánmian); 上 after a noun
   (桌子上 zhuōzi shang). Directional complements are light too (进来 jìnlai, 回去 huíqu).
3. **A compound keeps the light syllables of the word inside it:** 朋友 péngyou → 小朋友 xiǎopéngyou,
   男朋友 nánpéngyou, 朋友圈 péngyouquān; 客气 → 不客气 bú kèqi; 关系 → 没关系 méi guānxi. The exceptions are
   where 现汉 restores the tone: 大学生 dàxuéshēng, 中学生 zhōngxuéshēng, 小学生 xiǎoxuéshēng, 留学生 liúxuéshēng
   (学生 alone is xuésheng).
4. **现汉 "usually light" (·, but with a tone mark) that is not a suffix or a compound case keeps its tone**,
   as in the HSK 2026 list and most textbooks: 知道 zhīdào, 生日 shēngrì, 旁边 pángbiān, and the pronouns
   这边 zhèbiān, 那边 nàbiān, 哪边 nǎbiān.
5. **Where CC-CEDICT and 现汉 disagree, 现汉 wins** (家里, 进来, 那边, 豆腐 below). CC-CEDICT stays the
   source for words 现汉 doesn't settle.
6. **Sandhi isn't written** (D5): 哪里 is *nǎli* on the page and said *náli*, because 里 is a third tone underneath.
   The tone box says so.

### Where the site disagreed with a source, and what it shows now

| Word | Site before | CC-CEDICT | 现汉 | Site now | Why |
|---|---|---|---|---|---|
| 这里 | zhèlǐ | zhèlǐ | zhè·li | **zhèli** | Policy 2. Audit 03 E1 |
| 那里 | nàlǐ | nàli | nà·li | **nàli** | Policy 2. Audit 03 E1 |
| 哪里 | nǎli | nǎlǐ | nǎ·li | nǎli | Policy 2 (said náli) |
| 家里 | jiāli | jiālǐ | jiā·li | jiāli | Policy 2, 5 |
| 小朋友 | xiǎopéngyǒu | xiǎopéngyǒu | xiǎopéng·you | **xiǎopéngyou** | Policy 3. Audit 03 E2 |
| 要得 | yào de (要 + 得) | — | 〈方〉yàodé | **yàodé** | One dialect word, not 要 + 得. Audit 03 E3 |
| 进来 | jìnlai | jìnlái | jìn//·lái | jìnlai | Policy 2, 5 |
| 那边 | nàbiān | nàbian | — | nàbiān | Policy 4: same as 这边 zhèbiān (CC-CEDICT gives 这边 a full tone) |
| 麻婆豆腐 | mápó dòufu | …dòufǔ | dòu·fu | mápó dòufu | Policy 1, 5 (Unit 3 draft; pin it in light_tone.tsv when its extra word is committed) |
| 咪咪 (the cat) | Mīmi | mīmī (the sound "meow") | — | Mīmi | A pet name, spoken like a kinship double. Kept |
| 前面, 上面, 下面, 里面, 外面 | (not shown yet) …miàn | …miàn | ·miàn (usually light) | **…mian** | Policy 2. The list had 后面 hòumian beside 前面 qiánmiàn |
| 联系人 | liánxì rén | — | — | **liánxìrén** | One word (GB/T 16159). Audit 03 note |
| 一家人 | yìjiārén | yījiārén | — | **yì jiā rén** | Number + measure + noun (GB/T 16159). Audit 03 note |
| 朋友圈 | péngyou quān | — | — | **péngyouquān** | One word. Policy 3 (Unit 3) |
| 第二, 第一 in ruby | dì │ èr | — | — | **dì- │ èr** | The GB/T hyphen now shows in ruby too (build/zh.mjs `hyphenated`). It was already in the transcripts |

Everything else the site shows (about 300 words) agrees with CC-CEDICT and 现汉, or is a name or number
phrase CC-CEDICT doesn't list. That includes the whole light-tone family checked by hand: 东西, 朋友, 衣服,
先生, 喜欢, 漂亮, 认识, 客气, 便宜, 关系, 觉得, 学生, 多少, 师傅, 名字, 还是, 对不起, 谢谢, kinship doubles,
-子 nouns and -们 pronouns.
The curated HSK list (`data/src/hsk_words.txt`, 1,011 items) was read for the same classes, including words not
shown yet. Only the 里 and 面 rows above changed. 时候, 意思, 舒服, 明白, 地方, 告诉, 休息, 事情, 故事, 眼睛,
耳朵, 头发, 月亮, 聪明, 清楚, 凉快, 丈夫, 爱人, 行李, 认得, 记得 and the directional complements were already light.

### Where it lives
- `data/src/hsk_words.txt` (这里, 那里, 小朋友, the 面 words) and `data/src/extra_words.txt` (要得, 联系人, 一家人,
  朋友圈) → `data/lexicon.json` (rebuilt). Both generators (`build/pinyin.mjs`, `tools/pinyin.py`) read the
  lexicon, and their 里/上 suffix rule already matched the policy, so neither needed a new rule. Their shared cases
  (`tools/tests/pinyin_cases.tsv`) gained 16 light-tone cases.
- `tools/tests/light_tone.tsv` pins every reading this sweep settled, with its reason.
  `tools/test_pinyin.py` fails if the lexicon drifts from it, or if a curated compound drops a light syllable
  of a word inside it (unless 现汉 restores the tone, as listed in `COMPOUND_EXCEPTIONS`).

## 2. Dialogue logic (question → answer)

| Where | Was | Problem | Now |
|---|---|---|---|
| 1.2 listen | 你在哪儿工作？ → 我是医生。 | Doesn't answer "where" | 我在{{医院}}工作，我是医生。 |
| 2.1 more | 你爸爸妈妈也住在成都吗？ → 不在，… | Short answer with the wrong verb | 不，他们在深圳工作。 (whyWrong updated) |
| 2.1 role-play model | 外婆说你有一只狗？ → 是，… | Confirming hearsay takes 对 | {{对}}，我有一只小狗… |
| 1.1 practice, u01 language | 王阿姨/赵阿姨，你好！ as a "wrong" option | 你好 to an older woman is everyday Chinese, so two answers were defensible | The prompt now asks for the polite "you" (您) |
| 2.2 grammar | 这书是张阿姨的 as a "wrong" option | Heard in speech; the whyWrong said so | 这件书是张阿姨的 (wrong measure word) |
| 1.3 build | A staff card that ends with a question to the reader | A card asks nothing | The task is now a WeChat message to a new colleague |
| 2.3 notice, role play | One supermarket outside, with the bookstore | Liú Hào says two, with the bookstore in the big one | 小超市 outside the gate, 大超市 behind the theater with the bookstore; Zhào āyí says 大超市里有一个书店 |

## 3. Story facts

| Fact | Where | Was | Now |
|---|---|---|---|
| 2.3 map | listen, more, notice, role play, AI brief | Theater "in front of the school" with the school behind it, and also "电影院后边是超市"; hospital behind the theater in some places and behind the supermarket in others | One line from the street: restaurant, school, theater (电影院在学校后边), big supermarket (电影院后边是超市), hospital (超市后边是医院). The restaurant is 学校前边. The 是 teaching sentence holds. Written into TIMELINE |
| Taxi to Yùlín | 0.2 listen + role play | "About an hour later" | "About forty minutes later" (TIMELINE: 3:30 → 4:20 with the wait) |
| Tongue twister | 0.1 read question | 十四 is "in the second" twister | In the first |
| Wáng Fāng joins | 1.2 more | Gāo Fēng (a doctor) still at the table when Leah says 我们都在游戏公司工作 | He has gone to another table |
| Zhāng āyí's cats | 2.1 practice | 外婆有两只猫 | 我朋友有两只猫 (Zhāng āyí has one: Mīmi) |
| Laundry | 2.2 more | 这件是我的，那件也是我的。这件不是。 | 这两件是我的，那件不是。 → 啊，那件是我的！ (matches TIMELINE: two Leah's, one hers) |
| Wáng Fāng's form | 1.3 read | 工作：大学生 | 大学：四川大学 |
| Phone numbers in writing | 1.3 build model | 幺三八，二六五七… written in characters | 138 2657 0418 in digits. 幺 stays in speech |
| Gāo Fēng's job | TIMELINE | doctor | doctor at a hospital (1.2) |

## 4. Naturalness

| Where | Was | Now |
|---|---|---|
| 1.1 listen (N1) | 我叫他周明，好吗？ | 我{{可以}}叫他周明吗？ |
| 1.1 more (N2) | 我是老师，你叫我孙老师。 | 我是老师，叫我孙老师{{就行}}。 |
| 1.3 listen (N3) | 名字写中文吗？ | 名字{{用}}中文写吗？ |
| 1.3 practice (N4) | 我住幺零八。 (and the gap) | 我住在幺零八。 |
| 1.2 read (N5) | 我不是英语老师，我是学生！…我们都是学生！ | 我学习英语，会说一点儿英语。…我们{{一起}}学习{{吧}}！ (the question about the "joke" became one about his English) |
| 1.1 read | 是也不是！ | 是，也不是！ |
| 0.2 read | 我用拼音。 / 晚安！张阿姨，再见！ | 我用拼音{{打字}}。 / 张阿姨，晚安！ |
| 0.2 writing model | 胡老师，您好！到了！谢谢！再见！ | 胡老师，您好！{{我到了}}！{{谢谢您}}！再见！ |
| 0.2 listen gloss | {{来\|to}} | {{来\|to come (to)}} |
| 1.3 read | 我有很多问题！ ("I have lots of problems") | 我有很多问题{{想}}问大家！ |
| 2.2 writing model | 衣服在外边 (outside where?) | 衣服在椅子上 |
| 2.3 notice | 有些很小，很有名 | 有些很小，也很有名 |
| u02 chat | 宿舍里有四个人 (four people in it right now) | 我们宿舍有四个人 |
| 2.2 tone box | 这里 zhèlǐ, 那里 nàlǐ, 哪里 (said nálǐ) | zhèli, nàli, nǎli. 里 is light; in 哪里 you hear náli |
| 2.2 spotlight | 几 <<jǐ>> as the sound part of 机 | <<jī>> |
| 1.2 culture | 要得 yào de; "Everyone also speaks Putonghua"; "Wáng Fāng's form lists both" (a lesson early, three items) | yàodé; "Almost everyone in the city…"; "people often list both on a form: 普通话、四川话" |
| 2.1 / 2.2 notice examples | 不在，他们都在美国 in the 有没有 box; 这件是我的 in the location-word box | 我有一个哥哥和一个妹妹 (answers with 有); the location box keeps only lines with a location word |
| 1.3 / 1.2 watch notes, 2.2 word list | 您多大年纪 and 两个老师 unglossed; 欢迎 under "This, that, which" | {{年纪\|age}}, {{两\|two}} glossed; the group is "This, that, which; welcome" (Audit 03 §2 and English notes) |

## 5. Audio to record or re-check (no TTS was run)

Serena word clips QA'd against the old reading (tone check needs re-doing; re-record if the light 里/友 isn't heard):

| Clip | Speaker | Text | Was | Now |
|---|---|---|---|---|
| `135f928d2dc4` | SERENA | 这里 | zhèlǐ | zhèli |
| `bbc91eb0c867` | SERENA | 那里 | nàlǐ | nàli |
| `068362c5b338` | SERENA | 小朋友 | xiǎopéngyǒu | xiǎopéngyou |

New or changed lines (record):

| Clip | Speaker | Text |
|---|---|---|
| `f14c867a1444` | GAO | 我在医院工作，我是医生。李雅，你是老师吗？ |
| `68d83d5246d1` | NARRATOR | 1.2 profile (高峰 … 我们一起学习吧！) |
| `5b05573c707c` | LEAH | 我可以叫他周明吗？ |
| `fcb6f5b86063` | OLDER_M | 你好，你好。我是老师，叫我孙老师就行。 |
| `e479eeb3f0c4` | LEAH | 名字用中文写吗？ |
| `ece08e44b757` | OLDER_M | 我住在幺零八。 |
| `17f536c684c2` | NARRATOR | 1.3 sign-up form (大学：四川大学 … 我有很多问题想问大家！) |
| `ff6cdd58786b` | LEAH | 一点点。我用拼音打字。 |
| `bc265ae5c7dd` | LEAH | 张阿姨，晚安！ |
| `702a0c074644` | LIU | 不，他们在深圳工作。我爸爸是重庆人，我妈妈是成都人。 |
| `fa3e27f11869` | LEAH | 对，我有一只小狗，在我爸爸妈妈家。 |
| `600d8a0960c2` | LEAH | 这两件是我的，那件不是。 |
| `f8e530d7b93f` | ZHANG | 啊，那件是我的！ |
| `55655a41137f` | NARRATOR | 2.2 rental ad (text unchanged; key changed by 联系人 liánxìrén: re-key, no re-record) |
| `612f2cd4ccd1` | LIU | 在那边，学校后边。 |
| `bcbbb69afc0f` | LEAH | 那边，学校前边。 |
| `c7e75887234b` | NARRATOR | 2.3 notice (小区外边有一个小超市，电影院后边有一个大超市 … 医院在大超市后边 … 有些很小，也很有名) |
| `6ab18c45f631` | OLDER_F | 有，大超市里有一个书店。你怎么去？坐车去吗？ |
| `8fa49b6089c6` | OLDER_F | 在大超市后边。 |

## 6. Open in the Unit 3 drafts (for their writer; not changed here)

- **3.1 sign** (read): 三元五一斤 is segmented as 五一 (May Day) and read *sān yuán wǔyī jīn*. Write 三块五一斤 or
  3.5元一斤, or force the break (`三元五{一|yì}斤`). The mixed 元 + spoken 五 is unnatural on a board anyway.
- **3.1** "Before 块, 百 and 千, two is 两": 二百 is standard and common. Say both 二百 and 两百 are fine.
- **3.1 role play** charges eggs 十个十块, but the same seller's board, her listening item and TIMELINE say 十个九块.
- **3.1 culture**: 五块一斤 is about 4.5 yuan a pound, not 2.3.
- **3.1 writing task** addresses Wáng Fāng as "new in the neighborhood", but she grew up in Yùlín (TIMELINE).
- **3.1 writing model**: the English "Bananas are a bit expensive" isn't in the Chinese (香蕉三块五一斤).
- **3.2** "不 + 要 means 'don't!'": 我不要鸡蛋 ("I don't want eggs") is normal, and 3.3 teaches 我不要米饭.
- **3.2 writing**: the checklist asks for 可以…吗/请, but the model has neither.
- **3.3** "not 我不觉得辣": 我不觉得辣 is grammatical and common. "也 never at the start": the real rule is that 也
  follows the subject (我也喜欢, not 也我喜欢).
- **3.3 MC**: 菜是有点儿辣 (emphatic 是) is correct Chinese, so it can't be the wrong option. Use 菜是辣.
- **3.3**: 冷水 for drinking water. Everyday Putonghua says 凉水 (or 冰水).
- **3.3**: 你的周末怎么样？ is calqued from English (→ 周末怎么样？). 她非常会做饭 → 她很会做饭 / 她真会做饭.
- **3.3** gloss "I love food that's a bit spicy" for 我非常喜欢吃辣的. Liú Hào loves spicy food but finds a beef noodle
  有点儿辣. The Moments post says 非常辣 where Leah said 有点儿辣 at dinner.
- **3.1/3.2**: 李雅 is translated "Leah" in direct address. Units 0–2 write "Lǐ Yǎ".

## 7. Words or free phrases: CC-CEDICT entries on the site (D76, Units 0–3)

CC-CEDICT lists many free phrases as entries (喝茶 "to drink tea", 吃鱼 …). The segmenter takes any lexicon entry
as one word, so a phrase was displayed as one pinyin word (*hēchá*). GB/T 16159 writes a free verb + object, an
adjective + noun, a number + measure word, and so on, as separate words (*chī yú, hē chá*). A lexicalized one is
a single word (*shuìjiào, chànggē, pǎobù*).

**Policy.** A CC-CEDICT entry (`src: cedict`) stays one word only if **(a)** it is in the HSK 2026 or HSK 2021
(GF 0025—2021) lists, or **(b)** 现代汉语词典 has it as an entry, separable verb-object entries (chī//fàn) included.
Otherwise a free phrase goes into `FREE_PHRASES` in `tools/lexicon/build_lexicon.py`. It is then left out of the
lexicon, and both generators build it from its parts. Number + measure phrases were already left out (`SKIP_ALWAYS`:
一个, 这次 …). Number words (三十 *sānshí*) and names are words by GB/T.

**Sweep.** I checked every `src: cedict` word that Units 0–3 display (from `qa/out/words_used.json`, 108 words).

| Word | Was | Now | Why |
|---|---|---|---|
| 喝茶 | hēchá | **hē chá** | Free verb + object. Not in HSK 2026 or 2021, not a 现汉 entry. 3.2, u03 and the tone gym (喝 + 茶 is still a 1 + 2 pair) |
| 吃饭 | chīfàn | chīfàn | HSK 2021 level 1; 现汉 chī//fàn |
| 上山 (0.1 rhyme) | shàngshān | shàngshān | 现汉 entry shàng//shān |
| 长大 | zhǎngdà | zhǎngdà | HSK 2021 level 2; 现汉 entry |
| 凉水 | liángshuǐ | liángshuǐ | HSK 2021 level 3; 现汉 entry |
| 上次, 下次 | shàngcì, xiàcì | kept | HSK 2021 level 1 |
| 楼上 | lóushàng | kept | HSK 2021 level 1 |
| 真的 | zhēnde | kept | HSK 2021 level 1 (adverb) |
| 火车站, 菜市场, 简体字, 繁体字 | one word | kept | Lexicalized compound nouns (现汉 / GB/T compound rule) |
| 一点点 | yīdiǎndiǎn | kept | HSK 2021 level 2 (shown *yìdiǎndiǎn*) |
| 三十, 二十, 十二 … | one word | kept | Numbers are written whole (GB/T 16159) |

All the others are plain nouns, verbs or adverbs: 厨房, 客厅, 房租, 拖鞋, 现金, 零钱, 宿舍, 年纪, 国籍, 社区, 居民,
单元, 听力, 阅读, 口语, 写作, 测试, 翻译, 支付, 免费 and so on, plus names and the source titles in culture notes.
Course words from `extra_words.txt` aren't CC-CEDICT. 扫码 *sǎomǎ* and 买单 *mǎidān* are lexicalized there (买单 is a
现汉 entry; 扫码 is the everyday one-word term, too new for 现汉 7th ed.). If an auditor writes *sǎo mǎ*, revisit it.

**Tests.** `tools/tests/pinyin_cases.tsv` has six new shared cases, run by both engines: 我爱喝茶 *ài hē chá*,
我不想喝茶, 吃饭了吗 *Chīfàn*, 不要喝凉水 *liángshuǐ*, 我想吃牛肉面, 上山打老虎.

**Clips.** Only the pinyin in a clip's QA key changes; the audio stays the same.

| Clip | Speaker | Text | Status |
|---|---|---|---|
| `5b47be0c365d` | SERENA (word, tone gym) | 喝茶 | recorded; QA key was for *hēchá*: **re-key** to *hē chá* |
| `185051685a63` | ZHOU | 我不喜欢喝牛奶，我爱喝茶。 | not yet recorded: record with *ài hē chá* (re-key if it was recorded from the old manifest) |
| `18e47e8a6107` | SERENA | 我不喜欢喝牛奶，我爱喝茶。 | same |
| `d2d7c99918ec` | SERENA | 我不想喝茶。 | same |
