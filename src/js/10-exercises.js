// Exercise engine: choice (also listen, pinyin ↔ character), gap, order, match, say, tone, write.
// Shared by lessons and tests. Markup comes from build/exercises.mjs; keys from the page's JSON.
var Exercises = (function () {
  var onScore = function () {};
  var ROOT = "";

  function scoreBox(sec, score, max) {
    var s = sec.querySelector(".ex-score");
    if (s) s.textContent = score + " of " + max + (score === max ? " · all right" : "");
    var retry = sec.querySelector("[data-retry]");
    if (retry) retry.hidden = false;
  }
  function langOf(l) { return l === "zh" ? "zh-Hans" : l === "py" ? "zh-Latn-pinyin" : "en"; }

  // Marks one choice item: k is the chosen option, or -1 when a level exam is handed in with the item unanswered.
  function markChoice(item, it, k) {
    item.dataset.done = "1";
    var ok = k === it.answer, o = k >= 0 ? item.querySelector('.opt[data-opt="' + k + '"]') : null;
    item.querySelectorAll(".opt").forEach(function (x) {
      x.disabled = true;
      if (+x.dataset.opt === it.answer) x.classList.add("correct");
    });
    if (o && !ok) o.classList.add("wrong");
    if (o) o.setAttribute("aria-pressed", "true");
    if (k < 0) item.dataset.unanswered = "1";
    var why = ok ? it.why : k >= 0 ? (it.whyWrong[k] || it.why) : "Not answered. " + it.why;
    feedback(item.querySelector(".fb"), ok ? "ok" : "no", (why ? " " + why : "") + (ok ? "" : ' <span class="muted">Answer: <span lang="' + langOf(it.lang) + '">' + esc(it.options[it.answer]) + "</span></span>"));
    var tr = item.querySelector("details.transcript"); if (tr) tr.open = true;
    return ok;
  }
  function choice(sec, d, idx) {
    var answered = 0, right = 0;
    // A level exam marks nothing until it is handed in (Exercises.handIn): a click only selects, and can be changed.
    var exam = !!sec.closest("[data-exam]");
    sec.querySelectorAll(".item").forEach(function (item) {
      var it = d.items[+item.dataset.i];
      item.querySelectorAll(".opt").forEach(function (o) {
        if (exam) o.setAttribute("aria-pressed", "false");
        o.addEventListener("click", function () {
          if (item.dataset.done) return;
          var k = +o.dataset.opt;
          if (exam) {
            item.dataset.sel = k;
            item.querySelectorAll(".opt").forEach(function (x) { x.setAttribute("aria-pressed", String(x === o)); });
            return;
          }
          var ok = markChoice(item, it, k);
          answered++; if (ok) right++;
          if (answered === d.items.length) { scoreBox(sec, right, d.items.length); onScore(idx, right, d.items.length, sec); }
        });
      });
    });
  }
  /** Level exams: how many choice items have no answer yet. */
  function unanswered(root) {
    return root.querySelectorAll("[data-exam] .exercise[data-ex] .item:not([data-sel]):not([data-done])").length;
  }
  /** Level exams: mark every choice item at once (unanswered ones count as wrong) and report each exercise's score. */
  function handIn(root) {
    // one announcement for the whole paper (the results), not one per item and per part
    root.querySelectorAll("[data-exam] [aria-live]").forEach(function (el) { el.setAttribute("aria-live", "off"); });
    root.querySelectorAll("[data-exam] .exercise[data-ex]").forEach(function (sec) {
      var idx = +sec.dataset.ex, d = DATA[idx];
      if (!d || d.type !== "choice") return;
      var right = 0;
      sec.querySelectorAll(".item").forEach(function (item) {
        if (item.dataset.done) return;
        if (markChoice(item, d.items[+item.dataset.i], item.dataset.sel != null ? +item.dataset.sel : -1)) right++;
      });
      var s = sec.querySelector(".ex-score");
      if (s) s.textContent = right + " of " + d.items.length;
      onScore(idx, right, d.items.length, sec);
    });
  }

  function gap(sec, d, idx) {
    sec.querySelector("[data-check]").addEventListener("click", function () {
      var right = 0;
      sec.querySelectorAll(".item").forEach(function (item) {
        var it = d.items[+item.dataset.i], worst = "ok";
        item.querySelectorAll(".gap").forEach(function (inp, g) {
          var acc = it.answers[g] || it.answers[0];
          var r = grade(inp.value, acc, it.py ? it.py[g] : null);
          inp.classList.remove("correct", "wrong", "almost");
          inp.classList.add(r === "ok" ? "correct" : r === "tones" ? "almost" : "wrong");
          inp.setAttribute("aria-invalid", r === "ok" ? "false" : "true");
          if (r === "no") worst = "no"; else if (r === "tones" && worst === "ok") worst = "tones";
        });
        var full = it.text.split("___").map(function (p, i, arr) { return i < arr.length - 1 ? esc(p) + "<b>" + esc((it.answers[i] || it.answers[0])[0]) + "</b>" : esc(p); }).join("");
        var line = ' <span lang="zh-Hans">' + full + "</span>";
        if (worst === "ok") { right++; feedback(item.querySelector(".fb"), "ok", it.why ? " " + it.why : ""); }
        else if (worst === "tones") feedback(item.querySelector(".fb"), "almost", " The syllables are right; check the tones." + line);
        else feedback(item.querySelector(".fb"), "no", (it.why ? " " + it.why : "") + line);
      });
      scoreBox(sec, right, d.items.length);
      onScore(idx, right, d.items.length, sec);
    });
    sec.querySelectorAll(".gap").forEach(function (inp) {
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); sec.querySelector("[data-check]").click(); } });
    });
  }

  function order(sec, d, idx) {
    sec.querySelectorAll(".item").forEach(function (item) {
      var pool = item.querySelector("[data-pool]"), ans = item.querySelector("[data-answer]");
      item.addEventListener("click", function (e) {
        var t = e.target.closest(".tile");
        if (!t || item.dataset.locked) return;
        (t.parentNode === pool ? ans : pool).appendChild(t);
        t.focus();
      });
    });
    sec.querySelector("[data-check]").addEventListener("click", function () {
      var right = 0;
      sec.querySelectorAll(".item").forEach(function (item) {
        var it = d.items[+item.dataset.i];
        var built = Array.prototype.map.call(item.querySelectorAll("[data-answer] .tile"), function (t) { return t.dataset.t; });
        var ok = [it.answer].concat(it.alt).some(function (a) { return a.join("|") === built.join("|"); });
        if (ok) { right++; feedback(item.querySelector(".fb"), "ok", it.why ? " " + it.why : ""); }
        else feedback(item.querySelector(".fb"), "no", (it.why ? " " + it.why : "") + " " + zhSpan(it.full));
      });
      scoreBox(sec, right, d.items.length);
      onScore(idx, right, d.items.length, sec);
    });
  }

  function match(sec, d, idx) {
    var sel = null, paired = 0, misses = 0, fb = sec.querySelector(".fb");
    sec.querySelectorAll(".mbtn").forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        if (b.classList.contains("paired")) return;
        if (!sel || sel.dataset.side === b.dataset.side) {
          if (sel) sel.setAttribute("aria-pressed", "false");
          sel = b; b.setAttribute("aria-pressed", "true");
          return;
        }
        var a = sel; sel = null;
        a.setAttribute("aria-pressed", "false");
        var L = a.dataset.side === "L" ? a : b, R = L === a ? b : a;
        if (a.dataset.id === b.dataset.id) {
          [a, b].forEach(function (x) { x.classList.add("paired"); x.setAttribute("aria-disabled", "true"); });
          paired++;
          var p = d.items[+L.dataset.id];
          fb.innerHTML = '<p class="small muted" style="margin:var(--s2) 0 0">' + zhSpan(p.zh) + " " + pySpan(p.py) + " = " + esc(p.en) + "</p>";
          if (paired === d.items.length) {
            var score = Math.max(0, d.items.length - misses);
            feedback(fb, "ok", " All matched" + (misses ? " (" + misses + " wrong " + (misses === 1 ? "try" : "tries") + " on the way)." : " on the first try."));
            scoreBox(sec, score, d.items.length);
            onScore(idx, score, d.items.length, sec);
          }
        } else {
          misses++;
          [a, b].forEach(function (x) { x.classList.add("shake"); setTimeout(function () { x.classList.remove("shake"); }, 700); });
          var q = d.items[+L.dataset.id];
          fb.innerHTML = '<p class="small miss" style="margin:var(--s2) 0 0">✕ ' + zhSpan(q.zh) + " doesn't mean “" + esc(R.textContent.trim()) + "”. Try again.</p>";
        }
      });
    });
  }

  // Say it: the microphone fills the answer box (the learner can correct it), then Check.
  function say(sec, d, idx) {
    var right = 0, done = 0;
    var note = sec.querySelector("[data-say-note]");
    if (!SR && note) note.textContent = "This browser can't listen to speech, so type your answer (characters or pinyin) or say it aloud and press Show answer.";
    sec.querySelectorAll(".item").forEach(function (item) {
      var it = d.items[+item.dataset.i], heard = item.querySelector(".heard"), input = item.querySelector("input");
      var mic = item.querySelector("[data-mic]");
      function finish(kind, extra) {
        item.querySelector(".answer").hidden = false;
        item.querySelector("[data-reveal]").hidden = true;
        feedback(item.querySelector(".fb"), kind, extra || "");
        if (!item.dataset.done) {
          item.dataset.done = "1"; done++;
          if (kind !== "no") right++;
          if (done === d.items.length) { scoreBox(sec, right, d.items.length); onScore(idx, right, d.items.length, sec); }
        }
      }
      if (SR && mic) {
        mic.hidden = false;
        var rec = null;
        mic.addEventListener("click", function () {
          if (rec) { rec.stop(); return; }
          mic.classList.add("listening");
          heard.textContent = "Listening… speak now.";
          rec = listen(function (alts) {
            var best = alts[0], bestG = "no";
            alts.forEach(function (a) { var g = gradeSpoken(a, it.zh); if (g === "ok" || (g === "almost" && bestG === "no")) { bestG = g; best = a; } });
            input.value = best;
            heard.innerHTML = 'I heard: <span lang="zh-Hans">' + esc(best) + "</span>. Correct the box if I got it wrong, then press Check.";
            input.focus();
          }, function (err) {
            mic.classList.remove("listening"); rec = null;
            if (err === "not-allowed" || err === "service-not-allowed") { heard.textContent = "The microphone isn't available. Type your answer instead."; mic.hidden = true; }
            else if (err === "no-speech") heard.textContent = "I didn't hear anything. Try again, or type it.";
            else if (err && err !== "aborted") heard.textContent = "Speech recognition isn't working right now. Type your answer instead.";
            else if (heard.textContent.indexOf("Listening") === 0) heard.textContent = "";
          });
          if (!rec) { mic.classList.remove("listening"); heard.textContent = "Speech recognition isn't available. Type your answer instead."; }
        });
      }
      item.querySelector("[data-check-say]").addEventListener("click", function () {
        if (!input.value.trim()) { input.focus(); heard.textContent = "Type or say your answer first, or press Show answer."; return; }
        var g = grade(input.value, it.zh, it.py);
        if (g === "no" && HAN.test(input.value)) { var s = gradeSpoken(input.value, it.zh); if (s !== "no") g = "almost"; }
        finish(g === "tones" ? "almost" : g, g === "almost" ? " Very close: compare with the answer below." : g === "tones" ? " The syllables are right; check the tones." : g === "no" ? " Compare with the answer below." : "");
      });
      input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); item.querySelector("[data-check-say]").click(); } });
      item.querySelector("[data-reveal]").addEventListener("click", function () {
        item.querySelector(".answer").hidden = false;
        this.hidden = true;
        if (!item.dataset.done) { item.dataset.done = "1"; done++; if (done === d.items.length) { scoreBox(sec, right, d.items.length); onScore(idx, right, d.items.length, sec); } }
      });
    });
  }

  // Tone ID: one row of tone buttons per syllable, answered in order. 3 + 3: the first may be called 2 or 3.
  var TN = { 1: "1st (high)", 2: "2nd (rising)", 3: "3rd (low)", 4: "4th (falling)", 0: "light" };
  function tone(sec, d, idx) {
    var answered = 0, right = 0;
    sec.querySelectorAll(".item").forEach(function (item) {
      var it = d.items[+item.dataset.i], rows = item.querySelectorAll(".tone-row"), said = [], allOk = true;
      rows.forEach(function (row, k) {
        row.querySelectorAll(".tone-opt").forEach(function (b) {
          b.addEventListener("click", function () {
            if (row.hasAttribute("data-wait") || row.dataset.done) return;
            row.dataset.done = "1";
            var t = +b.dataset.tone, ok = it.acc[k].indexOf(t) >= 0;
            said[k] = t;
            row.querySelectorAll(".tone-opt").forEach(function (x) { x.disabled = true; if (it.acc[k].indexOf(+x.dataset.tone) >= 0) x.classList.add("correct"); });
            if (!ok) { b.classList.add("wrong"); allOk = false; }
            b.setAttribute("aria-pressed", "true");
            if (it.tones[k] >= 1) Store.recordTone(it.tones[k], t);
            if (rows[k + 1]) { rows[k + 1].removeAttribute("data-wait"); var f = rows[k + 1].querySelector(".tone-opt"); if (f) f.focus(); }
            else {
              item.querySelector(".tone-reveal").hidden = false;
              if (it.tones.length === 2) Store.recordPair("" + it.tones[0] + it.tones[1], allOk);
              var shape = it.py.join(" ") + ": " + it.tones.map(function (x) { return x || "light"; }).join(" + ") + (it.tones[0] === 3 && it.tones[1] === 3 ? " (said 2 + 3)" : "") + ", " + it.desc + ".";
              feedback(item.querySelector(".fb"), allOk ? "ok" : "no", " " + zhSpan(it.zh) + " " + pySpan(shape) + (allOk ? "" : " You chose " + said.map(function (x) { return TN[x]; }).join(" + ") + ". Listen again and follow the picture."));
              answered++; if (allOk) right++;
              if (!allOk) { var p = item.querySelector("[data-audio]"); if (p) setTimeout(function () { Audio_.play(p.dataset.audio); }, 500); }
              if (answered === d.items.length) { scoreBox(sec, right, d.items.length); onScore(idx, right, d.items.length, sec); }
            }
          });
        });
      });
    });
  }

  // Write it: Hanzi Writer quiz, trace first (outline shown), then from memory (no outline).
  function write(sec, d, idx) {
    // Hanzi Writer loads on demand: once the exercise comes near the screen (or straight away without
    // IntersectionObserver); until then the cards wait, and if it can't load they fall back to paper
    if (!window.HanziWriter) {
      var go = function () { loadHW(ROOT, function () { writeNow(sec, d, idx); }); };
      if ("IntersectionObserver" in window) {
        var wio = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { wio.disconnect(); go(); } }, { rootMargin: "600px" });
        wio.observe(sec);
      } else go();
      return;
    }
    writeNow(sec, d, idx);
  }
  function writeNow(sec, d, idx) {
    var fallback = sec.querySelector("[data-write-fallback]");
    if (!window.HanziWriter) { if (fallback) fallback.hidden = false; }
    sec.querySelectorAll("[data-write]").forEach(function (card) {
      var ch = card.dataset.write, pad = card.querySelector("[data-pad]"), status = card.querySelector("[data-wstatus]");
      // a test card (data-memory) hides the character until the learner has written it or pressed "Show me";
      // only then does it offer Watch and Trace
      var memo = card.hasAttribute("data-memory");
      function reveal() {
        var r = card.querySelector("[data-reveal]");
        if (r) r.hidden = false;
        card.querySelectorAll("[data-after]").forEach(function (b) { b.hidden = false; });
        var sm = card.querySelector('[data-wmode="show"]');
        if (sm) sm.hidden = true;
        card.classList.add("revealed");
      }
      if (card.hasAttribute("data-nohw") || !window.HanziWriter) {
        card.querySelectorAll("[data-wmode]").forEach(function (b) { b.hidden = !(memo && b.dataset.wmode === "show"); });
        status.textContent = memo ? "Write it on paper from memory, then press Show me to check." : "Copy it on paper, stroke by stroke.";
        if (memo) card.querySelector('[data-wmode="show"]').addEventListener("click", function () { reveal(); status.textContent = "Here it is: check your stroke order against it."; });
        return;
      }
      var size = Math.min(220, pad.clientWidth || 220), writer = null;
      function make(opts) {
        pad.innerHTML = "";
        writer = HanziWriter.create(pad, ch, Object.assign({ width: size, height: size, padding: 10, strokeColor: "#1C1A17", outlineColor: "#E2DACD", drawingColor: "#24477A", highlightColor: "#B3261E", drawingWidth: 26, showCharacter: false, charDataLoader: hwLoader(ROOT),
          onLoadCharDataError: function () { status.textContent = "Stroke data isn't available: copy it on paper instead."; } }, opts));
        return writer;
      }
      // stroke data is fetched only when the card comes near the screen (keeps page load light)
      var started = false;
      function start() { if (!started) { started = true; make({ showOutline: !memo, showCharacter: false }); } }
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); start(); } }, { rootMargin: "300px" });
        io.observe(card);
      } else start();
      card.addEventListener("click", function (e) {
        var b = e.target.closest("[data-wmode]");
        if (!b) return;
        started = true;
        var m = b.dataset.wmode;
        if (m === "show") {
          reveal();
          make({ showOutline: true, showCharacter: false });
          status.textContent = "Here it is. Watch it or trace it, then write it again from memory.";
          return;
        }
        if (m === "anim") {
          if (reduceMotion()) { strokeFrames(pad, ch, ROOT); status.textContent = "The strokes in order, one frame each."; return; }
          make({ showOutline: true, showCharacter: false }).animateCharacter();
          status.textContent = "Watch the order of the strokes.";
          return;
        }
        var trace = m === "trace";
        var test = memo && !card.classList.contains("revealed");   // no hints in a test until it's revealed
        make({ showOutline: trace, showHintAfterMisses: trace ? 1 : test ? false : 3 }).quiz({
          onMistake: function () { status.textContent = "Not that stroke. " + (trace ? "Follow the gray outline." : test ? "Try another stroke, or press Show me." : "A hint appears after three tries."); },
          onCorrectStroke: function (s) { status.textContent = "Stroke " + (s.strokeNum + 1) + " of " + (s.strokeNum + 1 + s.strokesRemaining) + "."; },
          onComplete: function (s) {
            status.textContent = (trace ? "Traced" : "Written from memory") + (s.totalMistakes ? " with " + s.totalMistakes + (s.totalMistakes === 1 ? " slip." : " slips.") : " with no slips.") + (trace ? " Now try it from memory." : "");
            if (!trace) { card.classList.add("done"); if (memo) reveal(); onScore(idx, 1, 1, sec); }
          },
        });
        status.textContent = trace ? "Trace each stroke in order, over the gray outline." : "Write it from memory, stroke by stroke.";
      });
    });
  }

  function retry(sec) {
    var r = sec.querySelector("[data-retry]");
    if (!r) return;
    r.addEventListener("click", function () {
      var clone = sec.__orig.cloneNode(true);
      sec.parentNode.replaceChild(clone, sec);
      bind(clone);
      var first = clone.querySelector("button:not([hidden]), input");
      if (first) first.focus();
    });
  }

  var DATA = [];
  function bind(sec) {
    if (!sec.__orig) sec.__orig = sec.cloneNode(true);
    var idx = +sec.dataset.ex, d = DATA[idx];
    if (!d) return;
    var fn = { choice: choice, listen: choice, gap: gap, order: order, match: match, say: say, tone: tone, write: write }[d.type];
    if (fn) fn(sec, d, idx);
    retry(sec);
  }
  function init(root, data, cb, siteRoot) {
    DATA = data; onScore = cb || onScore; ROOT = siteRoot || "";
    root.querySelectorAll(".exercise[data-ex]").forEach(function (sec) { sec.__orig = sec.cloneNode(true); });
    root.querySelectorAll(".exercise[data-ex]").forEach(bind);
  }
  return { init: init, handIn: handIn, unanswered: unanswered };
})();
