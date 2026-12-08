(function(){"use strict";
var initLesson = null, initReview = null, initPatterns = null, initGym = null;
window.COURSE={"lessons":[{"id":"0-1","t":"四个声调","en":"The four tones","u":0,"lv":"hsk1","steps":9},{"id":"0-2","t":"拼音和汉字","en":"Pinyin and first characters","u":0,"lv":"hsk1","steps":9},{"id":"1-1","t":"你叫什么名字？","en":"What's your name?","u":1,"lv":"hsk1","steps":9},{"id":"1-2","t":"你是哪国人？","en":"Where are you from?","u":1,"lv":"hsk1","steps":9},{"id":"1-3","t":"你的电话号码是多少？","en":"What's your phone number?","u":1,"lv":"hsk1","steps":9},{"id":"2-1","t":"这是我家人","en":"This is my family","u":2,"lv":"hsk1","steps":9},{"id":"2-2","t":"我的房间","en":"My room","u":2,"lv":"hsk1","steps":9},{"id":"2-3","t":"附近有什么？","en":"What's nearby?","u":2,"lv":"hsk1","steps":9},{"id":"3-1","t":"多少钱？","en":"How much is it?","u":3,"lv":"hsk1","steps":9},{"id":"3-2","t":"我要一碗牛肉面","en":"A bowl of beef noodles, please","u":3,"lv":"hsk1","steps":9},{"id":"3-3","t":"我喜欢吃辣的","en":"I like spicy food","u":3,"lv":"hsk1","steps":9},{"id":"4-1","t":"现在几点？","en":"What time is it?","u":4,"lv":"hsk1","steps":9},{"id":"4-2","t":"我每天七点起床","en":"I get up at seven every day","u":4,"lv":"hsk1","steps":9},{"id":"4-3","t":"你在做什么？","en":"What are you doing?","u":4,"lv":"hsk1","steps":9},{"id":"5-1","t":"我的第一个月","en":"My first month","u":5,"lv":"hsk1","steps":9}],"tests":["u1","u2","u3","u4","hsk1"],"draft":false};window.MISSING_AUDIO=[];
var KEY = "kks-progress-v1";
var DAY = 86400000;
var BOX_DAYS = [0, 1, 3, 7, 16];

var Store = (function () {
var mem = null;
function blank() { return { v: 1, app: "kaikou-shuo", lessons: {}, tests: {}, deck: {}, last: null, notes: {}, settings: { rate: 1 }, gym: blankGym() }; }
function blankGym() { return { conf: {}, pair: {}, pos: [[0, 0], [0, 0]], sets: {}, seen: {}, best: {}, sprint: 0, miss: {} }; }
function load() {
if (mem) return mem;
try { mem = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { mem = blank(); }
var b = blank();
for (var k in b) if (!(k in mem)) mem[k] = b[k];
var g = blankGym();
for (var j in g) if (!(j in mem.gym)) mem.gym[j] = g[j];
return mem;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* private mode: keep in memory */ } }
function lesson(id) { var s = load(); return s.lessons[id] || (s.lessons[id] = { step: 1, maxStep: 1, done: false, ex: {}, sc: [] }); }

function addCards(ids, src, dueNow) {
var s = load(), now = Date.now(), added = 0;
(ids || []).forEach(function (id) {
if (!id) return;
if (!s.deck[id]) { s.deck[id] = { b: 1, due: now, src: src, n: 0 }; added++; }
else if (dueNow) { s.deck[id].b = 1; s.deck[id].due = now; }
});
save();
return added;
}
function review(id, knew) {
var s = load(), c = s.deck[id];
if (!c) return;
c.n = (c.n || 0) + 1;
if (knew) { c.b = Math.min(5, c.b + 1); c.due = Date.now() + BOX_DAYS[c.b - 1] * DAY; }
else { c.b = 1; c.due = Date.now(); }
save();
}
function dueCount() {
var s = load(), now = Date.now(), n = 0, deck = window.DECK;
for (var id in s.deck) if (s.deck[id].due <= now && (!deck || deck[id])) n++;
return n;
}
function recordTone(tone, said) {
if (!(tone >= 1 && tone <= 4) || !(said >= 0 && said <= 4)) return;
var g = load().gym, row = g.conf[tone] || (g.conf[tone] = [0, 0, 0, 0]);
if (said >= 1) row[said - 1]++;
save();
}
function recordPair(combo, ok) {
var g = load().gym, p = g.pair[combo] || (g.pair[combo] = [0, 0]);
p[0] += ok ? 1 : 0; p[1]++;
save();
}

function merge(other) {
var s = load();
if (!other || other.v !== 1 || (other.app && other.app !== "kaikou-shuo")) throw new Error("This file is not a progress file from this course.");
Object.keys(other.lessons || {}).forEach(function (id) {
var a = s.lessons[id], b = other.lessons[id];
if (!a || (b.done && !a.done) || (!a.done && (b.maxStep || 0) > (a.maxStep || 0))) s.lessons[id] = b;
});
Object.keys(other.tests || {}).forEach(function (id) {
var a = s.tests[id], b = other.tests[id];
if (!a || (b.best || 0) > (a.best || 0)) s.tests[id] = b;
});
Object.keys(other.deck || {}).forEach(function (id) {
var a = s.deck[id], b = other.deck[id];
if (!a || (b.n || 0) > (a.n || 0)) s.deck[id] = b;
});
Object.keys(other.notes || {}).forEach(function (k) { if (!(k in s.notes)) s.notes[k] = other.notes[k]; });
if (other.gym) {
var g = s.gym, o = other.gym, heard = function (x) { var n = 0; Object.keys(x.conf || {}).forEach(function (t) { n += x.conf[t].reduce(function (a, b) { return a + b; }, 0); }); return n; };
if (heard(o) > heard(g)) s.gym = Object.assign(blankGym(), o);
}
if (other.settings && !s.settings.py) s.settings = Object.assign({}, other.settings, s.settings);
if (other.last && (!s.last || other.last.at > s.last.at)) s.last = other.last;
save();
}
function reset() { mem = blank(); save(); }
function exportJSON() { return JSON.stringify(load(), null, 1); }

return { load: load, save: save, lesson: lesson, addCards: addCards, review: review, dueCount: dueCount,
recordTone: recordTone, recordPair: recordPair, merge: merge, reset: reset, exportJSON: exportJSON };
})();

var MISSING = {};
(window.MISSING_AUDIO || []).forEach(function (id) { MISSING[id] = 1; });
var Audio_ = (function () {
var el = null, current = null, queue = [], qPlayer = null, root = "", onStart = null;
function player() {
if (!el) {
el = new Audio();
el.preload = "auto";
el.addEventListener("ended", next);
el.addEventListener("error", function () { stopUI(); toast("Sorry, this audio could not be played."); queue = []; });
el.addEventListener("playing", function () { if (onStart) { var f = onStart; onStart = null; f(el.duration || 1); } });
}
return el;
}
function mode() { var r = Store.load().settings.rate; return r === "slow" || (typeof r === "number" && r < 1) ? "slow" : 1; }
function rate(id) {
if (mode() !== "slow") return 1;
var S = window.SLOW || {};
return (S.r && S.r[id]) || S.d || 0.8;
}
function has(id) { return id && !MISSING[id]; }
function stopUI() {
document.querySelectorAll(".play.playing").forEach(function (b) { b.classList.remove("playing"); });
document.querySelectorAll("[data-line].now").forEach(function (l) { l.classList.remove("now"); });
if (qPlayer) { var pa = qPlayer.querySelector("[data-play-all]"); if (pa) pa.setAttribute("aria-pressed", "false"); }
}
function play(id, keepQueue, started) {
if (!has(id)) { if (!keepQueue) toast("This recording isn't in the draft build yet."); return false; }
var a = player();
if (!keepQueue) { queue = []; qPlayer = null; }
stopUI();
if (current === id && !a.paused && !keepQueue) { a.pause(); current = null; return true; }
current = id;
onStart = started || null;
a.src = root + "audio/" + id + ".mp3";
a.playbackRate = rate(id);
if ("preservesPitch" in a) a.preservesPitch = true;
document.querySelectorAll('[data-audio="' + id + '"]').forEach(function (b) { b.classList.add("playing"); });
var line = document.querySelector('[data-line="' + id + '"]');
if (line && keepQueue) line.classList.add("now");
var p = a.play();
if (p && p.catch) p.catch(function () { stopUI(); });
return true;
}
function next() {
stopUI();
current = null;
if (queue.length) { var id = queue.shift(); setTimeout(function () { play(id, true); }, 350); }
else if (qPlayer) qPlayer = null;
}
function playAll(ids, playerEl) {
ids = ids.filter(has);
if (!ids.length) { toast("These recordings aren't in the draft build yet."); return; }
if (qPlayer === playerEl && el && !el.paused) { queue = []; el.pause(); stopUI(); qPlayer = null; return; }
queue = ids.slice(1);
qPlayer = playerEl;
play(ids[0], true);
var pa = playerEl.querySelector("[data-play-all]");
if (pa) pa.setAttribute("aria-pressed", "true");
}
function stop() { queue = []; if (el) el.pause(); stopUI(); current = null; }
function setRate(r) {
r = r === "slow" ? "slow" : 1;
var s = Store.load(); s.settings.rate = r; Store.save();
if (el && current) el.playbackRate = rate(current);
document.querySelectorAll("[data-rate]").forEach(function (b) { b.setAttribute("aria-pressed", String(String(b.dataset.rate) === String(r))); });
}
function init(r) {
root = r;
document.addEventListener("click", function (e) {
var b = e.target.closest("[data-audio]");
if (b) { play(b.dataset.audio); return; }
var all = e.target.closest("[data-play-all]");
if (all) { var pl = all.closest("[data-player]"); playAll(pl.dataset.player.split(",").filter(Boolean), pl); return; }
var rt = e.target.closest("[data-rate]");
if (rt) setRate(rt.dataset.rate);
});
var m = String(mode());
document.querySelectorAll("[data-rate]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.rate === m)); });
}
return { init: init, play: play, playAll: playAll, stop: stop, has: has };
})();

function toast(msg) {
var t = document.querySelector(".toast");
if (!t) return;
t.textContent = msg;
t.hidden = false;
clearTimeout(toast._t);
toast._t = setTimeout(function () { t.hidden = true; }, 4000);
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
function escMixed(s) { return esc(s).replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, function (m) { return '<span lang="zh-Hans">' + m + "</span>"; }); }
function pySpan(s) { return '<span lang="zh-Latn-pinyin">' + esc(s) + "</span>"; }

function normZh(s) {
return String(s || "").normalize("NFKC").toLowerCase()
.replace(/[\s.,!?;:'"“”‘’()（）《》<>「」【】、。，！？；：…—\-~·]/g, "");
}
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
function count(ta) {
var out = ta.parentNode.querySelector("[data-wc]");
if (!out) return;
var v = ta.value, han = (v.match(/[\u3400-\u9fff]/g) || []).length;
var n = han || (v.trim().match(/[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+[1-5]?/g) || []).length;
var unit = han ? (n === 1 ? " character" : " characters") : (n === 1 ? " syllable" : " syllables");
var min = +ta.dataset.min || 0, max = +ta.dataset.max || 0;
out.textContent = v.trim() ? n + unit + (min ? (n < min ? " · aim for at least " + min : n > max ? " · a little long: aim for " + max + " or fewer" : " · good length") : "") : "";
}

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

function write(sec, d, idx) {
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
function lazyPics() {
var imgs = document.querySelectorAll("img[data-src]");
function show(img) { if (img.dataset.srcset) img.srcset = img.dataset.srcset; img.src = img.dataset.src; img.removeAttribute("data-src"); }
if (!("IntersectionObserver" in window)) { imgs.forEach(show); return; }
var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }); }, { rootMargin: "800px 0px" });
window.addEventListener("load", function () { imgs.forEach(function (img) { io.observe(img); }); });
}
function examResults(data, results, btn, out) {
var root = document;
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

(function () {
function go() {
var page = document.body.dataset.page, root = document.body.dataset.root || "";
Audio_.init(root);
initSaved(); initPinyinSetting(); initTableHints(); window.addEventListener("resize", initTableHints); initCopy(); initGlosses(); initRecorders(); initStrokes(root); updateDue();
document.querySelectorAll("[data-missing]").forEach(function (b) { b.setAttribute("aria-label", b.getAttribute("aria-label") + " (recording not ready yet)"); });
var fn = { home: initHome, unit: initUnit, lesson: initLesson, progress: initProgress, review: initReview, patterns: initPatterns, tones: initGym, test: initTest }[page];
if (fn) fn(root);
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
navigator.serviceWorker.register(root + "sw.js").catch(function () { /* offline support is optional */ });
}
}
if (document.readyState !== "loading") go(); else document.addEventListener("DOMContentLoaded", go);
})();

})();