// Interactions. Every page reads fine without this file; demos stay hidden until it runs.
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pressed = function (b) { return b.getAttribute("aria-pressed") === "true"; };
  var press = function (b, v) { b.setAttribute("aria-pressed", v ? "true" : "false"); };
  document.documentElement.classList.add("js");
  $$("[data-js]").forEach(function (el) { el.hidden = false; });

  /* Home: panels stack while scrolling. Keep a focused control from hiding under the next panel. */
  var panels = $$(".panel");
  panels.forEach(function (p, i) {
    var home = function () { var y = p.parentNode.getBoundingClientRect().top + scrollY; for (var n = 0; n < i; n++) y += panels[n].offsetHeight + parseFloat(getComputedStyle(p.parentNode).rowGap); return y - 12; };
    p.addEventListener("focusin", function (e) {
      if (!e.target.matches(":focus-visible")) return;
      var r = e.target.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (getComputedStyle(p).position === "sticky" && (!hit || !p.contains(hit))) scrollTo({ top: home(), behavior: "instant" });
    });
    $$('a[href="#' + p.id + '"]').forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); scrollTo({ top: home(), behavior: calm ? "instant" : "smooth" }); $(".btn", p).focus({ preventScroll: true }); }); });
    $(".txt .btn", p).addEventListener("click", function () { p.style.viewTransitionName = "stage"; });
  });
  addEventListener("pageshow", function () { panels.forEach(function (p) { p.style.viewTransitionName = ""; }); });

  /* Home: topics change the page as you tap */
  var mini = $("[data-demo=mini]");
  if (mini) {
    var mt = $$(".topic", mini), picks = [], out = $(".feed-row", mini), why = $(".because", mini);
    var name = function (b) { return $("span", b).textContent; };
    var fill = function () {
      var prev = $$("p", out).map(function (p) { return p.textContent; });
      out.textContent = "";
      picks.concat(mt.filter(function (b) { return picks.indexOf(b) < 0; })).slice(0, 4).forEach(function (b, i) {
        var d = document.createElement("div"), p = document.createElement("p"); p.textContent = name(b); d.append($("img", b).cloneNode(), p);
        if (prev[i] === p.textContent) d.style.animation = "none"; d.style.setProperty("--i", i); out.appendChild(d);
      });
      why.textContent = "Your home page: " + (picks.length ? "because you like " + picks.slice(0, 3).map(name).join(", ") : "popular on Skillshare");
    };
    mt.forEach(function (b) { b.addEventListener("click", function () { var at = picks.indexOf(b); if (at < 0) picks.unshift(b); else picks.splice(at, 1); press(b, at < 0); fill(); }); });
    fill();
  }

  /* The funnel: gaps come with an action */
  $$("[data-demo=funnel]").forEach(function (f) {
    var start = { sent: 16, joined: 8, learning: 6 }, v, say = $(".act p", f), b = function (k) { return $("[data-act=" + k + "]", f); };
    var draw = function () {
      ["sent", "joined", "learning"].forEach(function (k) { var d = $("[data-k=" + k + "]", f); d.style.setProperty("--v", v[k]); $("dd", d).textContent = v[k]; });
      var free = 32 - v.sent, wait = v.sent - v.joined;
      $("[data-k=sent]", f).classList.toggle("hot", free > 0); $("[data-k=joined]", f).classList.toggle("hot", !free && wait > 0);
      b("invite").hidden = !free; b("resend").hidden = !wait; b("reset").hidden = free + wait > 0;
      say.textContent = [free && free + " seats available", wait && wait + " pending invitations"].filter(Boolean).join(", ") || "Every seat is filled. Next: get " + (32 - v.learning) + " members learning.";
    };
    var act = function (k, fn) { b(k).addEventListener("click", function () { fn(); draw(); if (b(k).hidden) $(".act .btn:not([hidden])", f).focus({ preventScroll: true }); }); };
    act("invite", function () { v.sent = 32; }); act("resend", function () { v.joined = v.sent; });
    act("reset", function () { v = Object.assign({}, start); });
    v = Object.assign({}, start); draw();
  });

  /* Before / after */
  $$(".compare").forEach(function (box) {
    var btns = $$(".seg button", box), views = $$(".stage > *", box);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        btns.forEach(function (x, j) { press(x, i === j); views[j].classList.toggle("off", i !== j); });
      });
    });
  });

  /* Try: topic picker */
  var app = $("[data-demo=topics]");
  if (app) {
    var sheet = $(".sheet", app), feed = $(".feed", app), rows = $$(".feed-row", app), go = $(".sk", app), tb = $$(".topic", app);
    tb.forEach(function (b) { b.addEventListener("click", function () { press(b, !pressed(b)); go.disabled = !tb.some(pressed); }); });
    go.addEventListener("click", function () {
      rows.forEach(function (r) { r.textContent = ""; });
      var left = tb.filter(function (b) { return !pressed(b); }).slice(0, 4);
      $(".more", feed).hidden = !left.length;
      tb.filter(pressed).concat(left).forEach(function (b, i) {
        var d = document.createElement("div"), im = $("img", b).cloneNode(), p = document.createElement("p");
        d.style.setProperty("--i", i); p.textContent = $("span", b).textContent;
        d.append(im, p); rows[pressed(b) ? 0 : 1].appendChild(d);
      });
      sheet.hidden = true; feed.hidden = false; $("h3", feed).focus();
    });
    $(".btn", feed).addEventListener("click", function () { feed.hidden = true; sheet.hidden = false; tb[0].focus(); });
  }

  /* Try: how far down are the comments? */
  var pane = $(".pane.scroll");
  if (pane) {
    var read = $(".read", pane.parentNode), found = false;
    pane.addEventListener("scroll", function () {
      if (found) return;
      var last = $$("img", pane)[1];
      if (pane.scrollTop + pane.clientHeight >= last.offsetTop + last.offsetHeight * .68) { found = true; read.textContent = "Found them, below all the artwork. To reply you’d scroll back up, or rely on memory."; }
      else read.textContent = "Still scrolling. No comments yet.";
    }, { passive: true });
  }

  /* Try: phone prototype, real screens with tappable areas in % of the image */
  $$(".proto").forEach(function (proto) {
    var S = JSON.parse($("script", proto).textContent), img = $(".phone img", proto), phone = $(".phone", proto), h = $(".say h3", proto), p = $(".say p", proto), back = $(".back", proto), trail = [], cur = "";
    Object.keys(S).forEach(function (k) { S[k].src = $('[data-screen="' + k + '"]', proto).getAttribute("src"); });
    var to = function (k, move) {
      cur = k; var s = S[k];
      img.src = s.src; img.alt = s.alt; h.textContent = s.h; if (p) p.textContent = s.p; if (back) back.disabled = !trail.length;
      $$(".hot", phone).forEach(function (b) { b.remove(); });
      s.hot.forEach(function (a, i) {
        var b = document.createElement("button"); b.type = "button"; b.className = "hot"; b.setAttribute("aria-label", a[0]);
        ["left", "top", "width", "height"].forEach(function (q, n) { b.style[q] = a[n + 2] + "%"; });
        b.addEventListener("click", function () { trail.push(cur); to(a[1], true); }); phone.appendChild(b);
        if (move && !i) b.focus({ preventScroll: true });
      });
    };
    if (back) back.addEventListener("click", function () { if (trail.length) to(trail.pop()); });
    if (back) $(".restart", proto).addEventListener("click", function () { trail = []; to(Object.keys(S)[0]); });
    to(Object.keys(S)[0]);
  });

  /* Try: fit the free plan */
  var plan = $("[data-demo=plan]");
  if (plan) {
    var done = $(".done", plan), cta = $(".cta", plan);
    var check = function () {
      var ok = $$(".limit", plan).map(function (l) {
        var max = +l.dataset.max, left = $$("li button", l).filter(function (b) { return !pressed(b); }).length, over = left - max, m = $(".meter", l);
        m.textContent = left + "/" + max + " free " + l.dataset.unit; m.classList.toggle("ok", over <= 0);
        $("h3", l).textContent = over > 0 ? l.dataset.verb + " " + over + " " + (over === 1 ? l.dataset.unit.slice(0, -1) : l.dataset.unit) : "You’re within the limit";
        return over <= 0 ? "" : over + " " + (over === 1 ? l.dataset.unit.slice(0, -1) : l.dataset.unit);
      }).filter(Boolean);
      cta.disabled = ok.length > 0; done.textContent = ok.length ? "Still over by " + ok.join(" and ") + ". Tap a row to remove it, tap again to bring it back." : "Both limits met. Nothing was removed without you choosing it.";
    };
    $$("li button", plan).forEach(function (b) { b.addEventListener("click", function () { press(b, !pressed(b)); check(); }); });
    cta.addEventListener("click", function () {
      var all = $$("li button", plan);
      if (plan.dataset.done) { delete plan.dataset.done; all.forEach(function (b) { b.disabled = false; press(b, false); }); cta.textContent = "Downgrade to a Free Plan"; check(); all[0].focus(); return; }
      plan.dataset.done = 1; all.forEach(function (b) { b.disabled = true; }); cta.textContent = "Start again";
      done.textContent = "You’re on the Free plan. Archived workspaces can be reinstated at any time, up to the limit of 5."; });
    check();
  }

  /* Copy email */
  $$(".copy").forEach(function (b) {
    var t = b.textContent;
    b.addEventListener("click", function () {
      var a = $(".email a"), sel = function () { getSelection().selectAllChildren(a); b.textContent = "Selected, press copy"; };
      try { navigator.clipboard.writeText(a.textContent).then(function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 2000); }, sel); } catch (e) { sel(); }
    });
  });

  /* Videos play only while visible, and never on their own with reduced motion */
  if (!calm && "IntersectionObserver" in window) {
    var vo = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { if (!v.dataset.stopped) { var r = v.play(); if (r) r.catch(function () {}); } } else if (!v.paused) { v.dataset.auto = 1; v.pause(); } }); }, { threshold: .4 });
    $$("video").forEach(function (v) {
      v.addEventListener("pause", function () { if (v.dataset.auto) delete v.dataset.auto; else v.dataset.stopped = 1; });
      v.addEventListener("play", function () { delete v.dataset.stopped; }); vo.observe(v);
    });
  }

  if (!$(".case")) return;

  /* Reading progress */
  var bar = document.createElement("div"), root = document.documentElement, tick = false;
  bar.className = "progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);
  var draw = function () { var m = root.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (m > 0 ? Math.min(1, scrollY / m) : 0) + ")"; tick = false; };
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(draw); } }, { passive: true }); addEventListener("resize", draw); draw();

  /* Image viewer */
  var all = $$("a[data-zoom]"), links = all, dlg = document.createElement("dialog"), at = 0;
  if (!links.length || !dlg.showModal) return;
  dlg.className = "lightbox"; dlg.setAttribute("aria-label", "Image viewer");
  dlg.innerHTML = '<img alt=""><button type="button" class="lb-close" aria-label="Close">✕</button><button type="button" class="lb-prev" aria-label="Previous image">←</button><button type="button" class="lb-next" aria-label="Next image">→</button><p class="lb-count" aria-live="polite"></p>';
  document.body.appendChild(dlg);
  var show = function (i) { at = (i + links.length) % links.length; var im = $("img", links[at]), b = $("img", dlg); b.src = links[at].href; b.alt = im.alt; $(".lb-count", dlg).textContent = at + 1 + " of " + links.length + "  " + im.alt; };
  all.forEach(function (a) { a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); links = all.filter(function (x) { return x.getClientRects().length; }); show(links.indexOf(a)); dlg.showModal(); }); });
  $(".lb-prev", dlg).onclick = function () { show(at - 1); }; $(".lb-next", dlg).onclick = function () { show(at + 1); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.matches("img, .lb-close")) dlg.close(); });
  dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
})();
