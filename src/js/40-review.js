// 复习 Review: Leitner boxes over every card the learner has met (words, characters, phrases,
// patterns, missed test items, tone-gym words). Read mode: Chinese → meaning; Say mode: English → Chinese.
var KIND_LABEL = { word: "Word", "char": "Character", phrase: "Phrase", pattern: "Pattern", test: "From a test", tone: "Tone gym" };
function initReview() {
  var s = Store.load(), deck = window.DECK || {}, ids = Object.keys(s.deck).filter(function (k) { return deck[k]; });
  var empty = document.querySelector("[data-review-empty]"), main = document.querySelector("[data-review]");
  if (!ids.length) { empty.hidden = false; main.hidden = true; return; }
  function counts() {
    var boxes = [0, 0, 0, 0, 0], now = Date.now(), due = 0;
    ids.forEach(function (k) { var c = s.deck[k]; boxes[c.b - 1]++; if (c.due <= now) due++; });
    boxes.forEach(function (n, i) { document.querySelector('[data-box="' + (i + 1) + '"]').textContent = n; });
    document.querySelector("[data-due-count]").textContent = due;
    document.querySelector("[data-start-review]").disabled = !due;
    updateDue();
    return due;
  }
  counts();
  var byLesson = {};
  ids.forEach(function (k) { var src = s.deck[k].src || deck[k].src; (byLesson[src] = byLesson[src] || []).push(k); });
  var titles = {}; (COURSE.lessons || []).forEach(function (l) { titles[l.id] = l.t; });
  function label(src) { return titles[src] ? "Lesson " + src.replace("-", ".") + " · " + zhSpan(titles[src]) : /^u\d/.test(src) ? "Unit " + src.slice(1) + " test" : src === "tones" ? "Tone gym" : esc(src); }
  document.querySelector("[data-card-list]").innerHTML = Object.keys(byLesson).sort().map(function (src) {
    return '<details class="model"><summary>' + label(src) + " (" + byLesson[src].length + ')</summary><div><ul class="vocab">' +
      byLesson[src].map(function (k) { var c = deck[k]; return "<li>" + playBtn(c.a) + '<span><span class="zh" lang="zh-Hans">' + esc(c.z) + '</span> <span class="py" lang="zh-Latn-pinyin">' + esc(c.py) + '</span><span class="en">' + esc(c.en) + " · " + KIND_LABEL[c.k] + " · box " + s.deck[k].b + "</span></span></li>"; }).join("") +
      "</ul></div></details>";
  }).join("");

  var session = document.querySelector("[data-session]"), queue = [], cur = null, right = 0, seen = 0;
  function mode() { var r = document.querySelector('input[name="rmode"]:checked'); return r ? r.value : "read"; }
  function start(all) {
    var now = Date.now();
    queue = ids.filter(function (k) { return all || s.deck[k].due <= now; });
    queue.sort(function (a, b) { return s.deck[a].b - s.deck[b].b || Math.random() - 0.5; });
    queue = queue.slice(0, 20);
    right = 0; seen = 0;
    session.hidden = false;
    nextCard();
    session.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
  }
  function nextCard() {
    cur = queue.shift();
    if (!cur) {
      session.innerHTML = '<div class="card-flash"><p class="front-en">Session done: ' + right + " of " + seen + ' known.</p><p class="muted">Cards you missed come back today; the others move up a box.</p><div class="btn-row" style="justify-content:center"><a class="btn btn-secondary" href="index.html">Course map</a></div></div>';
      counts();
      return;
    }
    var c = deck[cur], read = mode() === "read" || c.k === "char";
    var front = read
      ? '<p class="front kai" lang="zh-Hans">' + esc(c.z) + "</p><p class=\"muted\">" + (c.k === "char" ? "Its sound and meaning?" : "What does it mean? Say it aloud.") + "</p>"
      : '<p class="front-en">' + esc(c.en) + '</p><p class="muted">Say it in Chinese, then check.</p>';
    session.innerHTML = '<div class="card-flash"><p class="small muted">' + KIND_LABEL[c.k] + " · card " + (seen + 1) + " · " + queue.length + " left after this</p>" + front +
      '<div class="back" hidden><p class="zh back-zh" lang="zh-Hans">' + esc(c.z) + '</p><p class="py back-py" lang="zh-Latn-pinyin">' + esc(c.py) + '</p><p class="en" style="margin:4px 0 0">' + esc(c.en) + "</p>" + (c.f ? '<p class="small muted">Pattern: ' + esc(c.f) + "</p>" : "") + '<p style="margin-top:var(--s3)">' + playBtn(c.a) + "</p></div>" +
      '<div class="btn-row" style="justify-content:center" data-flip-row><button class="btn btn-primary" type="button" data-flip>Show answer</button></div>' +
      '<div class="btn-row" style="justify-content:center" data-grade-row hidden><button class="btn btn-secondary" type="button" data-knew="0">✕ I didn\'t know it</button><button class="btn btn-primary" type="button" data-knew="1">✓ I knew it</button></div></div>';
    session.querySelector("[data-flip]").focus();
  }
  session.addEventListener("click", function (e) {
    if (e.target.closest("[data-flip]")) {
      session.querySelector(".back").hidden = false;
      session.querySelector("[data-flip-row]").hidden = true;
      session.querySelector("[data-grade-row]").hidden = false;
      if (Audio_.has(deck[cur].a)) Audio_.play(deck[cur].a);
      session.querySelector('[data-knew="1"]').focus();
    }
    var k = e.target.closest("[data-knew]");
    if (k) { var knew = k.dataset.knew === "1"; Store.review(cur, knew); seen++; if (knew) right++; s = Store.load(); nextCard(); }
  });
  document.querySelector("[data-start-review]").addEventListener("click", function () { start(false); });
  document.querySelector("[data-start-all]").addEventListener("click", function () { start(true); });
}
function playBtn(id) {
  return '<button class="play" type="button" data-audio="' + id + '"' + (Audio_.has(id) ? "" : " data-missing") + ' aria-label="Listen">' + playIcons() + "</button>";
}
function playIcons() {
  return '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';
}
