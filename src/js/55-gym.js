// 声调 Tone gym: the Mandarin Tone Trainer's rounds (../tone-trainer/src/app), woven into the course.
// One syllable (36 sets of four), tone pairs (the trainer's starter words + words from lessons the learner
// has finished), sandhi (一, 不, 3 + 3), trouble spots, a 60-second sprint and "Your ear". Scores live in the
// course's progress store (Store.load().gym), so lessons and tests feed it and export/import carries it.
function initGym() {
  var G = window.GYM || { sets: [], pairs: {}, sandhi: [] };
  var host = document.getElementById("gym");
  if (!host) return;
  var st = Store.load().gym;
  var save = function () { Store.save(); };
  var anyAudio = G.sets.some(function (s) { return s.items.some(function (it) { return Audio_.has(it.a); }); });
  if (!anyAudio) document.querySelector("[data-gym-noaudio]").hidden = false;

  // ---------- data ----------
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

  // ---------- helpers ----------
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

  // ---------- pitch pictures (same drawing as the lessons' tone focus boxes) ----------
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
  // pinyin by word (GB/T 16159, DESIGN §4): `j` holds the separator before each syllable after the first
  // ("" in jīntiān, " " in bú kèqi, "-" in dì-yī, "'" in wǎn'ān); a single syllable has none
  var joinPy = function (syls, j) { return syls.map(function (x, i) { return (i ? (j ? j[i - 1] : " ") : "") + x; }).join(""); };
  var py = function (syls, tones, j) { return '<span class="py" lang="zh-Latn-pinyin">' + syls.map(function (x, i) { return (i ? esc(j ? j[i - 1] : " ") : "") + '<span class="' + tcls(tones[i]) + '">' + esc(x) + "</span>"; }).join("") + "</span>"; };
  var wordZh = function (w) { return '<span class="zh gym-word" lang="zh-Hans">' + Array.from(w.w).map(function (c, i) { return '<span class="' + tcls(w.tones[i]) + '">' + esc(c) + "</span>"; }).join("") + "</span>"; };
  var hearBtn = function (id, label) { return '<button class="play gym-hear" type="button" data-say="' + id + '"' + (Audio_.has(id) ? "" : " data-missing") + ' aria-label="' + esc(label || "Listen") + '">' + playIcons() + "</button>"; };

  // a play button inside the gym traces the nearest pitch picture as the clip plays
  host.addEventListener("click", function (e) {
    var b = e.target.closest("[data-say]");
    if (!b) return;
    e.stopPropagation();
    var svg = (b.closest("[data-pic]") || host).querySelector("svg.tp");
    say(b.dataset.say, function (dur) { trace(svg, dur); });
  });

  // ---------- one question ----------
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

  // ---------- reveals ----------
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

  // ---------- kinds of question ----------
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

  // ---------- choosing what to ask ----------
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

  // ---------- rounds ----------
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

  // ---------- lesson views: one syllable set, one tone pair ----------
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

  // ---------- the gym's home ----------
  var card = function (hash, title, text, meta) { return '<a class="play-card" href="#' + hash + '"><h3>' + title + "</h3><p>" + text + "</p>" + (meta ? '<span class="muted small">' + meta + "</span>" : "") + "</a>"; };
  var bestLine = function (id, of) { return st.best[id] ? "Best: " + st.best[id] + " / " + of : ""; };
  function homeView() {
    var seen = SETS.filter(function (s) { return st.sets[s.syl]; }).length;
    var cell = function (c) {
      if (!PAIR[c] || !PAIR[c].length) return '<span class="pair-cell none" aria-hidden="true"></span>';
      var sc = pairScore(c), t = [+c[0], +c[1]];
      return '<a class="pair-cell' + (st.seen[c] ? " seen" : "") + '" href="#p-' + c + '" aria-label="' + comboLabel(c) + ": " + PAIR[c].length + " words" + (sc[1] >= 3 ? ", " + pct(sc[0], sc[1]) + "% right" : "") + '"><span class="pc-pic">' + pic(t, false) + '</span><span class="pc-name">' + comboLabel(c) + '</span><span class="pc-score' + (sc[1] >= 3 ? (sc[0] / sc[1] >= 0.8 ? " good" : sc[0] / sc[1] < 0.5 ? " weak" : "") : "") + '">' + (sc[1] >= 3 ? pct(sc[0], sc[1]) + "%" : "·") + "</span></a>";
    };
    // your ear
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

  // ---------- routes ----------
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
