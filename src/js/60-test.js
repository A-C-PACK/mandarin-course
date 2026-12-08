// Unit tests and level exams: auto-scored sections, results, missed items to Review.
function initTest(root) {
  var data = JSON.parse(document.getElementById("test-data").textContent);
  var results = {};
  Exercises.init(document, data.exercises, function (idx, score, max) { results[idx] = { s: score, m: max }; }, root);
  var btn = document.querySelector("[data-finish-test]"), out = document.querySelector("[data-results]");
  if (data.exam) { lazyPics(); initTimer(); btn.addEventListener("click", function () { examResults(data, results, btn, out); }); return; }
  btn.addEventListener("click", function () {
    var total = 0, max = 0, bySection = {}, pending = 0;
    data.exercises.forEach(function (ex, i) {
      if (ex.type === "build" || ex.type === "write") return;
      var r = results[i], sec = data.sections[i], m = (ex.items || []).length;
      if (!r) pending++;
      var sc = r ? r.s : 0;
      total += sc; max += m;
      bySection[sec] = bySection[sec] || { s: 0, m: 0 };
      bySection[sec].s += sc; bySection[sec].m += m;
    });
    if (pending && !btn.dataset.confirmed) {
      btn.dataset.confirmed = "1";
      toast(pending + " exercise" + (pending > 1 ? "s are" : " is") + " not finished. Press the button again to see your results anyway.");
      return;
    }
    var missed = [];
    document.querySelectorAll(".item[data-card]").forEach(function (it) {
      var bad = it.querySelector(".opt.wrong, .gap.wrong, .gap.almost, .feedback.no, .tone-opt.wrong") || (!it.dataset.done && !it.querySelector(".feedback"));
      if (bad) missed.push(it.dataset.card);
    });
    Store.addCards(missed, data.id, true);
    var pct = max ? Math.round(100 * total / max) : 0;
    var s = Store.load(), prev = s.tests[data.id];
    s.tests[data.id] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, at: Date.now() };
    Store.save();
    updateDue();
    out.hidden = false;
    out.innerHTML = '<h2>Your results</h2><p class="score-big">' + pct + "%</p><p>" + total + " of " + max + " points on the auto-scored parts. " +
      (pct >= 70 ? "<b>Passed.</b> You have reached the goals of this " + (data.exam ? "level" : "unit") + "." : "Not yet at 70%. Review the lessons for the sections below, then try again.") + "</p>" +
      '<table><thead><tr><th scope="col">Section</th><th scope="col">Score</th></tr></thead><tbody>' +
      Object.keys(bySection).map(function (k) { var b = bySection[k]; return "<tr><td>" + esc(k) + "</td><td>" + b.s + " / " + b.m + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<p style="margin-top:var(--s4)">' + (missed.length ? missed.length + ' items you missed are now due in <a href="../review.html"><span lang="zh-Hans">复习</span> Review</a>.' : "No missed items: nothing new for Review.") +
      " Writing and speaking are checked with your own checklists above.</p>" +
      '<div class="btn-row"><a class="btn btn-primary" href="' + data.next + '">' + esc(data.nextLabel) + '</a><a class="btn btn-secondary" href="../index.html">Course map</a></div>';
    out.scrollIntoView({ block: "start" });
    out.setAttribute("tabindex", "-1"); out.focus({ preventScroll: true });
  });
}

// ---------- level exams ----------
// Timer (WCAG 2.2.1: it can be paused and extended, and running out only tells you; it never locks the paper).
function initTimer() {
  var box = document.querySelector("[data-timer]");
  if (!box) return;
  var left = +box.dataset.timer * 60, tick = null, go = box.querySelector("[data-timer-go]"), more = box.querySelector("[data-timer-more]");
  var clock = box.querySelector("[data-clock]"), label = box.querySelector("[data-clock-label]"), status = box.querySelector("[data-timer-status]");
  function show() {
    var m = Math.floor(Math.max(left, 0) / 60), sec = Math.max(left, 0) % 60;
    clock.textContent = m + ":" + (sec < 10 ? "0" : "") + sec;
    label.textContent = left > 0 ? m + " min " + sec + " s left" : "Time's up";
  }
  function say(t) { status.textContent = t; }
  function stop() { if (!tick) return; clearInterval(tick); tick = null; go.innerHTML = go.innerHTML.replace("Pause", "Resume"); }
  go.addEventListener("click", function () {
    if (tick) { stop(); say("Timer paused."); return; }
    more.hidden = false;
    go.innerHTML = go.innerHTML.replace(/Resume|Start the timer/, "Pause");
    say("Timer started: " + Math.ceil(left / 60) + " minutes.");
    tick = setInterval(function () {
      left--; show();
      if (left === 300) say("Five minutes left.");
      if (left <= 0) { stop(); box.classList.add("over"); say("Time's up. You can finish the question you're on, then press Hand in and see my results."); toast("Time's up."); }
    }, 1000);
  });
  more.addEventListener("click", function () { left += 300; box.classList.remove("over"); show(); say("Five minutes added."); });
  box.timerStop = function () { stop(); go.hidden = true; more.hidden = true; label.textContent = "Handed in"; };
  show();
}
// Exam pictures carry data-src: load each one when it comes within about a screen of the viewport.
function lazyPics() {
  var imgs = document.querySelectorAll("img[data-src]");
  function show(img) { if (img.dataset.srcset) img.srcset = img.dataset.srcset; img.src = img.dataset.src; img.removeAttribute("data-src"); }
  if (!("IntersectionObserver" in window)) { imgs.forEach(show); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }); }, { rootMargin: "800px 0px" });
  window.addEventListener("load", function () { imgs.forEach(function (img) { io.observe(img); }); });
}
function examResults(data, results, btn, out) {
  var root = document;
  // handed in already: the button now just takes you back to the results (the paper is marked once)
  if (btn.dataset.done) { out.scrollIntoView({ block: "start" }); out.focus({ preventScroll: true }); return; }
  var left = Exercises.unanswered(root);
  if (left && !btn.dataset.confirmed) {
    btn.dataset.confirmed = "1";
    toast(left + " question" + (left > 1 ? "s have" : " has") + " no answer. Press the button again to hand in anyway.");
    return;
  }
  var timer = document.querySelector("[data-timer]");
  if (timer && timer.timerStop) timer.timerStop();
  Exercises.handIn(root);
  out.setAttribute("aria-live", "off");   // the results get focus (below), so they're read once
  var sc = data.scoring || { points: 100, max: 200, pass: 120 };
  var secs = {}, order = [], parts = [], missed = [];
  document.querySelectorAll("[data-exam] .exercise[data-ex]").forEach(function (sec) {
    var i = +sec.dataset.ex, ex = data.exercises[i], r = results[i];
    if (!ex || ex.type !== "choice") return;
    var name = data.sections[i], n = (ex.items || []).length, right = r ? r.s : 0;
    if (!secs[name]) { secs[name] = { s: 0, m: 0 }; order.push(name); }
    secs[name].s += right; secs[name].m += n;
    var refs = {};
    sec.querySelectorAll(".item").forEach(function (it) {
      if (it.querySelector(".opt.wrong") || it.dataset.unanswered) {
        (it.dataset.ref || "").split(",").filter(Boolean).forEach(function (x) { refs[x] = 1; });
        if (it.dataset.card) missed.push(it.dataset.card);
      }
    });
    parts.push({ sec: name, title: data.parts[i], s: right, m: n, refs: Object.keys(refs) });
  });
  Store.addCards(missed, data.id, true);
  var total = 0;
  order.forEach(function (k) { var b = secs[k]; b.pts = b.m ? Math.round(sc.points * b.s / b.m) : 0; total += b.pts; });
  var passed = total >= sc.pass, pct = Math.round(100 * total / sc.max);
  var s = Store.load(), prev = s.tests[data.id];
  s.tests[data.id] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, at: Date.now(), pass: Math.round(100 * sc.pass / sc.max) };
  Store.save();
  updateDue();
  var lessonLink = function (x) { return '<a href="../lesson/' + esc(x) + '.html">' + esc(x.replace("-", ".")) + "</a>"; };
  out.hidden = false;
  out.innerHTML = "<h2>Your results</h2>" +
    '<p class="score-big">' + total + ' <span class="score-of">/ ' + sc.max + "</span></p>" +
    "<p>" + order.map(function (k) { return esc(k) + " " + secs[k].pts + " / " + sc.points; }).join(" · ") + ". " +
    (passed ? "<b>Passed</b> (" + sc.pass + " needed). You have reached HSK 1 on this sample paper." : "Not yet at " + sc.pass + ". Review the lessons listed below, then try again.") + "</p>" +
    '<table class="exam-breakdown"><caption>Each part, and the lessons to review for what you missed</caption><thead><tr><th scope="col">Part</th><th scope="col">Right</th><th scope="col">Review</th></tr></thead><tbody>' +
    parts.map(function (p) { return "<tr><th scope=\"row\">" + esc(p.sec) + ": " + esc(p.title) + "</th><td>" + p.s + " / " + p.m + "</td><td>" + (p.refs.length ? "Lesson " + p.refs.sort().map(lessonLink).join(", ") : "Nothing to review") + "</td></tr>"; }).join("") + "</tbody></table>" +
    '<p style="margin-top:var(--s4)">' + (missed.length ? missed.length + ' items you missed are now due in <a href="../review.html"><span lang="zh-Hans">复习</span> Review</a>.' : "No missed items: nothing new for Review.") +
    " Every answer above now shows why it is right or wrong. The speaking part is checked with your own checklist.</p>" +
    '<div class="btn-row"><a class="btn btn-primary" href="' + data.next + '">' + esc(data.nextLabel) + "</a>" + (data.next === "../index.html" ? "" : '<a class="btn btn-secondary" href="../index.html">Course map</a>') + "</div>";
  out.scrollIntoView({ block: "start" });
  out.setAttribute("tabindex", "-1"); out.focus({ preventScroll: true });
  btn.dataset.done = "1";
  btn.textContent = "Back to my results";
}
