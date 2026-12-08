// Home, unit and progress pages: lesson statuses, "continue", export/import.
function lessonStatus(id) {
  var l = Store.load().lessons[id];
  if (!l) return "new";
  return l.done ? "done" : "doing";
}
var STATUS_TEXT = { done: "Done", doing: "In progress", "new": "New" };

function updateDue() {
  var n = Store.dueCount();
  document.querySelectorAll("[data-due]").forEach(function (b) { b.textContent = n; b.hidden = !n; b.setAttribute("aria-label", n + " cards due"); });
}

function paintStatuses() {
  var tpl = document.getElementById("st-icons");
  document.querySelectorAll("[data-status]").forEach(function (el) {
    var key = el.dataset.status, st;
    if (key.indexOf("test-") === 0) { var t = Store.load().tests[key.slice(5)]; st = t ? (t.best >= (t.pass || 70) ? "done" : "doing") : "new"; }
    else st = lessonStatus(key);
    if (el.classList.contains("st") && tpl) {
      el.className = "st st-" + st;
      el.innerHTML = tpl.content.querySelector('[data-k="' + st + '"]').innerHTML + '<span class="st-text">' + STATUS_TEXT[st] + "</span>";
    } else {
      el.className = "status " + st;
      el.textContent = st === "new" ? "" : STATUS_TEXT[st];
    }
  });
}

function initHome() {
  paintStatuses();
  document.querySelectorAll(".unit-card[data-lessons]").forEach(function (card) {
    var ids = card.dataset.lessons.split(",").filter(Boolean), done = ids.filter(function (i) { return lessonStatus(i) === "done"; }).length;
    var bar = card.querySelector("[data-unit-bar]"), cnt = card.querySelector("[data-unit-count]");
    if (bar) bar.style.width = (ids.length ? 100 * done / ids.length : 0) + "%";
    if (cnt) cnt.textContent = done + " of " + ids.length + (ids.length === 1 ? " lesson" : " lessons");
  });
  var s = Store.load();
  if (s.last && s.last.href) {
    var box = document.querySelector("[data-continue]");
    box.hidden = false;
    box.querySelector("[data-continue-label]").textContent = s.last.label;
    box.querySelector("[data-continue-link]").href = s.last.href;
    var start = document.querySelector("[data-start] .btn-primary");
    if (start) start.remove();
  }
}

function initProgress() {
  var s = Store.load(), ids = (COURSE.lessons || []).map(function (l) { return l.id; });
  var done = ids.filter(function (i) { return lessonStatus(i) === "done"; }).length;
  var cards = Object.keys(s.deck).length, due = Store.dueCount(), tests = Object.keys(s.tests).length;
  document.querySelector("[data-stats]").innerHTML =
    '<div class="stat"><b>' + done + " / " + ids.length + "</b><span>lessons finished</span></div>" +
    '<div class="stat"><b>' + tests + "</b><span>tests taken</span></div>" +
    '<div class="stat"><b>' + cards + "</b><span>cards in Review</span></div>" +
    '<div class="stat"><b>' + due + "</b><span>cards due now</span></div>";
  var LBL = ['<span class="tag-no">Not yet</span>', '<span class="tag-almost">Almost</span>', '<span class="tag-yes">I can</span>'];
  document.querySelectorAll("[data-cando]").forEach(function (td) {
    var l = s.lessons[td.dataset.cando];
    if (!l || !l.sc || !l.sc.length) return;
    var v = l.sc.filter(function (x) { return x != null; });
    if (!v.length) return;
    var avg = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
    td.innerHTML = LBL[avg >= 1.75 ? 2 : avg >= 0.9 ? 1 : 0];
  });
  document.querySelectorAll("[data-test-score]").forEach(function (td) {
    var t = s.tests[td.dataset.testScore];
    if (t) td.innerHTML = '<span class="' + (t.best >= (t.pass || 70) ? "tag-yes" : "tag-almost") + '">' + t.best + "%</span>";
  });
  var g = s.gym, heard = 0, right = 0;
  Object.keys(g.conf).forEach(function (t) { var row = g.conf[t]; heard += row.reduce(function (a, b) { return a + b; }, 0); right += row[t - 1]; });
  var gs = document.querySelector("[data-gym-summary]");
  if (gs && heard) gs.innerHTML = "You've named the tone of " + heard + " syllables, " + Math.round(100 * right / heard) + '% right. See <a href="tones.html#ear">Your ear</a> in the tone gym for what you mix up.';
  document.querySelector("[data-export]").addEventListener("click", function () {
    var blob = new Blob([Store.exportJSON()], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kaikou-shuo-progress-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Progress exported.");
  });
  var msg = document.querySelector("[data-import-msg]");
  document.querySelector("[data-import]").addEventListener("change", function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try { Store.merge(JSON.parse(r.result)); msg.textContent = "Imported. Your progress now includes the file's lessons, tests and cards."; setTimeout(function () { location.reload(); }, 1200); }
      catch (err) { msg.textContent = "That file couldn't be imported: " + err.message; }
    };
    r.readAsText(f);
  });
  document.querySelector("[data-reset]").addEventListener("click", function () {
    if (confirm("Delete all your progress in this browser? This can't be undone.")) { Store.reset(); location.reload(); }
  });
}
function initUnit() { paintStatuses(); }
