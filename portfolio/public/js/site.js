// Three small things: before/after switches, videos that play while visible, tap to enlarge.
(function () {
  "use strict";
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  all("[data-js]").forEach(function (el) { el.hidden = false; });

  all(".compare").forEach(function (box) {
    var btns = all(".seg button", box), views = all(".stage > *", box);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        btns.forEach(function (x, j) { x.setAttribute("aria-pressed", String(i === j)); views[j].classList.toggle("off", i !== j); });
      });
    });
  });

  // Visitors who prefer less motion press play themselves.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !v.dataset.stopped) { var p = v.play(); if (p) p.catch(function () {}); }
        else if (!e.isIntersecting && !v.paused) { v.dataset.auto = 1; v.pause(); }
      });
    }, { threshold: .4 });
    all("video").forEach(function (v) {
      v.addEventListener("pause", function () { if (v.dataset.auto) delete v.dataset.auto; else v.dataset.stopped = 1; });
      v.addEventListener("play", function () { delete v.dataset.stopped; });
      seen.observe(v);
    });
  }

  var zooms = all("a[data-zoom]"), box = document.createElement("dialog");
  if (!zooms.length || !box.showModal) return;
  box.className = "lightbox"; box.setAttribute("aria-label", "Enlarged image");
  box.innerHTML = '<img alt=""><button type="button" aria-label="Close">✕</button>';
  document.body.appendChild(box);
  zooms.forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault(); box.firstChild.src = a.href; box.firstChild.alt = a.querySelector("img").alt; box.showModal();
    });
  });
  box.addEventListener("click", function () { box.close(); });
})();
