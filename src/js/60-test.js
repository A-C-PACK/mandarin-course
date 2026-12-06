// Unit tests and level exams: auto-scored sections, results, missed items to Review.
function initTest(root) {
  var data = JSON.parse(document.getElementById("test-data").textContent);
  var results = {};
  Exercises.init(document, data.exercises, function (idx, score, max) { results[idx] = { s: score, m: max }; }, root);
  var btn = document.querySelector("[data-finish-test]"), out = document.querySelector("[data-results]");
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
