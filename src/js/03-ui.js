// Small shared UI pieces: toast, answer checking for Chinese and pinyin, saved fields, the pinyin
// setting, recorder, speech input (zh-CN), glosses, prompt copy, table hints.
function toast(msg) {
  var t = document.querySelector(".toast");
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { t.hidden = true; }, 4000);
  // a toast never hides the control that has keyboard focus (WCAG 2.2 2.4.11, docs/ACCESSIBILITY.md)
  if (!toast._f) {
    toast._f = true;
    document.addEventListener("focusin", function (e) {
      if (t.hidden || !e.target.getBoundingClientRect) return;
      var a = t.getBoundingClientRect(), b = e.target.getBoundingClientRect();
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) t.hidden = true;
    });
  }
}
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function zhSpan(s) { return '<span lang="zh-Hans">' + esc(s) + "</span>"; }
// English text that quotes Chinese ("first part of 什么"): the characters get lang and the 18 px minimum (Audit 02 §6)
function escMixed(s) { return esc(s).replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, function (m) { return '<span lang="zh-Hans">' + m + "</span>"; }); }
function pySpan(s) { return '<span lang="zh-Latn-pinyin">' + esc(s) + "</span>"; }

// ---------- answers in characters ----------
// Width and punctuation don't count: full-width and half-width forms are the same answer.
function normZh(s) {
  return String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[\s.,!?;:'"“”‘’()（）《》<>「」【】、。，！？；：…—\-~·]/g, "");
}
// Pinyin typed with tone marks or numbers → letters + tone sequence (neutral tones carry no mark).
var MARK = { "ā": "a1", "á": "a2", "ǎ": "a3", "à": "a4", "ē": "e1", "é": "e2", "ě": "e3", "è": "e4", "ī": "i1", "í": "i2", "ǐ": "i3", "ì": "i4",
  "ō": "o1", "ó": "o2", "ǒ": "o3", "ò": "o4", "ū": "u1", "ú": "u2", "ǔ": "u3", "ù": "u4", "ǖ": "ü1", "ǘ": "ü2", "ǚ": "ü3", "ǜ": "ü4" };
function canonPy(s) {
  s = String(s || "").normalize("NFC").toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü");
  var letters = "", tones = "";
  for (var i = 0; i < s.length; i++) {
    var c = s[i];
    if (MARK[c]) { letters += MARK[c][0]; tones += MARK[c][1]; }
    else if (/[1-4]/.test(c)) tones += c;
    else if (/[a-zü]/.test(c)) letters += c;
  }
  return { letters: letters, tones: tones };
}
var HAN = /[\u3400-\u9fff]/;
/** "ok", "tones" (right syllables, wrong tones: pinyin only), or "no". */
// 有点儿 / 有点, 一点儿 / 一点, 一会儿 / 一会: Mainland speakers write and say both, so a key with the 儿 accepts
// the form without it, and the other way around (Audit 04 E11)
function noEr(s) { return s.replace(/(点|会)儿/g, "$1"); }
function grade(given, accepted, pinyin) {
  var g = normZh(given);
  if (!g) return "no";
  for (var i = 0; i < accepted.length; i++) if (g === normZh(accepted[i]) || noEr(g) === noEr(normZh(accepted[i]))) return "ok";
  if (pinyin && !HAN.test(given)) {
    var c = canonPy(given);
    for (i = 0; i < pinyin.length; i++) {
      var a = canonPy(pinyin[i]);
      if (c.letters === a.letters && c.tones === a.tones) return "ok";
      if (c.letters === a.letters) return "tones";
    }
  }
  return "no";
}
function lev(a, b) {
  var m = a.length, n = b.length, d = [], i, j;
  for (i = 0; i <= m; i++) d[i] = [i];
  for (j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/** Speech or a near miss: character similarity. */
function gradeSpoken(heard, accepted) {
  var h = Array.from(normZh(heard)), best = 0;
  accepted.forEach(function (a) { var x = Array.from(normZh(a)); best = Math.max(best, 1 - lev(h, x) / (Math.max(h.length, x.length) || 1)); });
  return best >= 0.85 ? "ok" : best >= 0.6 ? "almost" : "no";
}

var ICONS = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>',
  no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg>',
  almost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 7v6M12 16.5v.5"/></svg>',
};
function feedback(box, kind, html) {
  var label = { ok: "Correct.", no: "Not quite.", almost: "Almost." }[kind];
  box.innerHTML = '<div class="feedback ' + kind + '">' + ICONS[kind] + '<div><p><b class="lbl">' + label + "</b>" + (html || "") + "</p></div></div>";
}

// ---------- saved text fields and checkboxes ----------
function initSaved() {
  var notes = Store.load().notes;
  document.querySelectorAll("[data-save]").forEach(function (el) {
    var k = el.dataset.save;
    if (el.type === "checkbox") el.checked = !!notes[k];
    else if (notes[k]) el.value = notes[k];
    el.addEventListener(el.type === "checkbox" ? "change" : "input", function () {
      var s = Store.load();
      s.notes[k] = el.type === "checkbox" ? el.checked : el.value;
      Store.save();
      if (el.tagName === "TEXTAREA") count(el);
    });
    if (el.tagName === "TEXTAREA") count(el);
  });
}
// Chinese is counted in characters; an answer typed in pinyin (Units 0–2) in syllables.
function count(ta) {
  var out = ta.parentNode.querySelector("[data-wc]");
  if (!out) return;
  var v = ta.value, han = (v.match(/[\u3400-\u9fff]/g) || []).length;
  var n = han || (v.trim().match(/[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+[1-5]?/g) || []).length;
  var unit = han ? (n === 1 ? " character" : " characters") : (n === 1 ? " syllable" : " syllables");
  var min = +ta.dataset.min || 0, max = +ta.dataset.max || 0;
  out.textContent = v.trim() ? n + unit + (min ? (n < min ? " · aim for at least " + min : n > max ? " · a little long: aim for " + max + " or fewer" : " · good length") : "") : "";
}

// ---------- the pinyin setting (All / New / Off) and tone colors, remembered ----------
var PY_LABEL = { all: "All", "new": "New", off: "Off" };
function currentPy() {
  var d = document.documentElement;
  return d.classList.contains("py-off") ? "off" : d.classList.contains("py-new") ? "new" : "all";
}
function setPy(v, persist) {
  var d = document.documentElement;
  d.classList.remove("py-all", "py-new", "py-off");
  d.classList.add("py-" + v);
  if (persist) { var s = Store.load(); s.settings.py = v; Store.save(); }
  document.querySelectorAll("[data-pyset-label]").forEach(function (l) { l.textContent = PY_LABEL[v]; });
  document.querySelectorAll('input[name="pyset"]').forEach(function (r) { r.checked = r.value === v; });
}
function initPinyinSetting() {
  var btn = document.querySelector("[data-pyset-toggle]"), panel = document.getElementById("pyset-panel");
  if (!btn) return;
  setPy(currentPy(), false);
  var tc = panel.querySelector("[data-tonecolors]");
  tc.checked = !document.documentElement.classList.contains("tc-off");
  function open(v) { panel.hidden = !v; btn.setAttribute("aria-expanded", String(v)); }
  btn.addEventListener("click", function () { open(panel.hidden); if (!panel.hidden) { var r = panel.querySelector("input:checked"); if (r) r.focus(); } });
  panel.addEventListener("change", function (e) {
    if (e.target.name === "pyset") { setPy(e.target.value, true); toast("Pinyin: " + { all: "shown over all words", "new": "shown over new words only", off: "hidden" }[e.target.value] + "."); }
    if (e.target === tc) { var s = Store.load(); s.settings.tc = tc.checked; Store.save(); document.documentElement.classList.toggle("tc-off", !tc.checked); }
  });
  document.addEventListener("click", function (e) { if (!panel.hidden && !e.target.closest(".pyset")) open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
}

function initCopy() {
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var box = b.closest(".panel").querySelector("[data-prompt]");
    var text = box.textContent;
    function done() { toast("Prompt copied. Paste it into ChatGPT or Claude."); }
    function fallback() {
      var r = document.createRange(); r.selectNodeContents(box);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { document.execCommand("copy"); done(); } catch (err) { toast("Select the text and copy it with Ctrl+C."); }
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  });
}

function initGlosses() {
  document.addEventListener("click", function (e) {
    var g = e.target.closest(".gloss");
    document.querySelectorAll(".gloss.open").forEach(function (o) { if (o !== g) o.classList.remove("open"); });
    if (g) g.classList.toggle("open");
  });
  document.addEventListener("keydown", function (e) {
    var g = e.target.closest && e.target.closest(".gloss");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); g.classList.toggle("open"); }
    if (e.key === "Escape") document.querySelectorAll(".gloss.open").forEach(function (o) { o.classList.remove("open"); });
  });
}

// Record yourself (MediaRecorder); hidden gracefully where unsupported.
function initRecorders() {
  document.querySelectorAll("[data-recorder]").forEach(function (box) {
    var btn = box.querySelector("[data-rec]"), status = box.querySelector("[data-rec-status]");
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) {
      btn.hidden = true;
      status.textContent = "Recording isn't available in this browser. Say your part aloud instead, or use the AI partner below.";
      return;
    }
    var rec = null, chunks = [], stream = null, audioEl = null;
    btn.addEventListener("click", function () {
      if (rec && rec.state === "recording") { rec.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s; chunks = [];
        rec = new MediaRecorder(s);
        rec.ondataavailable = function (e) { chunks.push(e.data); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          var url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
          if (!audioEl) { audioEl = document.createElement("audio"); audioEl.controls = true; box.appendChild(audioEl); }
          audioEl.src = url;
          audioEl.setAttribute("aria-label", "Your recording");
          btn.lastChild.textContent = " Record again";
          status.textContent = "Done. Play it back and compare it with the model. (Your recording stays on this device.)";
        };
        rec.start();
        btn.lastChild.textContent = " Stop";
        status.innerHTML = '<span class="rec-dot" aria-hidden="true"></span> Recording… press Stop when you finish.';
      }).catch(function () {
        status.textContent = "The microphone isn't available (permission was refused or there is none). You can still say your part aloud.";
      });
    });
  });
}

// Speech recognition in Mandarin (Chrome, Edge, Safari). Returns null where unsupported.
var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function listen(onText, onEnd) {
  if (!SR) return null;
  var r = new SR();
  r.lang = "zh-CN"; r.interimResults = false; r.maxAlternatives = 3;
  r.onresult = function (e) {
    var alts = [];
    for (var i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
    onText(alts);
  };
  r.onerror = function (e) { onEnd(e.error); };
  r.onend = function () { onEnd(null); };
  try { r.start(); } catch (e) { onEnd("start"); return null; }
  return r;
}

function initTableHints() {
  document.querySelectorAll(".gtable-wrap").forEach(function (w) {
    if (!w.clientWidth) return;
    var has = w.nextElementSibling && w.nextElementSibling.classList.contains("table-hint");
    var over = w.scrollWidth > w.clientWidth + 2;
    if (over && !has) { var p = document.createElement("p"); p.className = "table-hint"; p.textContent = "Scroll sideways to see the whole table →"; w.after(p); }
    else if (!over && has) w.nextElementSibling.remove();
  });
}

// ---------- stroke order (Hanzi Writer, vendored; numbered frames under reduced motion) ----------
var reduceMotion = function () { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
/** Hanzi Writer is fetched when a page first needs it (a write-it card nears the screen, or "show strokes" is
 *  pressed), not with the page: 11 KB less on every lesson's first load (Audit 01 §10). cb(true) once it's there,
 *  cb(false) if it can't be loaded (offline before it was cached): callers fall back to paper / static frames. */
var hwWaiting = null;
function loadHW(root, cb) {
  if (window.HanziWriter) { cb(true); return; }
  if (hwWaiting) { hwWaiting.push(cb); return; }
  hwWaiting = [cb];
  var s = document.createElement("script");
  s.src = root + "assets/hanzi-writer.min.js";
  s.onload = s.onerror = function () { var w = hwWaiting, ok = !!window.HanziWriter; hwWaiting = null; w.forEach(function (f) { f(ok); }); };
  document.head.appendChild(s);
}
function hwLoader(root) {
  return function (ch, onLoad, onError) {
    fetch(root + "hw/" + encodeURIComponent(ch) + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(onLoad, onError);
  };
}
/** Static stroke-by-stroke frames: frame k shows strokes 1…k, the newest in cinnabar. */
function strokeFrames(box, ch, root) {
  fetch(root + "hw/" + encodeURIComponent(ch) + ".json").then(function (r) { return r.json(); }).then(function (d) {
    var html = '<ol class="frames" aria-label="Stroke order of ' + esc(ch) + ", " + d.strokes.length + ' strokes">';
    for (var k = 1; k <= d.strokes.length; k++) {
      html += '<li><svg viewBox="0 0 1024 1024" role="img" aria-label="Stroke ' + k + '"><g transform="scale(1,-1) translate(0,-900)">';
      for (var j = 0; j < k; j++) html += '<path d="' + d.strokes[j] + '" class="' + (j === k - 1 ? "fr-new" : "fr-old") + '"/>';
      html += '</g></svg><span>' + k + "</span></li>";
    }
    box.innerHTML = html + "</ol>";
  }).catch(function () { box.textContent = "Stroke data isn't available."; });
}
function animateStrokes(box, ch, root) {
  box.hidden = false;
  box.innerHTML = "";
  if (reduceMotion()) { strokeFrames(box, ch, root); return; }
  if (!window.HanziWriter) { loadHW(root, function (ok) { if (ok) animateStrokes(box, ch, root); else strokeFrames(box, ch, root); }); return; }
  var size = Math.min(200, box.clientWidth || 200);
  var w = HanziWriter.create(box, ch, { width: size, height: size, padding: 8, strokeColor: "#1C1A17", radicalColor: "#B3261E", outlineColor: "#E2DACD", delayBetweenStrokes: 250, charDataLoader: hwLoader(root), onLoadCharDataError: function () { box.textContent = "Stroke data isn't available."; } });
  w.animateCharacter();
}
function initStrokes(root) {
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-strokes]");
    if (!b) return;
    var card = b.closest(".charcard"), box = card.querySelector("[data-hw]");
    if (box) animateStrokes(box, b.dataset.strokes, root);
  });
}
