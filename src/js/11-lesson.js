// Lesson page: one step at a time, saved position, review feeding, self-check, finish.
function initLesson(root) {
  var data = JSON.parse(document.getElementById("lesson-data").textContent);
  var id = data.id, L = Store.lesson(id);
  var steps = document.querySelectorAll(".step"), total = steps.length;
  var panel = document.getElementById("steps-panel"), toggle = document.querySelector("[data-steps-toggle]");
  var names = data.steps;

  function show(n, focus) {
    n = Math.max(1, Math.min(total, n | 0));
    steps.forEach(function (s) { s.classList.toggle("active", +s.dataset.step === n); });
    Audio_.stop();
    L = Store.lesson(id);
    L.step = n; L.maxStep = Math.max(L.maxStep || 1, n);
    var s = Store.load();
    s.last = { href: "lesson/" + id + ".html#step-" + n, label: id.replace("-", ".") + " " + data.title + " · Step " + n + ": " + names[n - 1][1], at: Date.now(), lesson: id };
    Store.save();
    document.querySelectorAll(".steps-list a").forEach(function (a) {
      var k = +a.dataset.go;
      if (k === n) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
      a.parentNode.classList.toggle("done", k !== n && k <= (L.maxStep || 1));
    });
    document.querySelectorAll(".segbar i").forEach(function (i, k) { i.className = k + 1 === n ? "cur" : (k + 1 <= L.maxStep ? "done" : ""); });
    var lab = document.querySelector("[data-step-label]"), nm = document.querySelector("[data-step-name]");
    if (lab) lab.textContent = "Step " + n + " of " + total;
    if (nm) nm.innerHTML = '<span lang="zh-Hans" class="zh-label">' + esc(names[n - 1][0]) + '</span> <span class="en-label">' + esc(names[n - 1][1]) + "</span>";
    initTableHints();
    if (panel) { panel.classList.remove("open"); if (toggle) toggle.setAttribute("aria-expanded", "false"); }
    if (location.hash !== "#step-" + n) history.replaceState(null, "", "#step-" + n);
    if (focus) {
      var h = document.querySelector("#step-" + n + " h2");
      var top = document.querySelector(".lesson-layout").getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion() ? "auto" : "smooth" });
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
  }

  // 复习 cards join the deck when the learner COMPLETES the Words (4) or Characters (5) step, not when they open it
  // (Audit 02 §7: browsing steps 4–5 of three lessons left 111 cards due). A step is complete when every exercise
  // in it is answered, or when the learner presses Next at its bottom; jumping there by the step rail doesn't count.
  // Finishing the lesson still adds everything. Progress files are unchanged (the deck format is the same).
  function completeStep(n) {
    var added = 0;
    if (n === 4) { added = Store.addCards(data.vocab, id); if (added) toast(added + " words added to your review deck."); }
    if (n === 5) { added = Store.addCards(data.chars, id); if (added) toast(added + " characters added to your review deck."); }
    if (added) updateDue();
  }
  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (!g) return;
    e.preventDefault();
    var from = g.closest(".step-nav") && g.closest(".step");
    if (from && +g.dataset.go > +from.dataset.step) completeStep(+from.dataset.step);
    show(+g.dataset.go, true);
  });
  if (toggle) toggle.addEventListener("click", function () {
    var open = panel.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  window.addEventListener("hashchange", function () { var m = location.hash.match(/step-(\d)/); if (m) show(+m[1], true); });

  // Characters / pinyin line / English toggles for each dialogue (and English for the word list)
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle-zh], [data-toggle-en], [data-toggle-pyl]");
    if (!t) return;
    var pl = t.closest(".player"), box = pl.nextElementSibling;
    while (box && !box.hasAttribute("data-dialogue") && !box.hasAttribute("data-vocab")) box = box.nextElementSibling;
    if (!box) return;
    var on = t.getAttribute("aria-pressed") !== "true";
    t.setAttribute("aria-pressed", String(on));
    if (t.hasAttribute("data-toggle-zh")) box.classList.toggle("hide-zh", !on);
    else if (t.hasAttribute("data-toggle-pyl")) box.classList.toggle("show-pyl", on);
    else box.classList.toggle(box.hasAttribute("data-vocab") ? "hide-en-v" : "hide-en", !on);
  });

  Exercises.init(document, data.exercises, function (idx, score, max, sec) {
    var l = Store.lesson(id); l.ex[idx] = { s: score, m: max }; Store.save();
    var st = sec && sec.closest && sec.closest(".step");
    if (st && Array.prototype.every.call(st.querySelectorAll(".exercise[data-ex]"), function (x) { return l.ex[+x.dataset.ex]; })) completeStep(+st.dataset.step);
  }, root);

  // self-check
  var sc = document.querySelector("[data-selfcheck]");
  if (sc) sc.querySelectorAll("[data-sc]").forEach(function (li) {
    var i = +li.dataset.sc;
    li.querySelectorAll(".chip").forEach(function (c) {
      if (L.sc && L.sc[i] != null) c.setAttribute("aria-pressed", String(+c.dataset.v === L.sc[i]));
      c.addEventListener("click", function () {
        li.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        c.setAttribute("aria-pressed", "true");
        var l = Store.lesson(id); l.sc = l.sc || []; l.sc[i] = +c.dataset.v; Store.save();
      });
    });
  });
  var fin = document.querySelector("[data-finish]");
  if (fin) fin.addEventListener("click", function () {
    var l = Store.lesson(id), n = document.querySelectorAll("[data-sc]").length;
    var rated = (l.sc || []).filter(function (v) { return v != null; }).length;
    if (rated < n) { toast("Rate each statement first (" + rated + " of " + n + " done)."); return; }
    l.done = true; l.doneAt = Date.now();
    var phrases = Array.prototype.map.call(document.querySelectorAll(".item.say[data-card]"), function (x) { return x.dataset.card; });
    var weak = (l.sc || []).some(function (v) { return v < 2; });
    Store.addCards(data.vocab.concat(data.chars, phrases, data.patterns), id, false);
    if (weak) Store.addCards(phrases.concat(data.patterns), id, true);
    var s = Store.load();
    s.last = { href: data.next.replace(/^\.\.\//, "").replace(/^(\d+-\d+\.html)$/, "lesson/$1"), label: "Next: " + (data.next.indexOf("test/") >= 0 ? "the unit test" : data.next.indexOf("lesson") >= 0 || /^\d/.test(data.next) ? "the next lesson" : "the course map"), at: Date.now(), lesson: id, finished: true };
    Store.save();
    var yes = (l.sc || []).filter(function (v) { return v === 2; }).length;
    document.querySelector("[data-summary-text]").textContent = "You rated " + yes + " of " + n + " goals as achieved." + (weak ? " The phrases for the others are due in Review today." : " Your new words, characters and phrases are in Review.");
    document.querySelector("[data-summary]").hidden = false;
    document.querySelector("[data-finish-row]").hidden = true;
    updateDue();
    document.querySelector("[data-summary] a").focus();
  });
  if (L.done) {
    var sum = document.querySelector("[data-summary]");
    if (sum) { document.querySelector("[data-summary-text]").textContent = "You finished this lesson. You can go through any step again."; sum.hidden = false; document.querySelector("[data-finish-row]").hidden = true; }
  }

  var m = location.hash.match(/step-(\d)/);
  var start = m ? +m[1] : (L.done ? 1 : L.step || 1);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  show(start, start > 1);
  if (start === 1) { window.scrollTo(0, 0); window.addEventListener("load", function () { setTimeout(function () { window.scrollTo(0, 0); }, 0); }); }
}
