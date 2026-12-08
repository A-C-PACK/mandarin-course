# Data sources

| File | Source | Licence |
|---|---|---|
| `complete.json` | drkameleon/complete-hsk-vocabulary (GitHub), downloaded 2026-12-05; levels `newest-1..3` = 2026 HSK syllabus | MIT (dataset); definitions from CC-CEDICT (CC BY-SA 4.0) |
| `krmanik/words2025-hsk{1,2,3}.txt`, `hanzi2025-*`, `handwritten2025-*`, `grammar2025-hsk*.json` | krmanik/HSK-3.0 (GitHub), "New HSK (2025)" folder = 新版HSK考试大纲 (CLEC), downloaded 2026-12-05 | syllabus content © CLEC; repo licence notes in `krmanik/License.md` |
| `krmanik/grammar2021-hsk*.txt` | same repo, "New HSK (2021)" = GF 0025—2021 | as above |
| `cedict/cedict.txt.gz` | CC-CEDICT, MDBG export `cedict_1_0_ts_utf-8_mdbg.txt.gz` (https://www.mdbg.net/chinese/dictionary?page=cc-cedict), downloaded 2026-12-05 (header date 2026-12-05) | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); glosses derived from it in `data/lexicon.json` are shared under the same licence |
| (read in place) `~/projects/radicals-site/cache/jieba_dict.txt` | jieba word list with frequencies and POS (https://github.com/fxsjy/jieba): segmentation weights and POS for non-HSK words | MIT |
| (read in place) `~/projects/radicals-site/cache/dictionary.txt` | Make Me a Hanzi dictionary (https://github.com/skishore/makemeahanzi): decomposition, radical, etymology type/hint | LGPL (dictionary data); stroke graphics Arphic Public License |
| (read in place) `~/projects/hanzi-decoder/build/d/*.json` | Dong Chinese character wiki dump (data.dong-chinese.com, 2025-12-27) as prepared by Character Decoder: reading frequencies, stroke counts, components and their roles, sound-part hints, origin notes | CC BY-SA 4.0 |
| (read in place) `~/projects/radicals-site/src/content/g*.json`, `families.json` | Austin's Sixty Radicals content: radical names, memory clues, sound families | own content |
| `pypinyin` (in `.venv-data`, build time only) | https://github.com/mozillazg/python-pinyin: used only to choose between CC-CEDICT readings of non-HSK words | MIT |

Curated course data built from these: `data/src/hsk_words.txt` (pinyin, POS, measure word and learner gloss for all 1,011 HSK 2026 level 1–3 items, written for this course), `data/src/names.txt`, `data/src/extra_words.txt`.

## Exam format (HSK 1 mock exam, Unit 5; see docs/EXAMS.md)

Read 2026-12-07 for the format only; no exam items were copied. Nothing from these is stored in the repo.

| Source | What it gives |
|---|---|
| CLEC, 新版HSK考试大纲 (released 2025-11, in force 2026-07), https://hsk.cn-bj.ufileos.com/3.0/新版HSK考试大纲1219.pdf | HSK 1 tasks (15 任务), the HSK 1 word, character and grammar lists; comprehension tested by listening and reading questions |
| 丝绸之路国际教育科技中心 (test center), https://www.cnhsk.org/hsk | New-format structure: HSK 1 listening 20 + reading 20 items, 200 points, pass 120; 书写 from HSK 2; HSKK at levels 3–6 only |
| Chinese Testing International, HSK 1 sample paper H10901 (copy at https://www.csuohio.edu/sites/default/files/H10901.pdf) and the HSK 1 introduction | Part types: listening 4 parts × 5 (picture true/false, choose a picture, match a dialogue A–F, sentence + 问 with 3 options), each played twice, about 15 min; reading 4 parts × 5 (word-picture true/false, sentence-picture A–F, question-answer A–F, gap from a word bank), 17 min; 3 min for the answer sheet |
| hskmock.com, https://www.hskmock.com/en/blog/370.html; hsktest.io, https://hsktest.io/en/hsk-1 | Third-party summaries of HSK 3.0 HSK 1: 40 items, about 40 minutes, listening and reading only |
| Not reachable: chinesetest.cn (firewall blocks automated fetches), hsktest.org.cn (did not resolve) | The official 3.0 sample paper; still to be checked (docs/EXAMS.md) |
