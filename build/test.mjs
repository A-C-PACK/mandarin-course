// Renders unit tests (test/unit-N.html) and level exams (test/hsk1.html …).
import { esc, md, plain, person, audio, icon, writeFile, words } from "./lib.mjs";
import { zh, zhBare, hanChars, plainZh, withoutPinyin } from "./zh.mjs";
import { exercise, resetExercises, resetShown, exerciseData, dialogue, player, transcript } from "./exercises.mjs";
import { readingDoc, readingPlain } from "./lesson.mjs";

export function testMinutes(t) {
  if (!t) return 0;
  if (t.minutes) return t.minutes;
  let s = 0;
  for (const sec of t.sections) {
    for (const ex of sec.tasks || []) s += (ex.items || ex.pairs || ex.chars || []).length * 45 + 30;
    if (sec.reading) s += hanChars(JSON.stringify(sec.reading.doc)).length * 1.6;
    if (sec.writing) s += 300 + sec.writing.max * 8;
    if (sec.speaking) s += 360;
  }
  return Math.max(10, Math.round(s / 60 / 5) * 5);
}

// Words taught by the lessons a test covers: its unit and every unit before it (a level exam: its level and below).
function taughtWords(t, ctx) {
  const lv = (id) => ctx.course.levels.findIndex((l) => l.id === id);
  return new Set(Object.values(ctx.lessons).filter((L) => (t.exam ? lv(L.level) <= lv(t.level) : L.unit <= t.unit))
    .flatMap((L) => [...L.teaches.words, ...L.words.flatMap((g) => g.items.map(([z]) => plainZh(z)))]));
}

export function renderTest(t, ctx) {
  resetExercises();
  ctx.itemCards = true;
  ctx.lazyPics = !!t.exam;
  ctx.pictures = t.pictures || {};   // alt text of the pictures an exam's items use (art/scenes.json ids)
  const id = t.exam ? t.id : `u${t.unit}`;
  ctx.lessonId = id;
  const depth = 1;
  const lv = ctx.course.levels.find((x) => x.id === t.level);
  const file = t.exam ? `test/${lv.exam.id}.html` : `test/unit-${t.unit}.html`;
  const sectionOf = [], partOf = [];
  let qbase = 0;
  const minutes = testMinutes(t);
  if (!t.exam) ctx.setNewWords({ unit: t.unit });

  const sections = t.sections.map((sec, si) => {
    resetShown();
    let html = `<section class="section-test" aria-labelledby="sec-${si}"${t.exam && !sec.optional ? " data-exam" : ""}><h2 id="sec-${si}"><span lang="zh-Hans">${zhBare(sec.skill)}</span> <span class="tag">${esc(sec.en)}${sec.time ? ` · ${sec.time} min` : ""}${sec.optional ? " · not scored" : ""}</span></h2>`;
    if (sec.intro) html += `<p>${md(sec.intro)}</p>`;
    if (sec.cando) html += `<p class="small muted">Checks: ${sec.cando.map((c) => `lesson ${c.replace("-", ".")}`).join(", ")}</p>`;
    if (sec.reading) {
      // A test reads in characters: no pinyin over the text whatever the pinyin setting (glossed words keep theirs).
      html += `<p class="small muted">The text is in characters only, whatever your pinyin setting: this part checks that you can read them. Names keep their pinyin, and so do words with a dotted underline: tap one for its meaning.</p>`;
      html += `<div class="reading"><div class="genre-label">${esc(sec.reading.label || sec.reading.genre)}</div>${withoutPinyin(() => readingDoc(sec.reading, ctx), taughtWords(t, ctx))}</div>`;
      if (sec.reading.listen) html += `<div class="player" data-player="${audio("NARRATOR", readingPlain(sec.reading))}"><button class="btn btn-secondary btn-sm" type="button" data-play-all>${icon("play")} Listen to the text</button></div>`;
    }
    // a test's writing task is from memory: no character, pinyin-and-meaning prompt (exercises.mjs, Audit 02 §5)
    for (const ex of sec.tasks || []) {
      ctx.qbase = t.exam && !sec.optional ? qbase : undefined;   // exam question numbers run 1–40 across the parts
      html += exercise(ex.type === "write" ? { ...ex, memory: true } : ex, ctx); sectionOf.push(plain(sec.en)); partOf.push(plain(ex.part || ex.title));
      if (t.exam && !sec.optional) qbase += (ex.items || []).length;
    }
    ctx.qbase = undefined;
    if (sec.writing) {
      const w = sec.writing, key = `test-${id}-w${si}`;
      html += `<section class="panel"><h3>${icon("pen", ' style="width:24px;height:24px;vertical-align:-5px;color:var(--indigo)"')} ${md(w.title)}</h3><p>${md(w.task)}</p><p class="small muted">${w.min}–${w.max} characters.</p>
<label class="field" for="${key}">Your text</label><textarea id="${key}" lang="zh-Hans" data-save="${key}" data-min="${w.min}" data-max="${w.max}" data-count="zh" rows="6"></textarea><div class="wordcount" data-wc aria-live="polite"></div>
<p style="margin:var(--s4) 0 0;font-weight:700">When you have finished, check your text:</p><ul class="checklist">${w.checklist.map((c, k) => `<li><label><input type="checkbox" data-save="${key}-c${k}"> <span>${md(c)}</span></label></li>`).join("")}</ul>
<details class="model"><summary>Show a model answer</summary><div>${w.model.map((p) => `<p class="zh zl" lang="zh-Hans">${zh(p)}</p>`).join("")}</div></details></section>`;
    }
    if (sec.speaking) {
      const sp = sec.speaking;
      const m = dialogue(sp.model);
      html += `<section class="panel"><h3>${icon("mic", ' style="width:24px;height:24px;vertical-align:-5px;color:var(--cinnabar)"')} ${md(sp.title)}</h3><p>${md(sp.task)}</p>
${sp.prompts ? `<ol>${sp.prompts.map((p) => `<li>${md(p)}</li>`).join("")}</ol>` : ""}
<p class="small">Prepare for a minute, then record yourself (or speak aloud). Then listen to the model and check your answer.</p>
<div class="recorder" data-recorder><button class="btn btn-secondary btn-sm" type="button" data-rec>${icon("mic")} Record</button><span class="small muted" data-rec-status aria-live="polite"></span></div>
<p style="margin:var(--s4) 0 0;font-weight:700">Check your answer:</p><ul class="checklist">${sp.checklist.map((c, k) => `<li><label><input type="checkbox" data-save="test-${id}-s${si}-c${k}"> <span>${md(c)}</span></label></li>`).join("")}</ul>
<details class="model"><summary>Show and hear a model answer</summary><div>${player(m.ids, t.level, { label: "Play the model" })}<div class="hide-en" data-dialogue>${m.html}</div>${transcript(sp.model)}</div></details></section>`;
    }
    return html + "</section>";
  }).join("\n");

  const all = ctx.course.levels.flatMap((l) => l.units);
  let next, nextLabel;
  if (t.exam) {
    const li = ctx.course.levels.findIndex((l) => l.id === t.level);
    const nl = ctx.course.levels[li + 1];
    const first = nl && nl.units[0].lessons[0];
    next = first && ctx.lessons[first.id] ? `../lesson/${first.id}.html` : "../index.html";
    nextLabel = first && ctx.lessons[first.id] ? `Start ${nl.label}: lesson ${first.id.replace("-", ".")}` : "Back to the course map";
  } else {
    const nu = all.find((u) => u.n === t.unit + 1);
    const first = nu && nu.lessons[0];
    next = first && ctx.lessons[first.id] ? `../lesson/${first.id}.html` : "../index.html";
    nextLabel = first && ctx.lessons[first.id] ? `Next: unit ${nu.n}, lesson ${first.id.replace("-", ".")}` : "Back to the course map";
  }
  const title = `<span lang="zh-Hans">${zhBare(t.title)}</span>`;
  const crumbItems = t.exam
    ? [["Course", "index.html"], [lv.label, `index.html#lv-${lv.id}`], [title]]
    : [["Course", "index.html"], [lv.label, `index.html#lv-${lv.id}`], [`Unit ${t.unit}`, `unit/${t.unit}.html`], [title]];
  const draftNote = t.draft ? `<div class="callout warn" role="note">${icon("info")}<p><b>Draft test.</b> Provisional sample items used to build and test the site; they will be rewritten when the unit is built properly.</p></div>` : "";
  const body = `<div class="wrap col">${ctx.crumbs(depth, crumbItems)}
<header class="page-head">
  <div class="kicker"><span class="pill solid lvl-${t.level}">${lv.label}</span><span>${t.exam ? "Level exam" : `Unit ${t.unit} · unit test`}</span><span class="meta"><span>${icon("clock")}About ${minutes} minutes</span></span></div>
  <h1 class="zh-title" lang="zh-Hans">${zh(t.title)}</h1>
  <p class="sub">${md(t.en)}</p>
  ${draftNote}
  <div class="callout info">${icon("info")}<div><p>${md(t.intro)}</p><p style="margin-top:6px">${t.exam
    ? `Try the listening without the transcript first: it's there for accessibility. Choose an answer for every question; you can change it until you press <i>Hand in and see my results</i>. Then every answer is marked and explained. Scored like the HSK: ${t.scoring.points} points a section, ${t.scoring.max} in all, ${t.scoring.pass} to pass. Anything you miss goes into <a href="../review.html"><span lang="zh-Hans">复习</span> Review</a>.`
    : `Try the listening tasks without the transcript first: it's there for accessibility. Auto-scored parts give you a percentage (70% = passed). Writing and speaking come with a model answer and a checklist. Anything you miss goes into <a href="../review.html"><span lang="zh-Hans">复习</span> Review</a>.`}</p></div></div>
</header>
${t.exam && t.timer ? `<div class="exam-timer" data-timer="${t.timer}" role="group" aria-label="Exam timer"><span class="exam-clock" data-clock aria-hidden="true">${t.timer}:00</span><span class="small" data-clock-label>${t.timer} minutes for listening and reading</span><button class="btn btn-primary btn-sm" type="button" data-timer-go>${icon("clock")} Start the timer</button><button class="btn btn-ghost btn-sm" type="button" data-timer-more hidden>+5 min</button><span class="visually-hidden" data-timer-status aria-live="polite"></span></div>` : ""}
${sections}
<div class="btn-row"><button class="btn btn-primary" type="button" data-finish-test>${icon("check")} ${t.exam ? "Hand in and see my results" : "See my results"}</button></div>
<section class="results" data-results hidden aria-live="polite" style="margin-top:var(--s5)"></section>
</div>
<script type="application/json" id="test-data">${JSON.stringify({ id, exam: !!t.exam, exercises: exerciseData(), sections: sectionOf, parts: partOf, scoring: t.scoring || null, next, nextLabel }).replace(/</g, "\\u003c")}</script>`;
  ctx.pictures = {};
  ctx.lazyPics = false;
  writeFile(file, ctx.layout({ title: plainZh(t.title), depth, page: "test", body, desc: plain(t.en), level: t.level, hw: true }));
}
