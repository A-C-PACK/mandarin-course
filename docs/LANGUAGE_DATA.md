# Language data (PLAN F2)

Everything Chinese-specific that the build, the audio pipeline and QA read. Rebuild order:

```
.venv-data/bin/python tools/lexicon/build_lexicon.py   # data/lexicon.json, data/hsk2026.json
python3 tools/lexicon/build_hanzi.py                   # data/hanzi.json
python3 tools/lexicon/assign.py                        # data/plan/assignment.json
python3 tools/test_pinyin.py                           # 159 cases, Python and JS
python3 tools/coverage.py [--strict] [--json FILE]     # coverage, forward use, can-do map
```
`.venv-data` (pypinyin, jieba) is needed only by `build_lexicon.py`, to choose between CC-CEDICT
readings of non-HSK words; everything else is standard-library Python or plain Node.
Sources and licences: `data/raw/SOURCES.md`.

## Files

| File | Shape |
|---|---|
| `data/src/hsk_words.txt` | **Curated by hand**: the 1,011 HSK 2026 level 1–3 items, `id \| pinyin \| pos \| mw \| gloss`. Edit here, then rebuild. |
| `data/src/names.txt`, `extra_words.txt` | Curated course names/places (GB/T capitals: *Lǐ Yǎ, Éméi Shān*) and course words (months and weekdays with *yī*, 牛肉面, 有空 …). |
| `data/lexicon.json` | `{"words": {"中国": {"py": "Zhōngguó", "num": "Zhong1 guo2", "en": "China", "pos": ["n"], "hsk": 1, "hsk2021": 1, "ids": ["1:中国"], "src": "hsk", "f": 41204}, …}, "chars": {"行": ["xíng", "háng"], …}}`. `py` is citation pinyin (一/不 as *yī/bù*; the generator applies the display sandhi), word-spaced per GB/T 16159; `num` has one syllable per character (儿化 儿 = `r5`). Words with several HSK senses (得, 会, 点 …) keep the others in `senses`. `src`: `hsk` (curated), `names`, `extra`, `cedict` (17k common words, glosses auto-cleaned from CC-CEDICT, CC BY-SA). `chars` covers ~9,600 characters, most common reading first. |
| `data/hsk2026.json` | `words` (1,011 items: `id`, `word`, `level`, `py`, `en`), `chars` (655: `char`, `level`, `handwriting`), `grammar` (244: `code` G1-01…G3-96, `content` …). |
| `data/hanzi.json` | `{"chars": {"请": {readings, level, handwriting, strokes, gloss, radical, decomposition, components[{c, role, gloss, py}], phonetic{part, py, match, reliable}, kind, componentNote, radicalName{name, cn, cnPy, set, id}, family{id, part, py, set}, etym, etymSrc, origin, memory, memorySrc, hskWords}}}`. A field is absent when no source supports it; `_about.sources` names the source of each field. |
| `data/plan/assignment.json` | The plan: `lessons[id]` → `words`, `ids`, `chars`, `hskChars`, `handwriting`, `glossedEarly`; `wordLesson`, `charLesson`, `pulledForward`, `glossedEarly`. Source text: `data/plan/assignment_src.txt`. |

## Pinyin generator

`tools/pinyin.py` (reference) and `build/pinyin.mjs` (port, same results on the shared cases and on
1,500 Tatoeba sentences): `annotate(text)` → tokens `{text, py, syl, zh, src}` (`syl` = one display
syllable per character for ruby; 儿化 儿 → `"r"`), `to_line(text)` / `toLine(text)` → one written
pinyin line (*Wǒ shì Měiguó rén.*). Policy: SYLLABUS §1 / D5, plus D11–D14 in PROGRESS.md.
Overrides: `{行|háng}`, `{王小明|Wáng Xiǎomíng}`. A polyphone the rules can't settle raises
`AmbiguousReading` listing the character(s) and context; an unknown character raises
`UnknownCharacter`.

## Coverage interface (what `tools/coverage.py` reads)

- `content/course.js` → `export const course` with `levels[].units[].lessons[]` = `{id, cd, cando}`.
- `content/lessons/<id>.js` → `export default {teaches: {words: [...], chars: [...], grammar: ["G1-09", …], patterns: [n]}, …}`.
  `teaches.words` are written as the lexicon writes them (没有, 有点儿 count for their HSK items).
- `content/tests/uNN.js` (unit N) and `content/tests/hsk1.js` … (level exams) → `export default {sections: [{cando: ["1-1", …] or ["L1-01"], …}]}`; any `cando`/`cd` key anywhere links a test to lessons/can-dos.
- Chinese text = every string except the keys `teaches skill label draft image id who voice audio cando cd` (and a test's top-level `title`). Mostly-Chinese strings are Chinese markup; in English strings only `[[…]]` is Chinese (reported separately, not counted by `--strict`). `{{词|gloss}}` and names fixed with capitalized pinyin count as glossed; a lone character on a card is exempt.
- Forward use = a word used in a lesson (or a unit test) before the lesson that teaches it, by the content's `teaches` where the lesson exists, by the plan otherwise. Course names (`data/src/names.txt`: people, cities, regions, landmarks, institutions, brands) and the common surnames are always allowed. Countries, languages, festivals and WeChat are vocabulary, kept in `extra_words.txt` so the check sees them (Audit 02 §2, D68).
