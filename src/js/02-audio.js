// Audio: one shared player for every play button, "play all" sequences, slower speed.
// In a draft build some clips aren't recorded yet (window.MISSING_AUDIO): their buttons say so
// instead of requesting a file that isn't there.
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
  function rate() { return Store.load().settings.rate || 1; }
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
    a.playbackRate = rate();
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
    var s = Store.load(); s.settings.rate = r; Store.save();
    if (el) el.playbackRate = r;
    document.querySelectorAll("[data-rate]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.rate === r)); });
  }
  function init(r) {
    root = r;
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-audio]");
      if (b) { play(b.dataset.audio); return; }
      var all = e.target.closest("[data-play-all]");
      if (all) { var pl = all.closest("[data-player]"); playAll(pl.dataset.player.split(",").filter(Boolean), pl); return; }
      var rt = e.target.closest("[data-rate]");
      if (rt) setRate(+rt.dataset.rate);
    });
    var r0 = rate();
    document.querySelectorAll("[data-rate]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.rate === r0)); });
    var offered = Array.prototype.map.call(document.querySelectorAll("[data-rate]"), function (b) { return +b.dataset.rate; });
    if (offered.length && offered.indexOf(r0) < 0) setRate(r0 < 1 ? Math.min.apply(null, offered) : 1);
  }
  return { init: init, play: play, playAll: playAll, stop: stop, has: has };
})();
