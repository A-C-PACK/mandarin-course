# VOICES: the cast and how it was chosen

Every spoken line in the course is cloned from one locked reference clip per voice
(`voices/ref/<VOICE>.wav` + `.json`) with Qwen3-TTS (Base model, voice-clone mode) in the
`qwen-tts-studio` container on this machine (`http://127.0.0.1:8100`). Cloning from a fixed
clip is what keeps each voice the same person across hundreds of lines. Single syllables
and isolated words are the exception: the preset **Serena**, which Austin chose by ear for
Sixty Radicals, reads them in a carrier sentence and the item is cut out (the method of
Sixty Radicals and the Mandarin Tone Trainer).

**Austin may override any choice.** Listening page: `voices/auditions/index.html` (one
self-contained file, all clips inlined). To recast: add candidates to `voices/cast.json`,
`tools/voices.py audition WHO`, `report WHO`, `lock WHO CAND`, then
`tools/audio.py --redo WHO`.

All Python here runs on the Spanish course's venv, read-only (Decision D9):
`PY=~/projects/curso-espanol/.venv/bin/python`. pypinyin comes from this project's
`.venv-audio` (git-ignored), which `tools/analysis.py` adds to the path.

## The cast

| Voice | Plays | Locked | Source | Median F0 | Slow rate |
|---|---|---|---|---|---|
| LEAH | Leah Carter 李雅 (27), model answers, fluent Putonghua (D4) | P1 | preset vivian + "用自然、友好的语气说话" | 230 Hz | 0.75 |
| CHEN | 陈静 Chén Jìng (29), game designer from Hangzhou | D4 | designed (ZH), seed 444 | 222 Hz | 0.75 |
| ZHANG | 张阿姨 Zhāng āyí (67), retired teacher, landlady | D3 | designed (EN), seed 333 | 220 Hz | 0.80 |
| LIU | 刘浩 Liú Hào (20), CS student, her grandson | D1 | designed (ZH), seed 141 | 114 Hz | 0.80 |
| ZHOU | 周明 Zhōu Míng (45), Leah's manager | P1 | preset uncle_fu + "用沉稳、干练的经理的语气说话" | 108 Hz | 0.85 |
| MA | 马师傅 Mǎ shīfu (58), noodle-shop owner | D2 | designed (ZH), seed 262 | 118 Hz | 0.85 |
| HUANG | 黄医生 Dr. Huáng (52), clinic doctor | D1 | designed (ZH), seed 171 | 164 Hz | 0.85 |
| NARRATOR | instructions, reading texts, announcements | F1 | preset serena + "用平稳、清晰的播音语气朗读" | 218 Hz | 0.80 |
| VARIOUS_F | shop assistant, waitress, receptionist, pharmacist (25–45) | D2 | designed (ZH), seed 292 | 219 Hz | 0.75 |
| VARIOUS_M | ticket clerk, taxi driver, police officer, waiter (35–55) | D2 | designed (ZH), seed 296 | 118 Hz | 0.80 |
| OLDER_F | Hú lǎoshī 胡老师 (~50), Zhào āyí 赵阿姨 (60): older women (50–65); recast A1-C8 | D3 | designed (EN), seed 533 | 186 Hz | 0.85 |
| OLDER_M | Sūn lǎoshī 孙老师 (~60): older men (55–70); recast A1-C8 | D3 | designed (EN), seed 633 | 102 Hz | 0.85 |
| YOUNG_F | Wáng Fāng 王芳 (20), Jīn Mǐn 金敏: young women (18–24); recast A1-C8 | D8 | designed (ZH), seed 788 | 299 Hz | 0.75 |
| GAO | 高峰 Gāo Fēng (mid-30s), doctor from Chongqing; recast A1-C8 | P1 | preset dylan + "用平和、友好的语气说话" | 158 Hz | 0.75 |
| DAWEI | 大卫 Dàwèi (35), British teacher (native-sounding: see below); recast A1-C8 | P2 | preset aiden + "用友好、自然的语气说中文" | 168 Hz | 0.75 |
| WULIN | 吴琳 Wú Lín (25), the studio's admin assistant, recurring colleague; recast A3-C8 | D4 | designed (EN), seed 944 | 206 Hz | 0.75 |
| SERENA | single syllables and isolated words (character cards, tone drills, tone gym) | — | preset serena, carrier sentence, not cloned (Austin's pick) | — | 0.80 |

Descriptions and reference lines are in `voices/cast.json`; the full measurements in
`voices/auditions/report.json`; the reasons in `voices/choices.json` (the listening page
reads them from there). **Doubling:** as in published course audio, the minor-role voices
(the two VARIOUS voices and, since the A1-C8 recast, OLDER_F, OLDER_M and YOUNG_F) play every minor
role of their sex and age band; GAO and DAWEI belong to one character each; main characters never
double. A character keeps one voice for the whole course. The narrator and Serena
are the same preset on purpose: one "teacher" voice for everything outside the story.

**Two exceptions (D70).** (1) The word card **什么** is read by NARRATOR (cloned from its
Serena reference, so the same preset and timbre) in Serena's carrier 这个词读作：什么。: in about 150
takes Serena herself always let the pitch rise through 么, as in a question, and failed the
two-syllable tone check; NARRATOR said it as a statement on 6 of 12 seeds (`audio/pronounce.json`
"carriers" → `"clone": "NARRATOR"`). (2) The tone drills 妈、麻、马、骂 (LEAH, OLDER_F) are joined from
four single-syllable takes in that voice, each recorded and checked like a syllable card
(`tools/tone_drill.py --joined`), with 0.45 s pauses.

**Distinctness** (`tools/voices.py distinct`, `voices/auditions/distinct.json`): centered
speaker similarity between every pair of locked voices is ≤ 0.44 (Liú Hào ~ minor male),
against 0.6–0.85 for a voice's own clones. The closest pairs: LIU~VARIOUS_M 0.44,
LEAH~NARRATOR 0.40, CHEN~ZHANG 0.37, HUANG~ZHANG 0.35, MA~ZHOU 0.35;
NARRATOR~SERENA 0.57 is the intended same preset. Sexes and age bands are distinct: four
women 20s–60s at 164–230 Hz, three men at 108–118 Hz told apart by timbre and pace
(Zhōu Míng slow and calm at 3.8 syll/s, Mǎ shīfu hearty, Liú Hào steady and young).

## Process (RUBRIC criterion 8)

1. **Describe each role** (sex, age, origin, temperament; expected pitch band) and write
   one in-character reference line (`voices/cast.json`).
2. **3–5 candidates per role** (38 in all): Qwen's five Chinese presets where they fit
   (vivian, serena, uncle_fu, dylan, eric) and VoiceDesign voices from Chinese descriptions
   with fixed seeds, plus one English description per role where drift was a risk (the
   Spanish course found English descriptions drift toward an American accent).
3. **Same lines for everyone** (`tools/voices.py audition`): the reference line made by the
   candidate, then four common test lines **cloned from that reference**, as every course
   line will be: a greeting (你好！好久不见，最近怎么样？), a question (请问，去地铁站怎么走？离这儿远不远？),
   a long sentence with particles (…去了一家新开的面馆，味道还不错，就是人太多了，等了快半个小时呢。)
   and tricky tones and polyphones (我觉得他还没睡觉。这不是一个人的问题，我们还得再等一会儿。:
   觉得, 还 hái, 睡觉 jiào, 不是 bú shì, 一个 yí ge, 得 děi, 一会儿). Line 3 is cloned twice more
   with other seeds.
4. **Machine checks** (`tools/voices.py report`, `speaker`, `sex`). I can't hear, so these
   are all I had:
   - **Transcript in pinyin**: Whisper large-v3-turbo (zh, prompted for simplified
     characters) → pypinyin, compared with the script's pinyin, toneless and toned.
     Whisper writing 买 for 卖 lowers the toned score; it can't show which reading of 还 or
     觉 was used, because it writes the same character either way.
   - **Accent drift proxy**: Whisper's language probability for Mandarin (vs. Cantonese,
     English, Japanese) on the reference, and its mean log-probability (confidence). The
     Mandarin equivalent of the Spanish course's American drift did show up: Leah D1's
     reference scored only 0.68 Mandarin and 0.29 English; Chén Jìng D1 0.80; Leah D3
     (English description) 0.90. Dialect drift too: preset **eric** speaks
     Sichuan-accented Mandarin (n/l merger, 怎→这), toned match as low as 0.43, rejected
     for Liú Hào twice even when told "标准普通话".
   - **Pitch** (median F0, share of frames below 165 Hz) against the role's band; spread in
     semitones across the four lines and across three seeds.
   - **Sex from the speaker embedding**: the Base model's x-vector compared with the mean
     of the male and female presets (> 0 male). Pitch alone was misleading: the first round
     of young and older men, given shouted reference lines, cloned at 230–350 Hz, which
     looks female, while the embedding said male; and a "老奶奶" design came out as a man
     (+0.023) at 103 Hz.
   - **Same speaker** across takes: centered x-vector similarity of every test take to its
     reference (normalised, minus the mean of all 38 references; raw cosines are 0.95–0.99
     for any two voices and useless). Own clones 0.47–0.85; different cast voices ≤ 0.45.
   - Rate (syllables/s) and duration.
   - Tried and dropped: a per-syllable tone-agreement score on running speech (Whisper word
     times + pitch slope). Repeats of the same line by the same voice ranged 0.46–0.64, so
     it couldn't rank voices.
5. **Re-audition** where the numbers said the line was the problem: Zhāng āyí, Liú Hào and
   Mǎ shīfu were re-recorded on calmer reference lines with sex-explicit descriptions, and
   Chén Jìng got a fifth candidate (D4).
6. **Stability test** for the locked voices (`tools/voices.py stability`,
   `voices/auditions/stability.json`): six varied lines (one word 好。, an exclamation,
   numbers, a hesitation with 嗯……, a 35-syllable direction, a short calm line) through the
   production checks on one seed. 54 of 60 passed first time; the 6 flags are short
   exclamations or one-word lines (Chén Jìng's 好 heard as 哈 and Dr. Huáng's 好 low at 137 Hz; Liú Hào's 真的吗？太好了！ at
   182 Hz; Zhōu Míng and the minor male rising on 一共是三百四十五块). In production those
   are simply re-recorded with another seed.

**Gaps a human ear should close:** accent and naturalness can't be verified by machine;
Dr. Huáng's low voice has a near-neutral sex score (−0.004) and should be checked to read
as a woman; Zhāng āyí's voice is the one designed from an English description; the minor
male voice once said 你好 where the script has 您好 (or Whisper heard it so); Serena read
还 on its own as huán on 3 of 4 seeds until a stand-in (孩) was used.

## Candidates and judgments

Columns: F0 = median of the four cloned test lines (Hz); sex = speaker-embedding score
(> 0 male); lines/seeds = pitch spread in semitones across the four test lines and
across three seeds of line 3; rate = syllables/s; toned = mean toned-pinyin match over all
six takes; zh ref = Whisper's Mandarin probability on the reference; conf. = Whisper's
mean log-probability on the reference (higher is more certain); same = lowest same-speaker
similarity of a take to its reference.

### LEAH: Leah Carter 李雅 (F, 27; band 180–260 Hz) — P1 chosen

Reference line: 你好，我叫李雅，是美国人。我在成都工作，现在每天都学一点儿中文。请多关照！

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **P1** | preset vivian | 230 | -0.018 | 3.7 / 0.6 | 4.62 | 1.000 | 0.998 | -0.06 | 0.79 | Chosen. |
| D1 | design ZH, seed 101 | 288 | -0.020 | 3.1 / 0.3 | 4.71 | 0.988 | 0.681 | -0.19 | 0.74 | Rejected: accent drift. Whisper gave its reference only 0.68 Mandarin and 0.29 English, misheard 这儿 as 赵, and pitch (288 Hz) is above the band. |
| D2 | design ZH, seed 202 | 256 | -0.016 | 3.2 / 0.9 | 4.32 | 1.000 | 0.997 | -0.13 | 0.73 | Runner-up: clean (toned 1.000, zh 0.997), a little higher (256 Hz) and less confident (−0.13). Also the closest designed voice to Chén Jìng D4 (0.45 similarity). |
| D3 | design EN, seed 303 | 258 | -0.014 | 4.1 / 0.9 | 4.41 | 1.000 | 0.904 | -0.19 | 0.67 | Rejected: designed from an English description; Mandarin probability of the reference 0.90 (drift sign). |

### CHEN: 陈静 Chén Jìng (F, 29; band 180–270 Hz) — D4 chosen

Reference line: 李雅，你今天怎么这么早？走吧，我们先去楼下买杯咖啡，然后再开会。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D4** | design ZH, seed 444 | 222 | -0.015 | 1.6 / 0.9 | 4.78 | 0.995 | 0.998 | -0.10 | 0.69 | Chosen. |
| D1 | design ZH, seed 111 | 288 | -0.019 | 3.9 / 2.5 | 4.87 | 1.000 | 0.800 | -0.20 | 0.75 | Rejected: Mandarin probability 0.80 on the reference (drift), 288 Hz. |
| D2 | design ZH, seed 222 | 257 | -0.016 | 5.1 / 1.1 | 4.75 | 1.000 | 0.980 | -0.17 | 0.71 | Usable (257 Hz, toned 1.000), but Mandarin probability 0.98 on the reference, pitch swings 5.1 st between lines, and it sounds like the minor-female voice (similarity 0.51). |
| D3 | design EN, seed 333 | 284 | -0.017 | 3.6 / 0.6 | 4.73 | 1.000 | 0.969 | -0.34 | 0.71 | Rejected: English description, reference zh 0.97 and the least confident Whisper score (−0.34); 284 Hz. |
| P1 | preset vivian | 294 | -0.023 | 3.7 / 1.3 | 4.59 | 1.000 | 0.999 | -0.12 | 0.80 | Strong (vivian), but vivian is Leah's voice. |

### ZHANG: 张阿姨 Zhāng āyí (F, 67; band 150–225 Hz) — D3 chosen

Reference line: 小李，你回来了？外面冷不冷？快进来坐吧，我刚包了饺子，你也尝尝。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D3** | design EN, seed 333 | 220 | -0.011 | 2.9 / 2.1 | 4.47 | 1.000 | 0.998 | -0.20 | 0.70 | Chosen. Designed from an English description, but no drift signs (zh 0.998, toned 1.000). |
| D1 | design ZH, seed 131 | 178 | -0.005 | 2.3 / 2.4 | 3.95 | 1.000 | 0.999 | -0.20 | 0.75 | Runner-up: lower (178 Hz), warm, but the speaker-embedding sex score is neutral (−0.005), so it may read as male; seeds vary 2.4 st. |
| D2 | design ZH, seed 232 | 106 | +0.023 | 6.0 / 6.4 | 3.56 | 1.000 | 0.998 | -0.16 | 0.47 | Rejected: came out as a man (106 Hz, sex score +0.023) despite '女声' in the description; least stable (6.0 st). |
| D4 | design ZH, seed 434 | 172 | -0.000 | 2.5 / 3.3 | 4.21 | 1.000 | 0.999 | -0.08 | 0.59 | Rejected: sex score 0.000 (ambiguous), least steady clone similarity (0.59). |

### LIU: 刘浩 Liú Hào (M, 20; band 105–175 Hz) — D1 chosen

Reference line: 外婆，我回来了。今天课特别多，有点儿累。晚上吃什么？我都饿了。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D1** | design ZH, seed 141 | 114 | +0.023 | 0.6 / 0.5 | 4.51 | 1.000 | 0.998 | -0.17 | 0.71 | Chosen. |
| D2 | design ZH, seed 242 | 102 | +0.034 | 1.8 / 1.8 | 3.66 | 1.000 | 0.998 | -0.18 | 0.75 | Good (102 Hz) but slow (3.7 syll/s) for a 20-year-old and sounds older. |
| D3 | design EN, seed 343 | 100 | +0.030 | 1.6 / 1.5 | 4.62 | 1.000 | 0.998 | -0.18 | 0.72 | English description; 100 Hz and very close to Zhōu Míng D1 (0.64): too old-sounding. |
| P1 | preset dylan | 179 | +0.021 | 3.6 / 2.3 | 4.67 | 1.000 | 0.998 | -0.12 | 0.70 | Preset dylan: young but drifts up when cloned (144→179 Hz), 3.6 st across lines; Beijing colouring. |
| P2 | preset eric | 126 | +0.024 | 2.8 / 1.0 | 3.97 | 0.872 | 0.998 | -0.38 | 0.63 | Rejected: preset eric speaks Sichuan-accented Mandarin (Whisper heard 你这儿 for 离这儿, 抵贴 for 地铁; toned match down to 0.43). |

### ZHOU: 周明 Zhōu Míng (M, 45; band 90–150 Hz) — P1 chosen

Reference line: 大家好，我们开始开会吧。这个项目下个月就要上线了，时间比较紧，有问题随时找我。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **P1** | preset uncle_fu | 108 | +0.028 | 4.1 / 2.6 | 3.82 | 1.000 | 0.999 | -0.07 | 0.70 | Chosen. Described by Qwen as a seasoned man, a little older than 45. |
| D1 | design ZH, seed 151 | 102 | +0.028 | 5.7 / 1.8 | 5.22 | 1.000 | 0.998 | -0.09 | 0.66 | Fast (5.2 syll/s) with 5.7 st swings between lines; very close to Liú Hào D3. |
| D2 | design ZH, seed 252 | 88 | +0.033 | 2.9 / 0.0 | 4.75 | 1.000 | 0.999 | -0.09 | 0.77 | Very deep (88 Hz, below the band); sounds older than 45. |

### MA: 马师傅 Mǎ shīfu (M, 58; band 80–140 Hz) — D2 chosen

Reference line: 来了！您要一碗牛肉面，是吧？要细的还是宽的？辣椒多放点儿吗？好，马上就好。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D2** | design ZH, seed 262 | 118 | +0.026 | 5.0 / 2.8 | 3.98 | 1.000 | 0.999 | -0.20 | 0.69 | Chosen. Pitch varies 5.0 st between lines (lively delivery); the pipeline's drift check catches outliers. |
| D1 | design ZH, seed 161 | 180 | +0.018 | 4.7 / 6.8 | 5.12 | 1.000 | 0.998 | -0.18 | 0.68 | Rejected: 180 Hz and 6.8 st between seeds (unstable). |
| D3 | design EN, seed 363 | 185 | +0.015 | 3.2 / 1.8 | 4.12 | 1.000 | 0.999 | -0.20 | 0.78 | English description, 185 Hz: too high for a 58-year-old. |
| P1 | preset uncle_fu | 170 | +0.016 | 3.0 / 5.8 | 3.87 | 1.000 | 0.999 | -0.26 | 0.63 | Preset uncle_fu, 170 Hz on this line, 5.8 st between seeds; and uncle_fu is Zhōu Míng. |

### HUANG: 黄医生 Dr. Huáng (F, 52; band 155–230 Hz) — D1 chosen

Reference line: 你好，请坐。哪里不舒服？发烧几天了？先量一下体温，别担心，问题不大。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D1** | design ZH, seed 171 | 164 | -0.004 | 1.5 / 0.9 | 4.2 | 1.000 | 0.999 | -0.06 | 0.83 | Chosen. A low woman's voice; its embedding sex score is near neutral (−0.004), so it needs a human ear to confirm she reads as a woman. |
| D2 | design ZH, seed 272 | 169 | -0.004 | 1.0 / 0.7 | 4.53 | 1.000 | 0.998 | -0.15 | 0.71 | Similar (169 Hz), less confident (−0.15) and close to Zhāng D4. |
| D3 | design EN, seed 373 | 202 | -0.008 | 1.4 / 0.6 | 3.86 | 1.000 | 0.998 | -0.11 | 0.74 | English description, 202 Hz; sounds like the minor-female voice (0.54). |

### NARRATOR: Narrator (F or M, 35; band 85–260 Hz) — F1 chosen

Reference line: 第一课。请听对话，然后回答问题。李雅刚到成都，今天她要去看新的公寓。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **F1** | preset serena | 218 | -0.016 | 1.5 / 1.1 | 4.3 | 1.000 | 0.998 | -0.16 | 0.74 | Chosen. |
| F2 | design ZH, seed 181 | 227 | -0.012 | 1.5 / 1.2 | 3.61 | 0.956 | 0.998 | -0.30 | 0.65 | Rejected: added words that aren't in the script (t1 came back with 我希望你能够帮我) and the reference was the least confident (−0.30). |
| M1 | design ZH, seed 282 | 125 | +0.025 | 2.9 / 1.1 | 3.71 | 1.000 | 0.999 | -0.29 | 0.60 | A good slow male narrator (125 Hz, 3.7 syll/s), but the least stable clone (0.60 similarity) and the cast already has four men. |
| M2 | design ZH, seed 383 | 167 | +0.019 | 3.2 / 5.2 | 4.13 | 1.000 | 0.998 | -0.12 | 0.78 | Rejected: 5.2 st between seeds. |

### VARIOUS_F: Minor roles, female (F, 35; band 175–260 Hz) — D2 chosen

Reference line: 您好，欢迎光临！请问您需要点儿什么？这件衣服现在打八折。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D2** | design ZH, seed 292 | 219 | -0.013 | 2.0 / 1.5 | 4.59 | 1.000 | 0.996 | -0.17 | 0.69 | Chosen. |
| D1 | design ZH, seed 191 | 212 | -0.009 | 2.7 / 1.5 | 5.16 | 1.000 | 0.996 | -0.18 | 0.72 | Fast (5.2 syll/s) for A1–A2 listening. |
| P1 | preset vivian | 236 | -0.019 | 1.0 / 1.0 | 3.83 | 0.985 | 0.998 | -0.09 | 0.77 | Preset vivian is Leah; it also carried 您 from its reference into a test line (said 您好 for 你好). |

### VARIOUS_M: Minor roles, male (M, 45; band 90–155 Hz) — D2 chosen

Reference line: 您好，请出示一下您的护照。您要去哪儿？请往这边走。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D2** | design ZH, seed 296 | 118 | +0.029 | 2.7 / 1.0 | 4.37 | 1.000 | 0.997 | -0.20 | 0.79 | Chosen. |
| D1 | design ZH, seed 195 | 132 | +0.029 | 4.5 / 2.2 | 5.16 | 1.000 | 0.998 | -0.15 | 0.81 | Fast (5.2 syll/s), swings 4.5 st. |
| P1 | preset dylan | 158 | +0.023 | 3.3 / 2.1 | 4.53 | 0.985 | 0.999 | -0.15 | 0.78 | Preset dylan: 158 Hz (above the band) and carried 您 from its reference into a test line. |


## Recast after AUDIT 01 (A1-C8, 2026-12-07): five new minor-role voices

The first audit found VARIOUS_F (auditioned for 25–45) and VARIOUS_M (35–55) voicing named, recurring
characters outside those ranges (Hú lǎoshī ~50, Zhào āyí 60, Sūn lǎoshī ~60, Wáng Fāng 20), the
recurring Gāo Fēng, an Englishman voiced as a native, and 1.2's "four people introduce themselves"
spoken by only two voices. Five roles were auditioned the same way as above (same four test lines,
same measurements, plus the speaker similarity of each candidate's reference to every locked voice,
quoted in the judgments). **Not yet heard by Austin.** Assignment (content speaker ids, docs/TIMELINE.md):

| Voice | Characters |
|---|---|
| OLDER_F | 胡老师 Hú lǎoshī (0.1 voice lesson, role play), 赵阿姨 Zhào āyí (1.1) |
| OLDER_M | 孙老师 Sūn lǎoshī (1.1, 1.3) |
| YOUNG_F | 王芳 Wáng Fāng (1.2, 2.x), 金敏 Jīn Mǐn (1.2) |
| GAO | 高峰 Gāo Fēng (1.2, u01, 2.x) |
| DAWEI | 大卫 Dàwèi (1.2) |
| VARIOUS_F (unchanged) | Lín Yuè 28, Qián Lì 38, receptionist, woman in line, Yáng Jié (Wú Lín 25 moved to WULIN after Audit 03) |
| VARIOUS_M (unchanged) | taxi driver ~50, Sòng Tāo 40, Hé Liàng 30 (5 years under the band), Yáng Lěi |

1.2's four speakers are now four voices: Jīn Mǐn YOUNG_F, Dàwèi DAWEI, Qián Lì VARIOUS_F, Sòng Tāo VARIOUS_M.

**Dàwèi can't sound foreign with this TTS.** All four candidates and 8 extra probes (presets ryan and aiden
with `language` english/auto, two English descriptions asking for an obvious British accent, with
`language` english and chinese) came out native: Mandarin probability 0.998–0.999 and exact transcripts;
only aiden + auto showed a trace (0.918 Mandarin / 0.068 English), which a cloned line doesn't keep (this
matches the earlier Qwen accent experiments: an accent needs fine-tuning, e.g. on L2-ARCTIC). DAWEI is
therefore the most distinct male voice, and the content-side fix is proposed in PROGRESS.md (Dàwèi as a
long-time Chengdu resident whose Chinese is fluent).

**Distinctness after the recast** (`voices/auditions/distinct.json`): three new pairs are above the
original cast's 0.44: LIU~OLDER_M 0.538, HUANG~OLDER_F 0.535, OLDER_M~VARIOUS_M 0.503. Every in-band
older-male design was ≥ 0.50 from some cast man (designed male voices cluster), and the older-woman
candidates under 0.45 were all 260 Hz, too high for 50–60. None of these pairs share a scene so far.

**Stability** (six varied lines, production checks): 27 of 30 passed first time; the flags were
Sūn lǎoshī's 一共是三百四十五块 (transcript) and Gāo Fēng's 一共是… and 嗯……我想想 (pitch: dylan's lively
delivery). In production those are re-recorded on another seed.

**Slow playback** (audio/tempo.json, same rule as above): OLDER_F 0.85 (3.55 syll/s), OLDER_M 0.85
(4.23), YOUNG_F 0.75 (4.62), GAO 0.75 (4.77), DAWEI 0.75 (4.58).

### OLDER_F: Minor roles, older woman: Hú lǎoshī, Zhào āyí (F, 57; band 160–225 Hz) — D3 chosen

Reference line: 好，我们再来一遍。别着急，慢慢说，说错了也没关系，多练几次就好了。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D3** | design EN, seed 533 | 186 | -0.005 | 1.0 / 0.9 | 3.55 | 1.000 | 0.997 | -0.10 | 0.674 | Chosen. |
| D1 | design ZH, seed 511 | 204 | -0.009 | 1.6 / 2.0 | 4.01 | 1.000 | 0.998 | -0.06 | 0.597 | Runner-up: 204 Hz, the most confident reference (−0.06), but it sounds like the minor-female voice (0.61) and its clones are the least steady (same-speaker min 0.60). |
| D2 | design ZH, seed 522 | 178 | -0.004 | 3.0 / 2.2 | 3.57 | 1.000 | 0.998 | -0.06 | 0.735 | 178 Hz and warm, but a near-neutral sex score (−0.004, like Dr. Huáng) and close to Dr. Huáng (0.53); 3.0 st across lines. |
| D4 | design ZH, seed 544 | 238 | -0.009 | 2.4 / 2.2 | 4.78 | 1.000 | 0.996 | -0.15 | 0.662 | 238 Hz, above the band, fast (4.8 syll/s), and close to the minor-female voice (0.60): sounds younger than 50. |
| D5 | design ZH, seed 555 | 262 | -0.018 | 2.0 / 2.1 | 4.28 | 1.000 | 0.992 | -0.14 | 0.693 | The most distinct (max similarity 0.40) but 262 Hz, well above the band for a woman of 50-60. |
| D6 | design EN, seed 566 | 260 | -0.015 | 1.3 / 1.1 | 4.6 | 1.000 | 0.990 | -0.15 | 0.693 | 260 Hz, above the band, and close to the minor-female voice (0.56). |

Why D3: In band at 186 Hz for a woman of 50-60, the steadiest of the six (1.0 st across lines, 0.9 across seeds), slow and unhurried (3.55 syll/s, right for a teacher's voice lesson), every test line read exactly, Mandarin 0.997. Its closest cast voice is Dr. Huáng (centered similarity 0.535, above the 0.44 of the original cast); she is lower (164 Hz) and faster (4.2 syll/s) and doesn't appear until a later unit, and no candidate in band was more distinct. Designed from an English description, with no drift signs.

### OLDER_M: Minor roles, older man: Sūn lǎoshī (M, 62; band 80–140 Hz) — D3 chosen

Reference line: 你好，新搬来的吧？以后咱们就是邻居了，有什么不明白的，随时来问我。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D3** | design EN, seed 633 | 102 | +0.030 | 1.2 / 1.6 | 4.23 | 1.000 | 0.997 | -0.15 | 0.794 | Chosen. |
| D1 | design ZH, seed 611 | 100 | +0.029 | 4.6 / 0.2 | 3.93 | 1.000 | 0.997 | -0.21 | 0.762 | 100 Hz but 4.6 st across lines and the closest to Mǎ shīfu (0.65), a man of the same age. |
| D2 | design ZH, seed 622 | 98 | +0.030 | 2.4 / 1.9 | 3.57 | 1.000 | 0.998 | -0.23 | 0.76 | Slow (3.6 syll/s), close to the minor-male voice, Zhōu Míng and Mǎ shīfu (0.52-0.54). |
| D4 | design ZH, seed 644 | 100 | +0.026 | 3.2 / 1.3 | 4.18 | 1.000 | 0.998 | -0.19 | 0.713 | Good (100 Hz, 3.2 st) but the closest of all to Liú Hào (0.65). |
| D5 | design ZH, seed 655 | 131 | +0.027 | 6.1 / 1.1 | 4.02 | 1.000 | 0.996 | -0.16 | 0.79 | Lighter (131 Hz) as described, but 6.1 st across lines and close to Mǎ shīfu (0.60). |
| D6 | design EN, seed 666 | 86 | +0.033 | 1.2 / 0.8 | 4.13 | 1.000 | 0.997 | -0.15 | 0.827 | Steady and deep (86 Hz, below the band), very close to the minor-male voice (0.65). |

Why D3: 102 Hz, the steadiest (1.2 st across lines), the most confident reference (−0.15) and the steadiest clones (same-speaker min 0.79), toned pinyin 1.000. Designed from an English description, no drift signs. Every older-male design sits near another man in the cast (designed male voices cluster); D3's closest is Liú Hào (0.538), who isn't on stage with Sūn lǎoshī, then the minor-male voice (0.503).

### YOUNG_F: Minor roles, young woman: Wáng Fāng, Jīn Mǐn (F, 20; band 200–300 Hz) — D8 chosen

Reference line: 我是成都人，在四川大学读书，学的是英语。平时喜欢看电影，也喜欢跟朋友聊天。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **D8** | design ZH, seed 788 | 299 | -0.018 | 1.3 / 1.2 | 4.62 | 1.000 | 0.972 | -0.16 | 0.625 | Chosen. |
| D5 | design ZH, seed 755 | 237 | -0.018 | 1.3 / 1.8 | 4.77 | 1.000 | 0.998 | -0.13 | 0.705 | Runner-up: clean (237 Hz, Mandarin 0.998), but close to Leah (0.455), who is in the same dialogue, and fast (4.8 syll/s). |
| D6 | design ZH, seed 766 | 240 | -0.015 | 1.9 / 0.3 | 4.09 | 1.000 | 0.996 | -0.13 | 0.459 | 240 Hz, steady across seeds, but its clones wander (same-speaker min 0.46) and it is close to Chén Jìng (0.53). |
| D7 | design EN, seed 777 | 272 | -0.016 | 2.4 / 0.9 | 4.63 | 1.000 | 0.975 | -0.13 | 0.644 | 272 Hz, English description, close to Chén Jìng (0.50). |

Round 1: Round 1 (D1-D4, line 你好！我是大学生…加个微信吧…): all four drifted (Mandarin probability on the reference 0.42-0.93; D4 0.42 Mandarin / 0.51 English) and three were at 314-334 Hz, above the band; kept in voices/auditions/YOUNG_F_R1.

Why D8: Second round (calmer reference line). 299 Hz, the top of the band for a 20-year-old, steady (1.3 st across lines, 1.2 across seeds), every test line read exactly, and the most distinct from every cast woman (max 0.44, to the minor-female voice; Leah 0.29, important because Wáng Fāng talks with Leah in 1.2). Mandarin probability 0.972 on the reference is a little below the others (0.996+), but its cloned test line scores 0.995 and its transcript is exact.

### WULIN: 吴琳 Wú Lín (F, 25; band 180–280 Hz) — D4 chosen (Audit 03, A3-C8)

Audit 03 found Wú Lín, a recurring colleague (1.3), on the minor-female voice with five minor roles. She
now has her own voice. Reference line: 李雅，你好！我是行政部的吴琳。你的工卡我来办，先帮我填一下这张表，好吗？

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | closest cast voices | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **D4** | design EN, seed 944 | 206 | -0.013 | 1.7 / 0.4 | 4.97 | 1.000 | 0.995 | -0.22 | 0.682 | CHEN 0.40, YOUNG_F 0.40, VARIOUS_F 0.34, LEAH 0.22 | Chosen. |
| D1 | design ZH, seed 911 | 269 | -0.017 | 1.5 / 1.8 | 4.86 | 1.000 | 0.989 | -0.27 | 0.678 | YOUNG_F 0.54, ZHANG 0.47, CHEN 0.42 | Sounds like Wáng Fāng's voice. |
| D2 | design ZH, seed 922 | 188 | -0.009 | 1.0 / 3.1 | 4.17 | 1.000 | 0.998 | -0.14 | 0.774 | OLDER_F 0.57, ZHANG 0.54, HUANG 0.51 | Husky and the most unlike Chén Jìng and Leah (0.27, 0.17), but close to the three older women: sounds older than 25. |
| D3 | design ZH, seed 933 | 344 | -0.024 | 2.6 / 1.0 | 4.23 | 1.000 | 0.999 | -0.23 | 0.874 | YOUNG_F 0.57, SERENA 0.51 | 344 Hz, above the band. |

Why D4: the only candidate below the original cast's 0.44 against every voice (closest Chén Jìng and
YOUNG_F at 0.40; she shares 1.3 with Leah, 0.22), in band, the steadiest across seeds, quick and
efficient as described; designed from an English description with no drift sign (Mandarin 0.995 on the
reference, 0.998 on a cloned line). Her 9 lines in 1.3 are re-recorded in this voice.

### GAO: 高峰 Gāo Fēng (M, mid-30s; band 95–165 Hz) — P1 chosen

Reference line: 我是重庆人，在成都当医生。平时工作比较忙，周末有空就来这儿练练英语。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **P1** | preset dylan | 158 | +0.026 | 6.7 / 1.2 | 4.77 | 1.000 | 0.998 | -0.07 | 0.588 | Chosen. |
| D5 | design ZH, seed 855 | 100 | +0.027 | 3.5 / 1.2 | 4.03 | 1.000 | 0.999 | -0.13 | 0.662 | 100 Hz, sounds older; close to Zhōu Míng (0.59). |
| D6 | design ZH, seed 866 | 130 | +0.027 | 5.8 / 0.9 | 4.76 | 1.000 | 0.998 | -0.07 | 0.654 | Runner-up: 130 Hz, steady across seeds, but 5.8 st across lines and close to the minor-male voice (0.48), who plays Sòng Tāo in the same lesson. |
| D7 | design EN, seed 877 | 125 | +0.028 | 4.2 / 2.6 | 4.85 | 1.000 | 0.995 | -0.07 | 0.638 | 125 Hz, English description, very close to the minor-male voice (0.61). |

Round 1: Round 1 (D1-D3 + dylan, line 你好！第一次来吧？…): D1 182 Hz and D2 212 Hz (above the band, the exclamations pushed them up), D3 5.0 st across lines; kept in voices/auditions/GAO_R1.

Why P1: Second round (calmer reference line). Preset dylan: in band at 158 Hz for a man in his thirties, the most confident reference (−0.07), toned 1.000, Mandarin 0.998, and the most distinct from every cast man (max 0.40, to Dàwèi; Zhōu Míng 0.33). Its pitch moves a lot between lines (6.7 st, a lively delivery); the production pitch-drift check re-records outliers. Qwen describes dylan as a young Beijing man; Gāo Fēng speaks standard Putonghua to the learners, so that fits better than a Chongqing accent would.

### DAWEI: 大卫 Dàwèi, British, fluent foreign speaker (M, 35; band 90–165 Hz) — P2 chosen

Reference line: 大家好，我是英国人，在成都教英语，已经三年了。我的中文还在学习，请多指教。

| Cand | Source | F0 | sex | lines/seeds st | rate | toned | zh ref | conf. | same | Judgment |
|---|---|---|---|---|---|---|---|---|---|---|
| **P2** | preset aiden | 168 | +0.020 | 1.8 / 2.1 | 4.58 | 1.000 | 0.998 | -0.06 | 0.733 | Chosen. |
| P1 | preset ryan | 118 | +0.025 | 3.2 / 1.4 | 4.89 | 1.000 | 0.998 | -0.09 | 0.825 | Preset ryan: fast (4.9 syll/s) and close to Zhōu Míng (0.47). |
| D1 | design EN, seed 911 | 103 | +0.025 | 2.2 / 1.4 | 4.41 | 1.000 | 0.998 | -0.17 | 0.811 | English description asking for a British accent; came out native (Mandarin 0.998) and close to the older-male candidates and Gāo Fēng D5 (0.54-0.57). |
| D2 | design ZH, seed 922 | 100 | +0.032 | 3.1 / 2.6 | 4.67 | 1.000 | 0.999 | -0.17 | 0.747 | Chinese description asking for an accent; native-sounding, added 呃…… before its reference line, close to Zhōu Míng (0.52). |

Why P2: No candidate sounds foreign. Qwen3-TTS read every Dàwèi candidate as a native speaker: Mandarin probability 0.998-0.999 on all four references and on 8 more probes (presets ryan and aiden with language set to English or auto, two English descriptions asking for an obvious English accent, each with language English and Chinese); the only hint was aiden with language auto (0.918 Mandarin, 0.068 English), which a cloned line doesn't keep. So the pick is the most distinct male voice, so that the four people in 1.2 are four voices: preset aiden (an English-language preset), max similarity 0.40 to any cast voice, the most confident reference (−0.06), 168 Hz (just above the 165 Hz band). See PROGRESS.md for the content-side proposal (make Dàwèi a long-time resident who speaks fluently).

## Manifest (what the build writes, what tools/audio.py reads)

`audio/manifest.json`, a JSON list, one entry per clip:

```json
{"id": "3f9a0c1d2b4e", "text": "你好！好久不见。", "who": "LEAH", "kind": "line"}
{"id": "a1b2c3d4e5f6", "text": "还", "who": "SERENA", "kind": "syllable", "pinyin": "hái"}
{"id": "0f1e2d3c4b5a", "text": "觉得", "who": "SERENA", "kind": "word", "pinyin": "jué de"}
```

- `id`: file name (`audio/<id>.mp3`); the Spanish course uses a 12-hex hash, so does this.
- `text`: exactly what is on screen, simplified characters, full-width punctuation.
- `who`: a locked voice (LEAH … VARIOUS_M, OLDER_F, OLDER_M, YOUNG_F, GAO, DAWEI, WULIN) or SERENA.
- `kind`: `line` (cloned from the voice's reference), `word` or `syllable` (Serena in a
  carrier sentence, cut out, tone-checked). Default `line`.
- `pinyin` (optional, recommended for every word and syllable, required for polyphones):
  the reading wanted, syllables separated by spaces, 一/不 with spoken tones (D5). Without
  it pypinyin's reading is used.
- `say` (optional): a different TTS input with the same reading (a workaround, never shown).

The build must refuse a clip unless `audio/qa.json[id]` exists, has `"ok": true`, and its
`key` equals sha1(`who|kind|text|pinyin|say`)[:12] (so a changed line can't keep an old
recording). `tools/audio.py --verify` does this check and exits 1 on any failure.

## Production rules (tools/audio.py)

- **Lines**: cloned from `voices/ref/<WHO>.wav` with its transcript (ICL clone), up to 6
  seeds. Pass needs: toneless pinyin match ≥ 0.90 and toned ≥ 0.85 (lines of ≤ 3
  syllables: exact syllables); pitch inside 0.75–1.30× the voice's running median for
  statements, 0.70–1.50× for questions and exclamations (wider for ≤ 6 syllables), no sex
  flip (a man above 200 Hz and 1.45× his reference, a woman 30 points lower than hers);
  same-speaker similarity ≥ 0.5 for clips of 3 s or more. Outliers are recorded as
  `outlier: low|high`.
- **Erhua** (`tools/erhua.py`, since A1-C8): a line with suffix 儿 (一点儿, 哪儿, 这儿 …) must
  also pass the erhua check: a Whisper pass prompted with the 儿 words must write every 儿
  (it wrote 儿 on 0 of 54 no-儿 controls), and the third formant of that syllable must drop
  below the controls' median (F3 ratio ≤ 0.972; Praat Burg formants via parselmouth in
  `.venv-audio`). Calibration: `voices/auditions/erhua_calibration.json`.
- **Words and syllables**: Serena reads "这个词读作：X。" / "这个字读作：X。"; the item after
  the pause is cut. Whisper must hear the carrier and exactly the wanted syllables (any
  reading of each written character); words are also transcribed on their own. One
  syllable must fit its tone (Sixty Radicals' rule); two syllables are judged half by half
  against the middle of Serena's voice (Tone Trainer's rule: 3+3 as 2+3, a third tone
  before another tone stays low, the neutral tone by where it lands). Polyphones read
  alone use a same-sound stand-in (`SPOKEN_AS`, keyed `字|pinyin`, plus
  `audio/pronounce.json` "syllables"). Words of 3+ syllables get the transcript check only.
- **Trainer clips** (`--import-trainer`): a Serena syllable or word that the Mandarin Tone
  Trainer or Sixty Radicals already made with the same reading is copied, re-checked here
  (tone contour with this course's pitch tracker; their recorded Whisper result) and
  re-mastered; a clip that fails is recorded afresh instead.
- **Mastering**: trim, pad 0.12 s / 0.2 s, −16 LUFS integrated, true peak ≤ −1.5 dBTP
  (limiter, then the decoded MP3 is measured and the gain corrected), MP3 64 kb/s mono
  24 kHz. Records in `audio/qa.json` (heard text, pinyin diffs, F0, similarity, contours,
  loudness, peak, duration, seed, tries).
- **Tempo** (`audio/tempo.json`): `slow` is the slow-playback rate the site offers per
  voice, set so each voice lands near 3.5 syllables/s (0.75–0.85; Austin chose 80 % in the
  Spanish course); `master` would slow the recording itself and is empty.

## Commands

```
PY=~/projects/curso-espanol/.venv/bin/python
$PY tools/audio.py                                   # record missing/stale clips of audio/manifest.json
$PY tools/audio.py --manifest audio/manifest.sample.json
$PY tools/audio.py --redo LEAH | --ids a,b | --qa | --remaster [--who W] | --import-trainer | --verify
$PY tools/voices.py audition|report|speaker|sex|stability|distinct [WHO…]
$PY tools/voices.py lock WHO CAND
$PY tools/listen_page.py                             # → voices/auditions/index.html
```

Files: `voices/ref/` (locked references, committed), `voices/auditions/<WHO>/` (all takes;
only the chosen candidates' reference and four test lines are committed, the rest are
git-ignored), `voices/auditions/xmean.npy` (mean x-vector for the same-speaker score),
`audio/wav/` (WAV masters, git-ignored), `audio/*.mp3` + `audio/qa.json` (committed).
