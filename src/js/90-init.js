// Start-up: shared behaviors, then the page's own.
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
