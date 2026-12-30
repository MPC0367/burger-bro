/* ============================================================
   BURGER BRO! — the site builds itself as you scroll (1 Dec 2026, the owner: "everything on the site itself
   should slowly come into frame alongside having a form animation (as if the site is building as you keep
   scrolling)"). Loaded by the home page, the full menu and the cookies page, after shared/site.js.

   Four ways a piece arrives, each set on html.bb-build in index.html's styles (menu/home.css carries them):
     b-rise  blocks, cards, menu rows, receipt lines: rise from below, tipped, and settle with a small overshoot
     b-img   photographs and maps: drawn in top to bottom while they ease out of a slight zoom
     b-pop   buttons and chips: pop up from small with a squash
     b-draw  rules: drawn left to right
   Pieces that enter the window together arrive one after another (70 ms apart), so a screenful builds in
   order. Individual translate/rotate/scale properties are used, so a piece's own transform (a tilted photo,
   the receipt) is kept. Once a piece has arrived its classes are taken off, so hovers work as before.
   Nothing moves under reduced motion, in screenshot mode (?shot=), without IntersectionObserver, or inside
   SPINE's editing preview; the hero is the loader's, and the header, dialogs, the cookie question, the burger scene (it moves with the scroll already) and the sideways menu rail are left alone.
   ============================================================ */
(function (w, d) {
  "use strict";
  var root = d.documentElement;
  var still = false;
  try { still = w.matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]shot=/.test(w.location.search) || /[?&]spine-preview(=|&|$)/.test(w.location.search); } catch (e) {}
  if (still || !("IntersectionObserver" in w)) return;
  root.classList.add("bb-build");

  var KINDS = [
    ["b-img", ".story-fig-a, .story-fig-b, .story-fig-c, .story-fig-d, .story-fig-e, .bar .frame, .cinema-media, .gal-film, .find-map-embed, .mp-hero-img, main img.ck-img"],
    ["b-pop", ".btn, .soc-btn, .find-map-tab, .rev-btn, .mp-branch-b, .mp-chips button, .order-branch-btn, .tag"],
    ["b-draw", ".receipt-line"],
    ["b-rise", ".pick, .mrow, .set-stub, .menu-sets-t, .hours, .find-sub, .find-addr, .find-now, .amen > li, .receipt-row, .receipt-head, .receipt-foot, .rev-head, .rev-cards > *, .soc-txt, .order-social-label, .ck section > *, .mp-back, .mp-branch, .mp-tools, .mp-head > *"]
  ];
  var SKIP = ".hero, .bro-zone, .menu-rail, .nav, .loader, .sheet, .mob-act, dialog, .bbc, .bb-cookie, [data-no-build]";
  var START = Date.now();

  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < (w.innerHeight || d.documentElement.clientHeight);
  }
  function done(el) {
    el.classList.remove("b-rise", "b-img", "b-pop", "b-draw", "b-in");
    el.style.removeProperty("--bd");
  }
  var io = new IntersectionObserver(function (entries) {
    var shown = entries.filter(function (en) { return en.isIntersecting; })
      .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
    shown.forEach(function (en, i) {
      var el = en.target;
      io.unobserve(el);
      var delay = Math.min(i, 10) * 70;
      el.style.setProperty("--bd", delay + "ms");
      // photos are clipped only now: Chrome counts a fully clipped element as never on screen
      if (el.dataset.bbKind === "b-img") { el.classList.add("b-img"); el.getBoundingClientRect(); w.requestAnimationFrame(function () { el.classList.add("b-in"); }); }
      else el.classList.add("b-in");
      w.setTimeout(function () { done(el); }, delay + 1700);
    });
  }, { rootMargin: "0px", threshold: 0.01 });

  function take(scope, late) {
    KINDS.forEach(function (k) {
      var list = [];
      if (scope.matches && scope.matches(k[1])) list.push(scope);
      if (scope.querySelectorAll) list = list.concat([].slice.call(scope.querySelectorAll(k[1])));
      list.forEach(function (el) {
        if (el.dataset.bbBuilt || el.closest(SKIP)) return;
        el.dataset.bbBuilt = "1";
        // added later while it is already on screen (the menu re-drawn by a search or a filter): no wait
        if (late && inView(el)) return;
        el.dataset.bbKind = k[0];
        if (k[0] !== "b-img") el.classList.add(k[0]);
        io.observe(el);
      });
    });
  }

  function start() {
    take(d.body, false);
    // pieces drawn later by the pages' own scripts (menu rows, reviews, the second branch)
    new MutationObserver(function (muts) {
      var late = Date.now() - START > 1500;
      muts.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) take(n, late); });
      });
    }).observe(d.body, { childList: true, subtree: true });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
})(window, document);
