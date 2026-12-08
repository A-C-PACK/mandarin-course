# DESIGN: design system and lesson template

Adapted from the Spanish course's design system (`../curso-espanol/DESIGN.md`), which
passed ten audits on UI. Every page is built from these tokens and components
(`src/styles/*.css`, `src/js/*.js`). Nothing is styled ad hoc: if a page needs something
new, it becomes a component here first.

## 1. Principles
1. **Content first.** Chinese is the hero: large, high-contrast, pinyin cleanly above it,
   always one tap from its audio. Chrome stays quiet.
2. **One thing at a time.** A lesson shows one step; each step has one short instruction
   in bold and one obvious next action.
3. **Always know where you are.** Level › unit › lesson › step is always visible, and the
   course map is always one click away.
4. **Warm, adult, not childish.** No pandas in party hats, no confetti, no exclamation-mark
   praise in English. Encouragement is specific (*"5 of 6: you've got 是…的"*).
5. **Accessible by default.** WCAG 2.2 AA, keyboard-complete, every audio transcribed,
   `lang` on every Chinese, pinyin and English string; tone colors never carry meaning
   alone.

## 2. Color
A Chengdu palette, restrained: ink and rice paper for structure, **cinnabar** (the red of
a name seal and of Sichuan chili) for action, **bamboo** green for success, **brocade
indigo** (蜀锦, Shu brocade) for links and structure, and **tea gold** as decoration only.
Contrast is measured against `--paper` and `--surface` by `qa/contrast.mjs`, which checks
every pair in use (all text pairs ≥ 4.5:1; UI ≥ 3:1): 98 pairs, all pass (measured
2026-12-05 when the shell was built; the column below is paper / white).

| Token | Value | Use | Measured contrast |
|---|---|---|---|
| `--paper` | `#FAF7F2` | page background (rice paper) | — |
| `--surface` | `#FFFFFF` | cards, panels | — |
| `--surface-2` | `#F2EDE4` | sunken areas, table stripes | — |
| `--line` | `#E2DACD` | borders, dividers (decorative) | — |
| `--line-strong` | `#8A8175` | input borders (UI ≥ 3:1) | 3.59 / 3.83 (UI ≥ 3) |
| `--ink` | `#1C1A17` | body text | 16.25 / 17.36 |
| `--ink-2` | `#47423B` | secondary text | 9.31 / 9.95 |
| `--ink-3` | `#676057` | captions, meta | 5.80 / 6.20 |
| `--indigo` | `#24477A` | links, headings accent, focus ring | 8.71 / 9.30 |
| `--indigo-tint` | `#E6EDF7` | info callouts, selected | — |
| `--cinnabar` | `#B3261E` | primary buttons, current step | 6.12 / 6.54 |
| `--cinnabar-dark` | `#8C1C16` | button hover | 8.57 / 9.16 |
| `--cinnabar-tint` | `#FBE9E6` | highlighted Chinese (new words) | — |
| `--gold` | `#D9A441` | decorative rules, icons only (never text) | — |
| `--gold-text` | `#7A5300` | gold-colored text (rare) | 6.41 / 6.85 |
| `--gold-tint` | `#FBF1DC` | culture cards | — |
| `--bamboo` | `#2B6E4B` | correct, *我会了* | 5.72 / 6.11 |
| `--bamboo-tint` | `#E4F2EA` | correct feedback background | — |
| `--error` | `#A3261F` with ✕ icon | incorrect (always with icon + text) | 6.88 / 7.36 |
| `--error-tint` | `#FCE8E5` | incorrect feedback background | — |

**Levels:** Level 1 `--bamboo`, Level 2 `--indigo`, Level 3 `--cinnabar`, always paired
with the label "HSK 1 / HSK 2 / HSK 3" (never color alone).

**Characters** (avatar ring with the surname character in white + name label; the name is
always written). Fixed when the shell was built; white on each, measured: Leah `#24477A`
(9.30), Chén Jìng `#B3261E` (6.54), Zhāng āyí `#7A4E9C` (6.18), Liú Hào `#2B6E4B` (6.11),
Zhōu Míng `#6B4F2A` (7.56), Mǎ shīfu `#A04A10` (6.03), Dr. Huáng `#245F73` (7.10), narrator,
Serena and minor roles `#5B5550` (7.34).

**Tone colors** (pinyin only, never on characters by default; a setting turns them off,
and they are off in tests that ask for the tone): T1 `#C0261F` red, T2 `#A35200` amber,
T3 `#2A7A33` green, T4 `#1F5BA6` blue, neutral `#6B655D` grey. This follows the Pleco
convention many learners already know. Tone marks are always present, so color is a
second cue, never the only one. Measured as text (pinyin) on every background it meets:
lowest T1 4.91, T2 4.61, T3 4.53, T4 5.59, neutral 4.76 (on the chat bubble and tints);
on white T1 5.94, T2 5.58, T3 5.34, T4 6.76, neutral 5.76. The "me" chat bubble was
lightened to `#E2F6D5` so T3 passes on it.

Feedback is never color alone: correct = ✓ icon + "Correct", wrong = ✕ icon + the
explanation.

## 3. Typography
- **Latin display / headings:** *Fraunces* (SIL OFL), one static instance at 650, the headings'
  weight; the brand (680) and scores (700) use it too (A3-C10: 12 KB with its subset, instead of the 31 KB variable file).
- **Latin body / UI and pinyin:** *Source Sans 3* (variable, SIL OFL), 400 / 600 / 700. It
  has every tone-marked vowel (ā á ǎ à … ǖ ǘ ǚ ǜ) in one design, so pinyin never falls back
  to another font mid-word.
- **Chinese body:** *Noto Sans SC* (= Source Han Sans SC, SIL OFL), 400 / 700. Pairs with
  Source Sans 3 by design.
- **Chinese display and the 字 step:** *Noto Serif SC* (SIL OFL) for headings and large
  dialogue lines; character cards use *LXGW WenKai* (霞鹜文楷, SIL OFL), a 楷 (regular
  script) face whose stroke shapes match handwriting, so the shape taught is the shape
  written. Stroke-order animation uses Hanzi Writer data (Make Me a Hanzi, Arphic Public
  License), which is also 楷 style.
- **Subsetting:** the build collects every character used on the site and subsets each CJK
  font to that set (WOFF2, `font-display: swap`); fallback `system-ui`, "PingFang SC",
  "Microsoft YaHei". Budget: ≤ 600 KB of CJK fonts for the whole site. As built
  (`build/fonts.mjs`): Sans 400 covers every character in the HTML and JS data; Sans 700
  only characters in bold contexts (b, strong, h1–h4, and the bold classes: tab bar, avatars, buttons); Serif 600 only `.zh-title`/`.serif`;
  WenKai only `.kai` (character cards, review cards, tone gym). Each face declares a
  `unicode-range` of exactly its characters, so a character missing from the 700 subset
  falls back to the 400 face (synthetic bold), not to another font. The build fails over
  budget. First measurement (draft lesson 1.1 + tone gym): 62 + 13 + 5 + 74 = 155 KB.
- **Pinyin is always set in Source Sans 3**, never Fraunces: the Fraunces subset has no
  ǎ ǐ ǒ ǔ ǖ ǘ ǜ (the course re-subset Source Sans 3 from upstream to include Latin
  Extended-A and B's pinyin vowels; the Spanish course's subset lacked them).
- **Latin subsets (D62):** the three Latin files in `src/fonts/` are cut to Basic Latin, Latin-1,
  the pinyin vowels (ā á ǎ à … ǖ ǘ ǚ ǜ and capitals), combining tone marks, general punctuation,
  € ™ − and arrows, keeping the weight axis and kern/liga/figure features (pyftsubset; Fraunces
  37 → 31 KB, Source Sans 3 34 → 25 KB, italic 33 → 25 KB). A3-C10 cut them further for
  the throttled load: Fraunces pinned to 650 (`fonttools varLib.instancer … wght=650`) and cut to Basic Latin,
  the accented vowels headings use (à á è é ì í ò ó ù ú ā ē ī ō ū ǎ ǐ ǒ ǔ ü ñ ç), – — ‘ ’ “ ” … · • (31 → 12 KB);
  Source Sans 3 cut to Basic Latin, every pinyin vowel and capital, the combining tone marks, × ÷ – — ‘ ’ “ ” … ‹ ›
  arrows § • € ° © ® ™ − and a few Western accents (25 → 20 KB). A character outside them falls back
  (Georgia, system-ui); the site's text was crawled for what each face renders before cutting. The italic face is only fetched when
  a page shows italic text, so UI labels are quoted, not set in `<i>`.
- **Preloads (A3-C10):** each page preloads Source Sans 3, Fraunces, its Sans 400 chunks and the Sans 700,
  Serif 600 and WenKai chunks of what it shows on opening (step 1, open `<details>` only: `fonts.preloadFor`),
  so text doesn't wait for the stylesheet to discover them on throttled 3G.

| Token | Size (rem) | Line height | Use |
|---|---|---|---|
| `--fs-xs` | 0.8125 | 1.4 | meta, tags | — |
| `--fs-sm` | 0.9375 | 1.45 | captions, translations | — |
| `--fs-md` | 1.0625 | 1.6 | English body (17 px) | — |
| `--fs-zh` | 1.375 | 1.9 (2.4 with pinyin) | Chinese lines in dialogues and examples (22 px) | — |
| `--fs-py` | 0.62em of the Chinese | 1 | pinyin `rt` (0.75em, the first target, spread two-character words apart on a phone; 0.62em gives 13.6 px pinyin over 22 px characters) | — |
| `--fs-xl` | 1.5 | 1.3 | h3 | — |
| `--fs-2xl` | clamp(1.6, 4vw, 2) | 1.2 | h2 | — |
| `--fs-3xl` | clamp(2, 6vw, 3) | 1.1 | h1 | — |
| `--fs-card` | clamp(5, 18vw, 7.5) | 1 | the big character on a character card | — |

Chinese is never smaller than 18 px anywhere, because complex characters blur below that. This
includes UI labels (tab bar, top nav, breadcrumbs, buttons, chips, the AI prompt box, chat sender
names, character-card part labels): there are no exceptions. CSS gives every `lang="zh-Hans"`
element `max(18px, 1em)` at zero specificity, and every rule that sizes Chinese itself states its own
`max(18px, …)`; `npm test` measures every visible run of Chinese on every page and step, in all three
browsers at both sizes, and fails under 18 px (D69).
Measure: English body max 68ch; Chinese body max 34 characters per line.

## 4. Pinyin layout (ruby)
- Markup: one `<ruby>` per **word** with one `<rt>` holding the word's pinyin, each syllable a
  tone-colored span: `<ruby class="w">中国<rt><span class="t1">zhōng</span><span class="t2">guó</span></rt></ruby>`
  (a one-character word keeps `<rt class="t1">`). Words are separated by a thin gap
  (`margin-inline: .08em`), so the learner sees word boundaries as in written pinyin.
  (Changed in D62: with one `<rt>` per character, a syllable wider than its character pushed
  the word's characters apart, "什 么"; the word now stays together and its pinyin is written
  as one word, "shénme", with an apostrophe before a vowel-initial syllable. A glossed phrase
  keeps the spaces between its words: "hěn hǎochī".)
- A **name** (every pinyin word capitalized, "Chén Jìng") is one `<ruby>` whose pinyin keeps its space,
  so no gap opens inside it (D69). Between two words the build puts a `<wbr>`: Firefox doesn't break
  between adjacent rubies otherwise, and a line of new words ran off a phone screen.
- **Characters-only text** (test readings): the few words that keep pinyin (untaught names, glosses)
  carry it in an overhanging span (`.pyo`), not `<ruby>`, so pinyin wider than its characters doesn't
  push the neighbors away ("是 陈静 ，  杭州 人"); when two such words are close, the second moves just
  far enough for the pinyin not to touch.
- **English prose with inline Chinese** (`[[…]]`, `[[#…]]`, `[[=…]]` and the vocabulary headings → `.zi`):
  every line of the block has the same height, `max(2.3em, 40px)`, in lists, feedback ("why"), grammar
  boxes, culture notes and test items alike. Each `<ruby>` sits in an inline-block `.rb` (line-height 1,
  `margin-top: -1em`) and `.zi` has line-height 0, so a line with ruby is no taller than one without in
  Chromium, Firefox and WebKit (WebKit otherwise adds ~8 px to the first line of any block holding ruby).
  `npm test` measures it (crawl §2c: box height = lines × line height, constant pitch).
- Number ranges ("steps 6–9", "25–60 characters") never break after the dash (`.nobr`).
- **Closing punctuation** (，。？！、：；”）…) belongs to the word before it: it is the end of that word's
  ruby base, so it never starts a line and never drifts from its character (A3-C6: Firefox and WebKit
  centred the base under wider pinyin, leaving "店 。" 8–12 px apart). A hidden copy (`.ps`, same font and size
  via `--zf`) ends the `<rt>`, so the pinyin centres over the characters, not over characters + punctuation;
  the empty space the pinyin leaves after the punctuation is taken back with a negative end margin
  (`--pt`, estimated from Source Sans 3 widths in `build/fixtures/pinyin-widths.json`, `tools/pinyin_widths.mjs`),
  and the first word of a line (`.zl`) lets its pinyin hang into the margin (`--pl`). Both are off when pinyin
  is off or shown for new words only, and in headings. A zero-width space follows, so a line can break there.
- `rt` has `lang="zh-Latn-pinyin"` on the ruby container's pinyin line and
  `aria-hidden="true"`: screen readers read the characters once (`lang="zh-Hans"`); each
  Chinese line also has its full pinyin in the transcript panel for screen-reader users,
  marked up as text. (Decision: reading "中 zhōng 国 guó" aloud character by character is
  worse than reading the line and offering the pinyin separately.)
- The **pinyin setting** (*All / New words / Off*, top bar and player bar) toggles a class
  on `<html>`; the default follows the level (SYLLABUS §1). When off, ruby reserves no
  space (no layout shift).
- Pinyin follows the display policy in SYLLABUS §1 (一/不 spoken tone, 3rd-tone sandhi
  unmarked). The build generates pinyin from a lexicon (`data/lexicon.json`, from the HSK
  data and CC-CEDICT) and fails on any character with no reading or an ambiguous reading
  (多音字) that the content hasn't fixed explicitly with `{字|pinyin}` markup.

## 5. Space, shape, elevation
- Spacing scale (4 px base): `--s1` 4, `--s2` 8, `--s3` 12, `--s4` 16, `--s5` 24, `--s6`
  32, `--s7` 48, `--s8` 64, `--s9` 96.
- Radius: `--r-sm` 8 px (inputs, chips), `--r-md` 14 px (cards), `--r-lg` 22 px (hero,
  modals), pills 999 px.
- Elevation: `--shadow-1` `0 1px 2px rgb(28 26 23 / .06), 0 1px 1px rgb(28 26 23 / .04)`;
  `--shadow-2` `0 6px 20px rgb(28 26 23 / .08)`.
- Layout: content column max 760 px; course map max 1120 px; page gutter 16 px (phone),
  32 px (≥ 768 px). Breakpoints: 600, 900, 1200 px.
- Touch targets ≥ 44 × 44 px. Focus ring: 3 px `--indigo` outline + 2 px offset on every
  focusable element (`:focus-visible`).
- Motion: 150–250 ms ease-out fades and slides; stroke-order animation plays only on
  request, and under `prefers-reduced-motion: reduce` it shows numbered stroke frames
  instead.

## 6. Components
Inherited from the Spanish course unchanged unless noted:

| Component | Description |
|---|---|
| **Top bar** | Brand (links to course map) · level pill · *复习 Review* (with due count) · *Pinyin* setting · *My progress*. Collapses to icons + labels under 600 px; never hides the way home. |
| **Breadcrumb** | `Course › HSK 1 › Unit 1 › 1.2 你是哪国人？`, `aria-label="Breadcrumb"`. |
| **Buttons** | Primary (cinnabar fill, white text), secondary (white, indigo border), ghost (text + icon), icon button (44 px, with `aria-label`). |
| **Unit card** | At most two per row (a third column squeezed lesson titles to ~240 px at 1440). Illustration, unit number, title (zh, with pinyin) + subtitle (en), lesson rows, test row, progress bar "2 of 3 lessons". |
| **Lesson row** | Number, title, can-do in English, minutes, status icon + text (*New / In progress / Done*). |
| **Stepper** | Desktop: vertical sticky list on the left. Phone: "Step 3 of 9 · 练 Practice" with a segmented bar; a list opens on tap. Steps are links. |
| **Step header** | Step name (zh + en) + one-line instruction (en, bold) + time. |
| **Audio button** | Round play/pause 44 px, `aria-label="Listen: <text>"` (exercise items: "Listen to item n"), playing state with a progress ring. The icon is a CSS mask on `::before` (`--i-play` / `--i-pause`), not inline SVG; other icons are `<use>` references to one `<symbol>` sprite per page (D62, page weight). |
| **Player bar** | *Play all* · speed *1× / 0.75×* (levels 1–2; level 3 also 0.85×) · *Characters / Pinyin / English* toggles. |
| **Dialogue line** | Avatar (surname character in a colored ring, e.g. 陈) + name, Chinese line with ruby, English (hidden until toggled), play button. |
| **Grammar table** | Striped rows in a scrolling wrapper. Under 480 px a table of 3+ columns becomes one card per row, each cell headed by its column name (`data-th`); the header row stays for screen readers (D62). |
| **Grammar box** | Title, 2–4 sentence explanation, a **pattern formula** (Subject + 在 + place + Verb, with colored slots), 2–4 examples from the dialogue (voiced), a "Watch out" note. |
| **Tone focus box** *(new)* | Pitch-contour drawing (as in Mandarin Tone Trainer: plain round-ended lines, no arrowheads, Austin's preference), the words from the lesson that show the point, voiced, plus a 3–5 item tone-ID check. |
| **Exercise** | Number, instruction, items, *Check*, feedback (✓/✕ + explanation). Types: choice, gap (typed characters; pinyin accepted where stated; punctuation and width normalized), order (word tiles), match, listen-and-choose, **tone ID** *(new)*, **pinyin ↔ character** *(new)*, **write it** *(new: Hanzi Writer quiz, trace then from memory)*, say (speech recognition `zh-CN` where supported; the mic fills the box), build-your-own (free text + model + checklist). |
| **Vocabulary grid** | Groups with heading; each item = characters + pinyin + audio + English + part of speech; measure word shown for nouns (一**本**书). |
| **Character card** *(new)* | Big character (WenKai) · pinyin + meaning · components: radical (with its Sixty Radicals name) + phonetic or other part, each tappable · a memory note · stroke count + *Show strokes* (animation) · words in this course that use it · *Write it* if on the handwriting list. |
| **Reading card** | Styled as its genre (WeChat chat, menu, notice, ticket, blog) with real semantics; questions below; tap any word for pinyin + gloss. In a chat, the sender name's pinyin is 11 px, never smaller. |
| **Culture card** | Gold tint, small illustration or icon, title, 80–150 words, a "Chengdu / elsewhere" contrast where useful, sources in a footnote. |
| **Role-play card** | Situation, *Your role* / *Their role*, numbered steps, voiced model performance, *Record yourself*, *Practice with AI* (copy prompt; one partner only; "帮助 / help" for a hint in English, "结束 / finish" to end). |
| **Writing box** | Task, character target, textarea (saved locally) with live character count, model answer (reveal), checklist. |
| **Self-check** | Each can-do bullet with three chips: *我会了 I can / 差不多 Almost / 还不会 Not yet*; weak ones go to 复习. |
| **Callouts** | Info (indigo tint), tip (gold tint), success (bamboo tint), error (error tint), each with an icon and a text label. |
| **Toast** | Polite live region, auto-hides after 4 s, and hides at once if keyboard focus moves under it. |

## 7. Illustration style
One style for the whole course, made with Ideogram 4 on this machine:
- **Prompt stem** (as rendered; `STYLE` in `tools/images.py`, split into Ideogram's style
  fields): *flat editorial illustration for a Chinese language textbook set in contemporary
  Chengdu, calm and friendly mood, only the people described and nobody else, simple
  geometric shapes, gouache and paper texture, uncluttered, full-bleed with no white
  margins, no text, no lettering, no Chinese characters, no numbers, no signs with writing,
  no logos, no captions, no user interface; every sign, screen, label, cup and package is
  plain and blank · gentle daylight with soft shadows · gouache on textured paper · made of
  simple geometric color shapes with no outlines, softly textured gouache fills, simplified
  friendly faces, people at medium distance with their upper body in view, hands relaxed
  and not the focus · palette cinnabar red, brocade indigo, bamboo green, tea gold,
  rice-paper cream* (16 hex values, DESIGN §2 plus skin and shadow tones). Chosen from 8
  style tests, 4 scenes × 2 styles (2026-12-05/07, Decision D53): "no outlines" (B) against
  the Spanish course's "thin warm-brown contour lines" (A); same seed, B came out flatter
  and quieter, closer to this stem. The model still draws soft edges and, outdoors, sometimes a white halo
  round figures (accepted, as in the Spanish course).
- **Prompts never contain names or Chinese.** People are described by look (the fixed cast
  sheet, `art/cast.md`); a name in a caption gets painted on as lettering, and Chinese in a
  prompt invites characters (`images.py` refuses non-ASCII captions).
- **Fake characters are the main risk.** Image models write pseudo-Chinese on anything
  that could carry writing, including things nobody asked for (the first hero test grew a
  shopfront with a two-glyph sign). So each scene names its writing surfaces and makes them
  plain (screens turned away or blank, forms with empty lines, phones face down, lanterns
  and mooncakes without characters), street scenes say "no shops", and scenes never show
  playing cards, mahjong or Chinese chess (all carry characters). **Procedure:** every
  render is read at full size, then every writing-prone area (signs, screens, paper,
  packaging, edges) is zoomed with `tools/images.py crops`; any glyph-like mark, wrong
  hand, extra person or odd object → `reject` (moved to `art/raw/<id>_rejN.png`, new seed
  or new wording) or a documented retouch (`images.py retouch ID x0,y0,x1,y1`: the box is
  painted in the panel's own paper color, the untouched render kept as `ID_orig.png`;
  Decision D54) when the marks sit on a small plain surface (menu board, wall note, label)
  and the rest of the render is good. Every verdict and its
  reason is kept in `art/review.json`. The rubric caps UI at 3 for a single fake character.
- People at medium distance with simple faces; hands not the focus. Chinese characters in
  the story look like ordinary contemporary Chengdu residents, not costumes.
- Each lesson has one scene illustration that shows the situation of its dialogue; unit
  covers show the unit's place.
- Format: rendered 1344 × 768, delivered as WebP at 1200 and 640 px (`srcset`), 60–120 KB,
  `loading="lazy"` except the first image on a page. Alt text describes what matters.

## 8. Lesson template
Every lesson page (`/lesson/<unit>-<n>.html`) has the same structure:

**Header:** breadcrumb · level pill · lesson number and title (zh with pinyin) + English
subtitle · can-do statement ("I can…") · minutes (computed) · scene illustration ·
*Start / Continue*.

**Steps** (always in this order; a step may be skipped by the learner but never missing
from the build):

| # | Step | Content rules |
|---|---|---|
| 1 | **听 Listen** | Situation line, a gist question *before* listening, the voiced dialogue (8–16 lines; register stated), transcript/pinyin/English toggles, 2–4 detail questions with explanations. |
| 2 | **看 Notice** | 1–2 grammar boxes in English; every example from the dialogue, voiced. Levels 1–2: a tone focus box; level 3: a rhythm box. |
| 3 | **练 Practice** | 4–6 exercises, controlled → freer: at least one typed in characters, one listening, one tone or pinyin item (levels 1–2), and one build-your-own sentence. Every wrong answer explained. |
| 4 | **词 Words** | 12–34 items in 2–4 themed groups, voiced; a quick matching check. Items enter 复习. |
| 5 | **字 Characters** | The lesson's new characters as character cards; a component or sound-family spotlight; a recognition check; *write it* for handwriting-list characters. |
| 6 | **读 Read** | One genre text (level 1 60–120, level 2 120–250, level 3 250–400 characters) with 3–4 questions; tap-to-gloss. |
| 7 | **文化 Culture** | One specific, sourced note tied to the theme, in English with Chinese key terms. |
| 8 | **轮到你 Your turn** | A role play (situation, steps, voiced model, record yourself, AI-partner prompt) **and** a writing task (model + checklist). |
| 9 | **我会了吗 Can I do it?** | The can-do as 3–5 "I can…" bullets, rated; summary; *Next lesson* and *Back to the map*. |

Unit 0 lessons use the same frame with steps suited to sounds (听 / 看 / 练 / 字 / 轮到你 /
我会了吗); the step list on the page says which apply.

**Footer** (every page): course map, 复习, My progress, How it works, credits.

**Unit test page** (`/test/unit-<n>.html`): intro (can-dos covered, minutes, sections),
sections per skill, auto-scored items with explanations, writing and speaking tasks with
models and checklists, results summary, "missed items added to 复习".

**Level exam page** (`/test/hsk<n>.html`): HSK-style sections with suggested times, same
mechanics, plus an HSKK-style speaking section.

## 9. Voice and tone of the interface
- UI language: English (the learner's language), with Chinese labels for course concepts
  (听, 练, 复习 …), each explained the first time and always shown with English.
- Instructions: imperative, ≤ 15 words (*Listen and answer: where is Chén Jìng from?*).
- Feedback: specific, never "Wrong!". Correct: *Correct.* + why if non-obvious. Incorrect:
  *Not quite.* + the rule in one sentence + the right answer.
