(function(){"use strict";
var initLesson = null, initGym = null, initTest = null;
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