// 句型 Patterns: say-it-in-Chinese practice with the patterns of finished lessons.
function initPatterns() {
  var st = window.STRUCTURES || [], s = Store.load();
  function unlocked(x) { var l = s.lessons[x.lesson]; return l && l.done; }
  document.querySelectorAll("[data-lock]").forEach(function (el) {
    var ok = s.lessons[el.dataset.lock] && s.lessons[el.dataset.lock].done;
    el.className = "status " + (ok ? "done" : "");
    el.textContent = ok ? "· Unlocked" : "· Practice unlocks when you finish that lesson";
  });
  var box = document.querySelector("[data-pat-session]");
  document.querySelector("[data-pat-start]").addEventListener("click", function () {
    var pool = [];
    st.filter(unlocked).forEach(function (x) { x.ex.forEach(function (e) { pool.push({ s: x, e: e }); }); });
    box.hidden = false;
    if (!pool.length) {
      box.innerHTML = '<div class="callout info"><p>No patterns unlocked yet. Finish a lesson (its last step, <span lang="zh-Hans">我会了吗</span>) to unlock its pattern. Until then, you can listen to the examples on this page.</p></div>';
      return;
    }
    pool.sort(function () { return Math.random() - 0.5; });
    pool = pool.slice(0, 10);
    var i = 0, right = 0;
    function render() {
      if (i >= pool.length) { box.innerHTML = '<div class="card-flash"><p class="front-en">' + right + " of " + pool.length + ' right.</p><p class="muted">A few minutes a day and the patterns become automatic.</p></div>'; return; }
      var p = pool[i];
      box.innerHTML = '<div class="exercise"><header><h3><span class="kind">' + (i + 1) + " of " + pool.length + " · " + escMixed(p.s.f) + "</span>" + escMixed(p.e.en) + "</h3></header>" +
        '<div class="item say"><div class="btn-row">' + (SR ? '<button class="btn btn-secondary btn-sm mic" type="button" data-amic>Say it</button>' : "") +
        '<input type="text" lang="zh-Hans" autocomplete="off" spellcheck="false" aria-label="Type it in Chinese" placeholder="Type it in Chinese" style="flex:1;min-width:10ch"><button class="btn btn-ghost btn-sm" type="button" data-acheck>Check</button></div>' +
        '<div class="heard" aria-live="polite"></div><div class="answer" hidden><div class="ex">' + playBtn(p.e.a) + '<span><span class="zh" lang="zh-Hans">' + esc(p.e.zh[0]) + '</span> <span class="py" lang="zh-Latn-pinyin">' + esc(p.e.py[0]) + '</span></span></div></div><div class="fb" aria-live="polite"></div></div>' +
        '<div class="ex-actions"><button class="btn btn-ghost btn-sm" type="button" data-areveal>Show answer</button><button class="btn btn-primary btn-sm" type="button" data-anext hidden>Next</button></div></div>';
      var inp = box.querySelector("input");
      inp.focus();
      function result(g) {
        box.querySelector(".answer").hidden = false;
        box.querySelector("[data-anext]").hidden = false;
        box.querySelector("[data-areveal]").hidden = true;
        feedback(box.querySelector(".fb"), g === "tones" ? "almost" : g, g === "no" ? " Listen to the model and say it again." : g === "tones" ? " Check the tones." : "");
        if (g !== "no") right++;
        if (Audio_.has(p.e.a)) Audio_.play(p.e.a);
        box.querySelector("[data-anext]").focus();
      }
      box.querySelector("[data-acheck]").onclick = function () {
        if (!inp.value.trim()) return;
        var g = grade(inp.value, p.e.zh, p.e.py);
        if (g === "no" && HAN.test(inp.value) && gradeSpoken(inp.value, p.e.zh) !== "no") g = "almost";
        result(g);
      };
      inp.onkeydown = function (e) { if (e.key === "Enter" && !e.isComposing) box.querySelector("[data-acheck]").click(); };
      box.querySelector("[data-areveal]").onclick = function () { result("no"); };
      box.querySelector("[data-anext]").onclick = function () { i++; render(); };
      var mic = box.querySelector("[data-amic]");
      if (mic) mic.onclick = function () {
        mic.classList.add("listening"); box.querySelector(".heard").textContent = "Listening…";
        var r = listen(function (alts) { inp.value = alts[0]; box.querySelector(".heard").innerHTML = 'I heard: <span lang="zh-Hans">' + esc(alts[0]) + "</span>. Correct it if needed, then press Check."; inp.focus(); },
          function (err) { mic.classList.remove("listening"); if (err && err !== "aborted") box.querySelector(".heard").textContent = "Speech recognition isn't available right now. Type it instead."; });
        if (!r) { mic.classList.remove("listening"); box.querySelector(".heard").textContent = "Speech recognition isn't available. Type it instead."; }
      };
    }
    render();
  });
}
