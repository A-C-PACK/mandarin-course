// Progress store: everything the learner does, in localStorage, exportable as JSON.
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
  // Tone gym records, shared with lessons and tests: a tone was played and the learner called it `said`.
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

  // Merge an imported file: keep whichever copy of each lesson/test/card is further along.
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
