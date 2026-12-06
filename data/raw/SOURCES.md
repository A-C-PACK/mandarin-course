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
