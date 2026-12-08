(function(){"use strict";
var initLesson = null, initPatterns = null, initTest = null;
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
byLesson[src].map(function (k) { var c = deck[k]; return "<li>" + playBtn(c.a) + '<span><span class="zh" lang="zh-Hans">' + esc(c.z) + '</span> <span class="py" lang="zh-Latn-pinyin">' + esc(c.py) + '</span><span class="en">' + escMixed(c.en) + " · " + KIND_LABEL[c.k] + " · box " + s.deck[k].b + "</span></span></li>"; }).join("") +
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
: '<p class="front-en">' + escMixed(c.en) + '</p><p class="muted">Say it in Chinese, then check.</p>';
session.innerHTML = '<div class="card-flash"><p class="small muted">' + KIND_LABEL[c.k] + " · card " + (seen + 1) + " · " + queue.length + " left after this</p>" + front +
'<div class="back" hidden><p class="zh back-zh" lang="zh-Hans">' + esc(c.z) + '</p><p class="py back-py" lang="zh-Latn-pinyin">' + esc(c.py) + '</p><p class="en" style="margin:4px 0 0">' + escMixed(c.en) + "</p>" + (c.f ? '<p class="small muted">Pattern: ' + escMixed(c.f) + "</p>" : "") + '<p style="margin-top:var(--s3)">' + playBtn(c.a) + "</p></div>" +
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
return ""; // the play/pause icon is drawn by CSS (.play::before)
}

function initGym() {
var G = window.GYM || { sets: [], pairs: {}, sandhi: [] };
var host = document.getElementById("gym");
if (!host) return;
var st = Store.load().gym;
var save = function () { Store.save(); };
var anyAudio = G.sets.some(function (s) { return s.items.some(function (it) { return Audio_.has(it.a); }); });
if (!anyAudio) document.querySelector("[data-gym-noaudio]").hidden = false;

var SETS = G.sets, SET = {};
SETS.forEach(function (s, si) { SET[s.syl] = s; s.items.forEach(function (it, k) { it.tone = k + 1; it.set = s; }); });
var COMBOS = ["11", "12", "13", "14", "10", "21", "22", "23", "24", "20", "31", "32", "33", "34", "30", "41", "42", "43", "44", "40"].filter(function (c) { return G.pairs[c]; });
function lessonDone(id) { var l = Store.load().lessons[id]; return l && l.done; }
var PAIR = {}, WORDS = [];
COMBOS.forEach(function (c) {
PAIR[c] = G.pairs[c].filter(function (w) { return !w.src || lessonDone(w.src); });
PAIR[c].forEach(function (w) { w.combo = c; w.tones = [+c[0], +c[1]]; WORDS.push(w); });
});
var fromLessons = WORDS.filter(function (w) { return w.src; }).length;

function shuffle(list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function sample(list) { return list[Math.floor(Math.random() * list.length)]; }
function weighted(list, w) { var ws = list.map(w), r = Math.random() * ws.reduce(function (a, b) { return a + b; }, 0); for (var i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; } return list[list.length - 1]; }
function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
var TONE = { 1: ["1st tone", "high", "high and level"], 2: ["2nd tone", "rising", "rising"], 3: ["3rd tone", "low", "low, with a dip"], 4: ["4th tone", "falling", "falling"], 0: ["light tone", "light", "short and light"] };
var tcls = function (t) { return "t" + (t || 5); };
var comboLabel = function (c) { return c[0] + " + " + (c[1] === "0" ? "light" : c[1]); };
var heardAs = function (c) { return c === "33" ? "23" : c; };
var HEARD = COMBOS.map(heardAs).filter(function (c, i, a) { return a.indexOf(c) === i; });
function toneScore(t) { var rows = t ? [[t, st.conf[t]]] : Object.keys(st.conf).map(function (k) { return [+k, st.conf[k]]; }), r = 0, n = 0; rows.forEach(function (x) { if (x[1]) { r += x[1][x[0] - 1]; n += x[1].reduce(function (a, b) { return a + b; }, 0); } }); return [r, n]; }
function pairScore(c) { if (c) return st.pair[c] || [0, 0]; return Object.keys(st.pair).reduce(function (a, k) { return [a[0] + st.pair[k][0], a[1] + st.pair[k][1]]; }, [0, 0]); }
function need(x) { return x[1] < 3 ? 1.6 : 1 + 3 * (1 - x[0] / x[1]); }

var SHAPE = { 1: [[0, 5], [1, 5]], 2: [[0, 3], [0.4, 3.1], [1, 5]], 3: [[0, 2], [0.4, -0.3], [1, 4]], "3half": [[0, 2.2], [1, 1]], "3end": [[0, 2], [0.42, 0], [1, 3]], 4: [[0, 5], [1, 1]] };
var LIGHT_AT = { 1: 2, 2: 3, 3: 4, 4: 1, 0: 3 };
var DESC = { 1: "high and level", 2: "rising", 3: "low, with a dip", "3half": "low", "3end": "low, with a dip", 4: "falling" };
function shapes(tones) {
if (tones.length === 1) return [tones[0] ? String(tones[0]) : "light3"];
return tones.map(function (t, i) { if (t === 3) return i === tones.length - 1 ? "3end" : tones[i + 1] === 3 ? "2" : "3half"; if (!t) return "light" + LIGHT_AT[tones[i - 1] || 0]; return String(t); });
}
function spokenDesc(tones) { return shapes(tones).map(function (s) { return DESC[s] || "short and light"; }).join(", then "); }
function pic(tones, guides) {
var CELL = 100, PAD = 20, y = function (l) { return 14 + (5 - l) * 18; }, sh = shapes(tones), w = CELL * sh.length;
var s = '<svg viewBox="0 0 ' + w + ' 100" class="tp" role="img" aria-label="Pitch: ' + spokenDesc(tones) + '">';
if (guides !== false) { for (var l = 1; l <= 5; l++) s += '<line x1="6" x2="' + (w - 6) + '" y1="' + y(l) + '" y2="' + y(l) + '" class="tp-guide"/>'; for (var i = 1; i < sh.length; i++) s += '<line x1="' + CELL * i + '" x2="' + CELL * i + '" y1="8" y2="92" class="tp-split"/>'; }
sh.forEach(function (x, i) {
var said = x.indexOf("light") === 0 ? 0 : +x[0], X = function (f) { return i * CELL + PAD + f * (CELL - 2 * PAD); };
s += '<g class="tp-syl ' + tcls(said) + '">';
if (!said) s += '<circle cx="' + X(0.3) + '" cy="' + y(+x.slice(5)) + '" r="8" class="tp-dot"/>';
else { var p = SHAPE[x].map(function (q) { return X(q[0]).toFixed(1) + "," + y(q[1]).toFixed(1); }); s += '<path pathLength="1" d="' + (p.length === 2 ? "M" + p[0] + " L" + p[1] : "M" + p[0] + " Q" + p[1] + " " + p[2]) + '" class="tp-line"/>'; }
s += "</g>";
});
return s + "</svg>";
}
function trace(svg, dur) {
if (!svg || reduceMotion() || !svg.animate) return;
var syls = svg.querySelectorAll(".tp-syl"), each = (dur * 1000) / syls.length;
syls.forEach(function (g, i) {
var o = { duration: each * 0.85, delay: i * each, fill: "backwards", easing: "ease-out" };
var ln = g.querySelector(".tp-line"), dot = g.querySelector(".tp-dot");
if (ln) ln.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], o);
if (dot) dot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], o);
});
}
function say(id, then) { return Audio_.play(id, false, then); }
function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
var zh = function (s, cls) { return '<span class="zh ' + (cls || "") + '" lang="zh-Hans">' + esc(s) + "</span>"; };
var joinPy = function (syls, j) { return syls.map(function (x, i) { return (i ? (j ? j[i - 1] : " ") : "") + x; }).join(""); };
var py = function (syls, tones, j) { return '<span class="py" lang="zh-Latn-pinyin">' + syls.map(function (x, i) { return (i ? esc(j ? j[i - 1] : " ") : "") + '<span class="' + tcls(tones[i]) + '">' + esc(x) + "</span>"; }).join("") + "</span>"; };
var wordZh = function (w) { return '<span class="zh gym-word" lang="zh-Hans">' + Array.from(w.w).map(function (c, i) { return '<span class="' + tcls(w.tones[i]) + '">' + esc(c) + "</span>"; }).join("") + "</span>"; };
var hearBtn = function (id, label) { return '<button class="play gym-hear" type="button" data-say="' + id + '"' + (Audio_.has(id) ? "" : " data-missing") + ' aria-label="' + esc(label || "Listen") + '">' + playIcons() + "</button>"; };

host.addEventListener("click", function (e) {
var b = e.target.closest("[data-say]");
if (!b) return;
e.stopPropagation();
var svg = (b.closest("[data-pic]") || host).querySelector("svg.tp");
say(b.dataset.say, function (dur) { trace(svg, dur); });
});

var keys = null;
document.addEventListener("keydown", function (e) { if (keys && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.metaKey && !e.ctrlKey && !e.altKey) keys(e); });
function toneRow(right, withLight, label) {
return { label: label, cls: "tones", opts: (withLight ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]).map(function (t) { return { val: t, right: [].concat(right).indexOf(t) >= 0, body: '<span class="tone-pic" aria-hidden="true">' + pic([t], false) + '</span><span class="opt-name"><b>' + (t || "·") + "</b> " + TONE[t][1] + "</span>", label: TONE[t][0] }; }) };
}
function mountQ(q, box, done, opt) {
opt = opt || {};
var vals = [], row = 0, over = false, moved = false;
var html = '<div class="q-card' + (opt.quick ? " quick" : "") + '"><p class="q-prompt">' + q.prompt + "</p>" +
'<div class="q-stage" data-pic>' + hearBtn(q.clip, "Play it again") + '<span class="muted small">Tap to hear it again' + (matchMedia("(hover: hover)").matches ? " (R)" : "") + "</span></div>" +
q.rows.map(function (r, ri) { return '<div class="q-row' + (ri ? " wait" : "") + '" data-row="' + ri + '">' + (r.label ? '<div class="q-label">' + r.label + "</div>" : "") + '<div class="q-opts ' + r.cls + '" role="group" aria-label="' + (r.label || "Answers") + '">' + r.opts.map(function (o, oi) { return '<button class="opt gym-opt" type="button" data-oi="' + oi + '" aria-label="' + (oi + 1) + ": " + esc(o.label || "") + '"><span class="key" aria-hidden="true">' + (oi + 1) + "</span>" + o.body + "</button>"; }).join("") + "</div></div>"; }).join("") +
'<div class="q-fb" aria-live="polite" hidden></div></div>';
box.innerHTML = html;
var card = box.firstChild, fb = card.querySelector(".q-fb");
function choose(ri, oi) {
if (over || ri !== row || !q.rows[ri].opts[oi]) return;
var r = q.rows[ri], btns = card.querySelectorAll('[data-row="' + ri + '"] .gym-opt');
vals[ri] = r.opts[oi].val;
btns.forEach(function (b, k) { b.disabled = true; b.classList.add(r.opts[k].right ? "correct" : k === oi ? "wrong" : "off"); });
r.ok = !!r.opts[oi].right;
row++;
var nx = card.querySelector('[data-row="' + row + '"]');
if (nx) { nx.classList.remove("wait"); var f = nx.querySelector(".gym-opt"); if (f) f.focus(); }
if (row === q.rows.length) finish();
}
function finish() {
over = true;
var ok = q.rows.every(function (x) { return x.ok; });
card.classList.add(ok ? "is-right" : "is-wrong");
q.record(vals, ok);
if (opt.quick) { setTimeout(function () { next(ok); }, ok ? 420 : 1100); return; }
fb.innerHTML = '<p class="q-verdict ' + (ok ? "ok" : "no") + '">' + (ok ? ICONS.ok + " Correct." : ICONS.no + " Not quite.") + "</p>" + q.reveal(vals, ok) + '<div class="btn-row"><button class="btn btn-primary" type="button" data-qnext>' + (opt.last ? "See your score" : "Next") + "</button></div>";
fb.hidden = false;
fb.querySelector("[data-qnext]").addEventListener("click", function () { next(ok); });
fb.querySelector("[data-qnext]").focus({ preventScroll: true });
fb.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
if (!ok) setTimeout(function () { if (!moved) { var h = fb.querySelector("[data-say]") || card.querySelector("[data-say]"); if (h) h.click(); } }, 650);
}
function next(ok) { if (moved) return; moved = true; done(ok); }
card.addEventListener("click", function (e) { var b = e.target.closest(".gym-opt"); if (b) choose(+b.closest("[data-row]").dataset.row, +b.dataset.oi); });
keys = function (e) {
if (/^[1-9]$/.test(e.key) && !over) { choose(row, +e.key - 1); e.preventDefault(); }
else if ((e.key === "r" || e.key === "R" || (e.key === " " && !over)) && !e.target.closest("button")) { card.querySelector("[data-say]").click(); e.preventDefault(); }
else if (e.key === "Enter" && over && !opt.quick && !e.target.closest("button")) { next(q.rows.every(function (x) { return x.ok; })); e.preventDefault(); }
};
setTimeout(function () { if (!over && card.isConnected) card.querySelector("[data-say]").click(); }, opt.quick ? 120 : 380);
if (!opt.quick) { var f = card.querySelector(".gym-opt"); if (f) f.focus({ preventScroll: true }); }
}

function itemReveal(it, said) {
return '<div class="reveal ' + tcls(it.tone) + '" data-pic><div class="reveal-ch">' + zh(it.ch, "kai " + tcls(it.tone)) + '</div><div class="reveal-text"><div>' + py([it.py], [it.tone]) + " " + hearBtn(it.a, "Listen to " + it.py) + '</div><div class="en">' + esc(it.en) + '</div><div class="muted small">' + TONE[it.tone][0] + " · " + TONE[it.tone][2] + '</div></div><div class="reveal-pic">' + pic([it.tone]) + "</div></div>" +
(said && said !== it.tone ? '<p class="q-why">You heard <b>' + TONE[said][2] + "</b>. This one is <b>" + TONE[it.tone][2] + "</b>. Play the four side by side:</p>" : "") +
'<div class="compare">' + it.set.items.map(function (x) { return '<button class="cmp ' + tcls(x.tone) + (x.tone === it.tone ? " is-it" : "") + '" type="button" data-say="' + x.a + '" data-pic aria-label="Listen to ' + esc(x.py) + '"><span class="cmp-pic">' + pic([x.tone], false) + "</span>" + py([x.py], [x.tone]) + "</button>"; }).join("") + "</div>";
}
function wordReveal(w, chose) {
var note = w.combo === "33" ? "Written with two third tones, said as <b>2 + 3</b>: the first of two third tones rises." : w.tones[0] === 3 ? "The first syllable is a third tone, but before another syllable it only goes low." : w.tones[1] === 0 ? "The second syllable is light: short, soft, with no shape of its own." : "";
var other = "";
if (chose && chose !== heardAs(w.combo) && PAIR[chose] && PAIR[chose].length) {
var x = sample(PAIR[chose]);
other = '<div class="compare two"><button class="cmp is-it" type="button" data-say="' + w.a + '" data-pic><span class="cmp-pic">' + pic(w.tones, false) + "</span>" + py(w.py, w.tones, w.j) + '<span class="cmp-tag">what you heard</span></button><button class="cmp was-said" type="button" data-say="' + x.a + '" data-pic><span class="cmp-pic">' + pic(x.tones, false) + "</span>" + py(x.py, x.tones, x.j) + '<span class="cmp-tag">a ' + comboLabel(chose) + " word</span></button></div>";
}
return '<div class="reveal" data-pic><div class="reveal-ch two">' + wordZh(w) + '</div><div class="reveal-text"><div>' + py(w.py, w.tones, w.j) + " " + hearBtn(w.a, "Listen") + '</div><div class="en">' + esc(w.en) + '</div><div class="muted small">' + comboLabel(w.combo) + (w.src ? " · from lesson " + w.src.replace("-", ".") : "") + '</div></div><div class="reveal-pic two">' + pic(w.tones) + "</div></div>" + (note ? '<p class="q-why">' + note + "</p>" : "") + other;
}
function missWord(w, ok) {
if (ok) return;
st.miss[w.w] = (st.miss[w.w] || 0) + 1;
if (st.miss[w.w] === 3 && window.DECK) {
var id = Object.keys(DECK).find(function (k) { return DECK[k].z === w.w && (DECK[k].k === "word" || DECK[k].k === "tone"); });
if (id) { Store.addCards([id], "tones", true); toast(w.w + " keeps getting away: it's now in your review deck."); updateDue(); }
}
save();
}

function qTone(it) { return { clip: it.a, prompt: "Which tone do you hear?", rows: [toneRow(it.tone)], reveal: function (v) { return itemReveal(it, v[0]); }, record: function (v) { Store.recordTone(it.tone, v[0]); }, res: function () { return it; } }; }
function qWhich(it) {
return { clip: it.a, prompt: "Which word did you hear?", rows: [{ cls: "words", opts: shuffle(it.set.items).map(function (x) { return { val: x.tone, right: x === it, body: '<span class="opt-py ' + tcls(x.tone) + '" lang="zh-Latn-pinyin">' + esc(x.py) + '</span><span class="opt-en">' + esc(x.en) + "</span>", label: x.py + ", " + x.en }; }) }],
reveal: function (v) { return itemReveal(it, v[0]); }, record: function (v) { Store.recordTone(it.tone, v[0]); }, res: function () { return it; } };
}
function rivals(c) { var others = HEARD.filter(function (x) { return x !== c; }), near = shuffle(others.filter(function (x) { return x[0] === c[0] || x[1] === c[1]; })), far = shuffle(others.filter(function (x) { return near.indexOf(x) < 0; })); return near.slice(0, 2).concat(far, near.slice(2)).slice(0, 3); }
function qShape(w) {
var h = heardAs(w.combo);
return { clip: w.a, prompt: "Which shape did you hear?", rows: [{ cls: "pics", opts: shuffle([h].concat(rivals(h))).map(function (c) { return { val: c, right: c === h, body: '<span class="tone-pic wide" aria-hidden="true">' + pic([+c[0], +c[1]]) + '</span><span class="opt-name">' + comboLabel(c) + "</span>", label: comboLabel(c) }; }) }],
reveal: function (v) { return wordReveal(w, v[0]); }, record: function (v, ok) { Store.recordPair(w.combo, ok); missWord(w, ok); }, res: function () { return w; } };
}
function qDrill(w) {
var first = w.combo === "33" ? [2, 3] : w.tones[0];
return { clip: w.a, prompt: "Two syllables. What is the tone of each?", rows: [toneRow(first, false, "First syllable"), toneRow(w.tones[1], true, "Second syllable")],
reveal: function () { return wordReveal(w); },
record: function (v, ok) { st.pos[0][0] += [].concat(first).indexOf(v[0]) >= 0 ? 1 : 0; st.pos[0][1]++; st.pos[1][0] += v[1] === w.tones[1] ? 1 : 0; st.pos[1][1]++; Store.recordPair(w.combo, ok); missWord(w, ok); }, res: function () { return w; } };
}
var SANDHI_Q = { bu: ["How is [不] said here?", [4, 2], { 4: "bù", 2: "bú" }], yi: ["How is [一] said here?", [1, 4, 2], { 1: "yī", 4: "yì", 2: "yí" }], "33": ["How is the first syllable said?", [3, 2], { 3: "low (3rd)", 2: "rising (2nd)" }] };
function qSandhi(s) {
var d = SANDHI_Q[s.group], tones = s.group === "33" ? [3, 3] : s.last ? [4, s.said] : [s.said, s.next];
var why = s.group === "bu" ? (s.said === 2 ? "Before a 4th tone, 不 rises: <i>bú</i>." : "Before tones 1, 2 and 3, 不 keeps its 4th tone: <i>bù</i>.")
: s.group === "yi" ? (s.last ? "In numbers, dates and ordinals such as 第一, 一 keeps its 1st tone." : s.said === 2 ? "Before a 4th tone (or a light syllable that was once 4th, like 个), 一 rises: <i>yí</i>." : "Before tones 1, 2 and 3, 一 falls: <i>yì</i>.")
: "Two third tones in a row: the first rises, like a 2nd tone.";
return { clip: s.a, prompt: d[0].replace(/\[(.)\]/, '<span lang="zh-Hans">$1</span>'), rows: [{ cls: "words", opts: d[1].map(function (t) { return { val: t, right: t === s.said, body: '<span class="opt-py ' + tcls(t) + '" lang="zh-Latn-pinyin">' + esc(d[2][t]) + "</span>", label: d[2][t] }; }) }],
reveal: function () { return '<div class="reveal" data-pic><div class="reveal-ch two">' + zh(s.w, "gym-word") + '</div><div class="reveal-text"><div>' + py(s.py, s.last ? [4, s.said] : s.py.map(function (x, i) { return i ? s.next : s.said; }), s.j) + " " + hearBtn(s.a, "Listen") + '</div><div class="en">' + esc(s.en) + '</div></div><div class="reveal-pic two">' + pic(tones) + '</div></div><p class="q-why">' + why + "</p>"; },
record: function (v, ok) { if (s.group === "33") Store.recordPair("33", ok); }, res: function () { return null; } };
}

function pickItems(n) {
var tones = [];
while (tones.length < Math.min(n, 8)) tones = tones.concat(shuffle([1, 2, 3, 4]));
while (tones.length < n) tones.push(weighted([1, 2, 3, 4], function (t) { return need(toneScore(t)); }));
var sets = shuffle(SETS);
return shuffle(tones.slice(0, n)).map(function (t, i) { return sets[i % sets.length].items[t - 1]; });
}
function pickWords(n) {
var out = [], pool = [], from = COMBOS.filter(function (c) { return PAIR[c].length; });
while (out.length < n && from.length) {
if (!pool.length) pool = from.slice();
var c = weighted(pool, function (x) { return need(pairScore(x)); });
pool.splice(pool.indexOf(c), 1);
var left = PAIR[c].filter(function (w) { return out.indexOf(w) < 0; });
if (left.length) out.push(sample(left)); else if (out.length >= WORDS.length) break;
}
return out;
}

function round(cfg) {
var qs = cfg.make(), i = 0, right = 0, missed = [];
host.innerHTML = '<div class="gym-round"><div class="quiz-top"><a class="btn btn-ghost btn-sm" href="#' + (cfg.home || "home") + '">← Tone gym</a><span class="kicker">' + cfg.title + '</span><span class="quiz-count" aria-live="polite"></span></div><div class="progressbar quiz-meter" role="presentation"><span></span></div><div class="quiz-host"></div></div>';
var box = host.querySelector(".quiz-host"), fill = host.querySelector(".quiz-meter span"), count = host.querySelector(".quiz-count");
function show() {
count.textContent = (i + 1) + " / " + qs.length;
fill.style.width = (100 * i / qs.length) + "%";
mountQ(qs[i], box, function (ok) { if (ok) right++; else missed.push(qs[i]); i++; if (i < qs.length) show(); else finish(); }, { last: i === qs.length - 1 });
}
function finish() {
keys = null; fill.style.width = "100%"; count.textContent = "";
var best = Math.max(st.best[cfg.id] || 0, right), isBest = right > (st.best[cfg.id] || 0);
st.best[cfg.id] = best; save();
var share = right / qs.length;
box.innerHTML = '<div class="done-card"><h2>' + (share === 1 ? "A perfect ear." : share >= 0.8 ? "Sharp ears." : share >= 0.5 ? "Getting there." : "Tones take time: keep going.") + '</h2><p class="score-big">' + right + " / " + qs.length + "</p><p class=\"muted\">" + (isBest && right ? "Your best so far." : "Best: " + best) + "</p>" +
(missed.length ? "<p>Listen again to the ones that got away:</p>" : "") + '<div class="res-list">' + missed.map(function (q) { var r = q.res(); if (!r) return ""; return r.ch ? '<button class="res" type="button" data-say="' + r.a + '" data-pic>' + zh(r.ch, "kai " + tcls(r.tone)) + py([r.py], [r.tone]) + '<span class="res-pic">' + pic([r.tone], false) + "</span></button>" : '<button class="res" type="button" data-say="' + r.a + '" data-pic>' + wordZh(r) + py(r.py, r.tones, r.j) + '<span class="res-pic">' + pic(r.tones, false) + "</span></button>"; }).join("") + "</div>" +
'<div class="btn-row"><button class="btn btn-primary" type="button" data-again>Another round</button>' + (cfg.next ? '<a class="btn btn-secondary" href="#' + cfg.next[1] + '">' + cfg.next[0] + "</a>" : "") + '<a class="btn btn-ghost" href="#' + (cfg.home || "home") + '">Tone gym</a></div></div>';
box.querySelector("[data-again]").addEventListener("click", function () { round(cfg); });
box.querySelector("h2").setAttribute("tabindex", "-1"); box.querySelector("h2").focus();
}
show();
window.scrollTo(0, host.getBoundingClientRect().top + window.scrollY - 90);
}
var ROUNDS = {
tones: { id: "tones", title: "Pick the tone", home: "one", next: ["Which word?", "which"], make: function () { return pickItems(10).map(qTone); } },
which: { id: "which", title: "Which word?", home: "one", next: ["On to tone pairs", "two"], make: function () { return pickItems(10).map(qWhich); } },
shape: { id: "shape", title: "Hear the shape", home: "two", next: ["Tone by tone", "drill"], make: function () { return pickWords(10).map(qShape); } },
drill: { id: "drill", title: "Tone by tone", home: "two", next: ["Trouble spots", "mix"], make: function () { return pickWords(10).map(qDrill); } },
sandhi: { id: "sandhi", title: "一, 不 and 3 + 3", home: "sandhi-home", next: ["Trouble spots", "mix"], make: function () { return shuffle(G.sandhi).slice(0, 10).map(qSandhi); } },
mix: { id: "mix", title: "Trouble spots", home: "play", next: ["60-second sprint", "sprint"], make: function () { return shuffle(pickItems(4).map(qTone).concat(pickItems(2).map(qWhich), pickWords(6).map(function (w, i) { return i % 2 ? qDrill(w) : qShape(w); }))); } },
};

var sprintTimer = null;
function sprint() {
var SECONDS = 60, right = 0, asked = 0, ends = 0, queue = [], missed = [];
host.innerHTML = '<div class="gym-round"><div class="quiz-top"><a class="btn btn-ghost btn-sm" href="#play">← Tone gym</a><span class="kicker">60-second sprint</span><span class="quiz-count" aria-live="off">0</span></div><div class="progressbar quiz-meter" role="presentation"><span style="width:100%"></span></div><div class="quiz-host"></div></div>';
var box = host.querySelector(".quiz-host"), fill = host.querySelector(".quiz-meter span"), count = host.querySelector(".quiz-count");
function ask() {
if (Date.now() >= ends) return;
if (!queue.length) queue = pickItems(12);
var q = qTone(queue.pop());
mountQ(q, box, function (ok) { asked++; if (ok) right++; else missed.push(q.res()); count.textContent = String(right); ask(); }, { quick: true });
}
function finish() {
clearInterval(sprintTimer); keys = null; Audio_.stop();
var isBest = right > st.sprint; st.sprint = Math.max(st.sprint, right); save();
box.innerHTML = '<div class="done-card"><h2>' + (right >= 25 ? "Lightning ears." : right >= 15 ? "Quick ears." : right >= 8 ? "Warming up." : "Time!") + '</h2><p class="score-big">' + right + '</p><p class="muted">right out of ' + asked + (isBest && right ? " · your best so far" : " · best " + st.sprint) + '</p><div class="btn-row"><button class="btn btn-primary" type="button" data-again>Run it again</button><a class="btn btn-secondary" href="#mix">Trouble spots</a><a class="btn btn-ghost" href="#home">Tone gym</a></div></div>';
box.querySelector("[data-again]").addEventListener("click", sprint);
box.querySelector("h2").setAttribute("tabindex", "-1"); box.querySelector("h2").focus();
}
box.innerHTML = '<div class="done-card"><h2>60 seconds. One syllable at a time.</h2><p>Hear it, pick the tone, and the next one plays straight away.' + (matchMedia("(hover: hover)").matches ? " Keys 1 to 4 are fastest." : "") + "</p>" + (st.sprint ? '<p class="muted">Best so far: ' + st.sprint + "</p>" : "") + '<div class="btn-row"><button class="btn btn-primary" type="button" data-go-sprint>Start</button></div></div>';
box.querySelector("[data-go-sprint]").addEventListener("click", function () {
ends = Date.now() + SECONDS * 1000;
sprintTimer = setInterval(function () { var left = ends - Date.now(); fill.style.width = Math.max(0, 100 * left / (SECONDS * 1000)) + "%"; if (left <= 0) finish(); }, 100);
ask();
});
}

function setView(set) {
var i = SETS.indexOf(set), prev = SETS[(i - 1 + SETS.length) % SETS.length], next = SETS[(i + 1) % SETS.length];
host.innerHTML = '<div class="gym-lesson"><div class="quiz-top"><a class="btn btn-ghost btn-sm" href="#one">← All syllables</a><span class="muted">' + (i + 1) + " of " + SETS.length + '</span><span class="lesson-arrows"><a class="btn btn-secondary btn-sm" href="#s-' + prev.syl + '" aria-label="Previous syllable">←</a><a class="btn btn-secondary btn-sm" href="#s-' + next.syl + '" aria-label="Next syllable">→</a></span></div>' +
'<h2 class="gym-h">One syllable, four words: <span lang="zh-Latn-pinyin">' + esc(set.syl) + "</span></h2><p>Same consonant, same vowel. Only the tune changes, and with it the word. Tap each one, then play all four and follow the lines.</p>" +
'<div class="four">' + set.items.map(function (it) { return '<button class="four-card ' + tcls(it.tone) + '" type="button" data-say="' + it.a + '" data-pic aria-label="Listen to ' + esc(it.py) + ", " + esc(it.en) + '"><span class="four-tone"><b>' + it.tone + "</b> " + TONE[it.tone][2] + '</span><span class="four-pic">' + pic([it.tone]) + "</span>" + zh(it.ch, "kai four-ch") + py([it.py], [it.tone]) + '<span class="en">' + esc(it.en) + "</span></button>"; }).join("") + "</div>" +
'<div class="btn-row"><button class="btn btn-secondary" type="button" data-all>Play all four</button></div><h3>Your turn</h3><p class="muted">Three quick questions on this syllable.</p><div class="turn-host"><button class="btn btn-primary" type="button" data-test>Test my ear</button></div></div>';
host.querySelector("[data-all]").addEventListener("click", function () { playSeq(set.items.map(function (it) { return it.a; }), host.querySelectorAll(".four-card")); });
host.querySelector("[data-test]").addEventListener("click", function () {
var qs = shuffle(set.items).slice(0, 3).map(function (it, k) { return k === 1 ? qWhich(it) : qTone(it); }), k = 0, box = host.querySelector(".turn-host");
(function one() { mountQ(qs[k], box, function () { k++; if (k < qs.length) one(); else { keys = null; var first = !st.sets[set.syl]; st.sets[set.syl] = 1; save(); if (first) toast(set.syl + ": four tones heard."); box.innerHTML = '<div class="btn-row"><a class="btn btn-primary" href="#s-' + next.syl + '">Next syllable: ' + next.syl + '</a><a class="btn btn-secondary" href="#tones">Pick the tone: 10 questions</a><a class="btn btn-ghost" href="#one">All syllables</a></div>'; } }); })();
});
}
function playSeq(ids, cards) {
var k = 0;
(function nx() { if (k >= ids.length) return; var c = cards[k], svg = c && c.querySelector("svg.tp"); if (!say(ids[k], function (dur) { if (c) { c.classList.add("on"); setTimeout(function () { c.classList.remove("on"); }, dur * 1000 + 150); } trace(svg, dur); setTimeout(nx, dur * 1000 + 320); })) return; k++; })();
}
var FIRST = { 1: "Start high and hold it flat, as if singing one note.", 2: "Start in the middle of your voice and climb.", 3: "Start low and stay low: before another syllable the third tone has no time to come back up.", 4: "Start at the top and drop fast, like a firm “No!”" };
var SECOND = { 1: "Then the second syllable sits high and level.", 2: "Then the second syllable rises.", 3: "Then the second syllable dips to the bottom of the voice.", 4: "Then the second syllable falls from the top." };
var LIGHT = { 1: "The light syllable lands a little below the high first one.", 2: "The light syllable lands in the middle, about where the rise began.", 3: "The light syllable pops up above the low first one: the best clue that the first was a third tone.", 4: "The light syllable lands at the bottom, where the fall ended." };
function pairView(c) {
var words = PAIR[c], tones = [+c[0], +c[1]], i = COMBOS.indexOf(c), prev = COMBOS[(i - 1 + COMBOS.length) % COMBOS.length], next = COMBOS[(i + 1) % COMBOS.length];
var tips = c === "33" ? ["Written with two third tones, said as second + third. Two low dips in a row are awkward, so the first one rises. You can't hear the difference from 2 + 3: you have to know the word."] : [FIRST[tones[0]], tones[1] ? SECOND[tones[1]] : LIGHT[tones[0]]];
host.innerHTML = '<div class="gym-lesson"><div class="quiz-top"><a class="btn btn-ghost btn-sm" href="#two">← All tone pairs</a><span class="muted">' + (i + 1) + " of " + COMBOS.length + '</span><span class="lesson-arrows"><a class="btn btn-secondary btn-sm" href="#p-' + prev + '" aria-label="Previous pair">←</a><a class="btn btn-secondary btn-sm" href="#p-' + next + '" aria-label="Next pair">→</a></span></div>' +
'<div class="pair-head" data-pic><div class="pair-pic">' + pic(tones) + '</div><div><h2 class="gym-h">Tone pair <span class="' + tcls(tones[0]) + '">' + c[0] + '</span> + <span class="' + tcls(tones[1]) + '">' + (tones[1] ? c[1] : "light") + "</span></h2><p>" + spokenDesc(tones) + (c === "33" ? " (said 2 + 3)" : "") + "</p></div></div>" +
'<div class="tips">' + tips.map(function (t) { return "<p>" + t + "</p>"; }).join("") + "</div>" +
"<h3>" + words.length + " words with this pair</h3>" + (words.some(function (w) { return w.src; }) ? '<p class="small muted">Words marked with a lesson number come from lessons you have finished.</p>' : "") +
'<div class="word-grid">' + words.map(function (w) { return '<button class="word-card" type="button" data-say="' + w.a + '" data-pic aria-label="Listen to ' + esc(joinPy(w.py, w.j)) + ", " + esc(w.en) + '">' + wordZh(w) + '<span class="word-text">' + py(w.py, w.tones, w.j) + '<span class="en">' + esc(w.en) + (w.src ? ' <span class="tag">' + w.src.replace("-", ".") + "</span>" : "") + '</span></span><span class="word-pic">' + pic(w.tones, false) + "</span></button>"; }).join("") + "</div>" +
'<h3>Your turn</h3><p class="muted">Four words: some with this pair, some with a pair that is easy to take for it.</p><div class="turn-host"><button class="btn btn-primary" type="button" data-test>Test my ear</button></div></div>';
host.querySelector("[data-test]").addEventListener("click", function () {
var others = rivals(heardAs(c)).slice(0, 2).map(function (x) { var l = PAIR[x] || PAIR[COMBOS.find(function (y) { return heardAs(y) === x; })]; return l && l.length ? sample(l) : null; }).filter(Boolean);
var qs = shuffle(shuffle(words).slice(0, 2).concat(others)).map(qShape), k = 0, box = host.querySelector(".turn-host");
(function one() { mountQ(qs[k], box, function () { k++; if (k < qs.length) one(); else { keys = null; st.seen[c] = 1; save(); box.innerHTML = '<div class="btn-row"><a class="btn btn-primary" href="#p-' + next + '">Next pair: ' + comboLabel(next) + '</a><a class="btn btn-secondary" href="#shape">Hear the shape: 10 questions</a><a class="btn btn-ghost" href="#two">All tone pairs</a></div>'; } }); })();
});
}

var card = function (hash, title, text, meta) { return '<a class="play-card" href="#' + hash + '"><h3>' + title + "</h3><p>" + text + "</p>" + (meta ? '<span class="muted small">' + meta + "</span>" : "") + "</a>"; };
var bestLine = function (id, of) { return st.best[id] ? "Best: " + st.best[id] + " / " + of : ""; };
function homeView() {
var seen = SETS.filter(function (s) { return st.sets[s.syl]; }).length;
var cell = function (c) {
if (!PAIR[c] || !PAIR[c].length) return '<span class="pair-cell none" aria-hidden="true"></span>';
var sc = pairScore(c), t = [+c[0], +c[1]];
return '<a class="pair-cell' + (st.seen[c] ? " seen" : "") + '" href="#p-' + c + '" aria-label="' + comboLabel(c) + ": " + PAIR[c].length + " words" + (sc[1] >= 3 ? ", " + pct(sc[0], sc[1]) + "% right" : "") + '"><span class="pc-pic">' + pic(t, false) + '</span><span class="pc-name">' + comboLabel(c) + '</span><span class="pc-score' + (sc[1] >= 3 ? (sc[0] / sc[1] >= 0.8 ? " good" : sc[0] / sc[1] < 0.5 ? " weak" : "") : "") + '">' + (sc[1] >= 3 ? pct(sc[0], sc[1]) + "%" : "·") + "</span></a>";
};
var tr = toneScore(), cells = "", worst = null;
for (var t = 1; t <= 4; t++) {
var row = st.conf[t] || [0, 0, 0, 0], n = row.reduce(function (a, b) { return a + b; }, 0);
cells += '<tr><th scope="row" class="' + tcls(t) + '">' + t + " · " + TONE[t][1] + "</th>" + row.map(function (v, k) { if (k + 1 !== t && v && (!worst || v > worst.v)) worst = { v: v, n: n, t: t, as: k + 1 }; return '<td class="ear-cell' + (k + 1 === t ? " hit" : v ? " miss" : "") + '" style="--a:' + (n ? (0.12 + 0.88 * v / n).toFixed(2) : 0) + '">' + (n ? Math.round(100 * v / n) + "%" : "·") + "</td>"; }).join("") + "</tr>";
}
var pr = pairScore(), hard = COMBOS.filter(function (c) { var s = pairScore(c); return s[1] >= 3 && s[0] / s[1] < 0.6; }).sort(function (a, b) { return pairScore(a)[0] / pairScore(a)[1] - pairScore(b)[0] / pairScore(b)[1]; }).slice(0, 3);
var sandhiGroups = { bu: "[不] before each tone", yi: "[一] before each tone", "33": "Two third tones" };
host.innerHTML =
'<section class="gym-sec" id="how" aria-labelledby="g-how"><h2 id="g-how">How tones work</h2><p>The pitch of your voice is part of a Chinese word, as much as its consonants and vowels. The pictures show pitch from low to high as time runs left to right.</p>' +
'<div class="how-four">' + (SET.ma || SETS[0]).items.map(function (it) { return '<button class="how-tone ' + tcls(it.tone) + '" type="button" data-say="' + it.a + '" data-pic aria-label="Listen to ' + esc(it.py) + '">' + pic([it.tone]) + "<b>" + it.tone + "</b>" + py([it.py], [it.tone]) + '<span class="en">' + esc(it.en) + "</span></button>"; }).join("") + "</div></section>" +
'<section class="gym-sec" id="one" aria-labelledby="g-one"><h2 id="g-one">One syllable</h2><p>Hear a single syllable and say which tone it carries. Start with a few syllables to tune your ear, then take a round.</p>' +
'<div class="play-grid">' + card("tones", "Pick the tone", "Ten syllables: hear each one and choose its shape. The tones you miss come back more often.", bestLine("tones", 10)) + card("which", "Which word?", "Ten syllables: hear one and choose between four words spelled the same apart from the tone mark.", bestLine("which", 10)) + "</div>" +
'<p class="muted small">' + seen + " of " + SETS.length + ' syllables heard</p><div class="syl-tiles">' + SETS.map(function (s) { return '<a class="syl-tile' + (st.sets[s.syl] ? " seen" : "") + '" href="#s-' + s.syl + '"><span lang="zh-Latn-pinyin">' + s.syl + '</span><span class="zh" lang="zh-Hans">' + s.items.map(function (it) { return '<span class="' + tcls(it.tone) + '">' + esc(it.ch) + "</span>"; }).join("") + "</span></a>"; }).join("") + "</div></section>" +
'<section class="gym-sec" id="two" aria-labelledby="g-two"><h2 id="g-two">Tone pairs</h2><p>Most words have two syllables, and tones change shape when they meet. Each square is one tone pair with real words to hear: ' + WORDS.length + " words" + (fromLessons ? ", " + fromLessons + " of them from lessons you've finished" : "; words from your lessons join them as you finish each lesson") + ".</p>" +
'<div class="pair-wrap" tabindex="0" role="region" aria-label="Tone pairs grid"><div class="pair-grid"><span class="pg-corner">first ↓ second →</span>' + [1, 2, 3, 4, 0].map(function (b) { return '<span class="pg-col ' + tcls(b) + '">' + (b || "light") + "</span>"; }).join("") + [1, 2, 3, 4].map(function (a) { return '<span class="pg-row ' + tcls(a) + '">' + a + "</span>" + [1, 2, 3, 4, 0].map(function (b) { return cell("" + a + b); }).join(""); }).join("") + "</div></div>" +
'<div class="play-grid">' + card("shape", "Hear the shape", "Ten words: hear each one and choose the picture of its two tones.", bestLine("shape", 10)) + card("drill", "Tone by tone", "Ten words: name the tone of the first syllable, then the second.", bestLine("drill", 10)) + "</div></section>" +
'<section class="gym-sec" id="sandhi-home" aria-labelledby="g-sandhi"><h2 id="g-sandhi">Tone changes: <span lang="zh-Hans">一</span>, <span lang="zh-Hans">不</span> and 3 + 3</h2><p>Three tones change with the syllable after them. The course writes the spoken tone of <span lang="zh-Hans">一</span> and <span lang="zh-Hans">不</span>, and the dictionary tones of 3 + 3.</p>' +
Object.keys(sandhiGroups).map(function (g) { return '<h3>' + sandhiGroups[g].replace(/\[(.)\]/, '<span lang="zh-Hans">$1</span>') + '</h3><div class="word-grid">' + G.sandhi.filter(function (s) { return s.group === g; }).map(function (s) { var tn = g === "33" ? [3, 3] : s.last ? [4, s.said] : [s.said, s.next]; return '<button class="word-card" type="button" data-say="' + s.a + '" data-pic aria-label="Listen to ' + esc(joinPy(s.py, s.j)) + '">' + zh(s.w, "gym-word") + '<span class="word-text">' + py(s.py, s.last ? [4, s.said] : s.py.map(function (x, i) { return i ? s.next : s.said; }), s.j) + '<span class="en">' + esc(s.en) + '</span></span><span class="word-pic">' + pic(tn, false) + "</span></button>"; }).join("") + "</div>"; }).join("") +
'<div class="play-grid">' + card("sandhi", "Hear the change", "Ten words: is it bù or bú, yī, yì or yí, and does the first third tone rise?", bestLine("sandhi", 10)) + "</div></section>" +
'<section class="gym-sec" id="play" aria-labelledby="g-play"><h2 id="g-play">Keep your ear in</h2><div class="play-grid">' + card("mix", "Trouble spots", "Twelve questions of every kind, leaning on the tones and pairs you get wrong, in lessons and tests too.", bestLine("mix", 12)) + card("sprint", "60-second sprint", "Single syllables as fast as you can name them. A good warm-up before a lesson.", st.sprint ? "Best: " + st.sprint : "") + "</div></section>" +
'<section class="gym-sec" id="ear" aria-labelledby="g-ear"><h2 id="g-ear">Your ear</h2><div class="ear-grid"><div class="panel"><h3>One syllable</h3><div class="gtable-wrap" tabindex="0" role="region" aria-label="Tones played against tones answered"><table class="ear-table"><caption class="visually-hidden">Each row is a tone that was played; each column what you called it.</caption><thead><tr><th scope="col">Played ↓ you said →</th>' + [1, 2, 3, 4].map(function (t) { return '<th scope="col" class="' + tcls(t) + '">' + t + "</th>"; }).join("") + "</tr></thead><tbody>" + cells + "</tbody></table></div>" +
"<p>" + (!tr[1] ? "Nothing here yet. Answer a few questions here or in a lesson's tone check, and this table fills in." : "<b>" + pct(tr[0], tr[1]) + "% right</b> over " + tr[1] + " syllables. " + (worst ? "Your most common slip: hearing the " + TONE[worst.t][0] + " as the " + TONE[worst.as][0] + " (" + worst.v + " of " + worst.n + ")." : "No slips so far.")) + "</p></div>" +
'<div class="panel"><h3>Two syllables</h3><p>' + (!pr[1] ? "Nothing here yet. The squares in Tone pairs show a score once you've heard a pair three times." : "<b>" + pct(pr[0], pr[1]) + "% right</b> over " + pr[1] + " words. " + (hard.length ? "Hardest so far: " + hard.map(comboLabel).join(", ") + "." : "")) + "</p>" +
(st.pos[0][1] ? "<p>Tone by tone, you get the first syllable right <b>" + pct(st.pos[0][0], st.pos[0][1]) + "%</b> of the time and the second <b>" + pct(st.pos[1][0], st.pos[1][1]) + "%</b>.</p>" : "") +
'<div class="btn-row">' + hard.map(function (c) { return '<a class="btn btn-secondary btn-sm" href="#p-' + c + '">' + comboLabel(c) + "</a>"; }).join("") + '<a class="btn btn-ghost btn-sm" href="#mix">Practice trouble spots</a></div></div></div></section>';
}

var ANCHORS = ["how", "one", "two", "sandhi-home", "play", "ear"];
var lastKind = null;
function render(force) {
var h = (location.hash || "#home").slice(1);
keys = null; clearInterval(sprintTimer); Audio_.stop();
if (h.indexOf("s-") === 0 && SET[h.slice(2)]) { lastKind = "lesson"; setView(SET[h.slice(2)]); window.scrollTo(0, host.getBoundingClientRect().top + window.scrollY - 90); return; }
if (h.indexOf("p-") === 0 && PAIR[h.slice(2)]) { lastKind = "lesson"; pairView(h.slice(2)); window.scrollTo(0, host.getBoundingClientRect().top + window.scrollY - 90); return; }
if (ROUNDS[h]) { lastKind = "quiz"; round(ROUNDS[h]); return; }
if (h === "sprint") { lastKind = "quiz"; sprint(); return; }
if (lastKind !== "home" || force) { homeView(); lastKind = "home"; }
var a = ANCHORS.indexOf(h) >= 0 ? document.getElementById(h) : null;
if (a) requestAnimationFrame(function () { a.scrollIntoView({ behavior: "auto" }); });
}
window.addEventListener("hashchange", function () { render(); });
render(true);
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