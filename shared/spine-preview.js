/* ============================================================
   BURGER BRO! — SPINE preview (22 Nov 2026). SPINE, O2's back office for the shop, shows this page in a frame while
   its texts and photos are changed there (Website > Texts and Pictures). Only a page that is inside a frame AND has
   ?spine-preview in its address listens, and only to its own frame parent served from this computer or an O2 address.
   What it receives is shown in this one window: nothing is saved, sent or published, and a reload shows the website
   as it is. The text being changed gets an outline and is scrolled into view. Everything else on the page is left
   alone; a visitor's page never runs any of this.

   SPINE sends { type: "spine:preview", lang, content: { key: { en, th } }, pictures: { "pic.<name>": Blob }, focus }.
   Words come as SPINE shows them (a new line is <br>, *stars* are the italic accent) and are turned into the
   page's HTML here exactly as SPINE writes them into index.html when they are published.
   ============================================================ */
(function (w, d) {
  "use strict";
  if (!/[?&]spine-preview(=|&|$)/.test(location.search) || w.parent === w) return;
  var SPINE = /^(http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?|https:\/\/([a-z0-9-]+\.)*o2-designstudio\.com)$/;
  function tell(m) { try { w.parent.postMessage(m, "*"); } catch (e) { /* the parent went away */ } }
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  /* the same as SPINE's fromWords (server/modules/websiteGithub.ts) */
  function html(text) {
    return String(text).replace(/\r\n?/g, "\n").split("\n").map(function (line) {
      return esc(line.trim()).replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    }).join("<br>");
  }
  function all(sel) { return Array.prototype.slice.call(d.querySelectorAll(sel)); }
  function pageLang() { return d.body.getAttribute("data-lang") === "th" ? "th" : "en"; }

  var style = d.createElement("style");
  style.textContent = ".bb-spine-focus{outline:3px solid #ff5a1f !important;outline-offset:4px;border-radius:4px}";
  d.head.appendChild(style);

  /* texts: every element of a key changed here keeps its own words, to be put back when the change goes */
  var kept = new Map();          // element -> its innerHTML before SPINE touched it
  var keptTh = {};               // key -> the dictionary's Thai before SPINE touched it (undefined: none)
  var showing = {};
  function showTexts(content) {
    var keys = Object.keys(Object.assign({}, showing, content));
    keys.forEach(function (key) {
      if (!/^[A-Za-z0-9._-]{1,120}$/.test(key)) return;
      var c = content[key];
      var els = all('[data-i18n="' + CSS.escape(key) + '"]');
      if (!(key in keptTh)) keptTh[key] = w.BB_TH ? w.BB_TH[key] : undefined;
      if (c && typeof c.en === "string" && typeof c.th === "string") {
        if (w.BB_TH) { if (c.th.trim()) w.BB_TH[key] = html(c.th); else delete w.BB_TH[key]; }
        var v = pageLang() === "th" && c.th.trim() ? html(c.th) : html(c.en);
        els.forEach(function (el) { if (!kept.has(el)) kept.set(el, el.innerHTML); if (el.innerHTML !== v) el.innerHTML = v; });
        showing[key] = true;
      } else if (showing[key]) {
        if (w.BB_TH) { if (keptTh[key] === undefined) delete w.BB_TH[key]; else w.BB_TH[key] = keptTh[key]; }
        els.forEach(function (el) { if (kept.has(el)) { el.innerHTML = kept.get(el); kept.delete(el); } });
        delete showing[key];
      }
    });
  }

  /* photographs: a picture being made in SPINE takes the place of every size of its photograph, here only */
  var pics = new Map();          // key -> { blob, url, undo: [function] }
  function photoRe(name) { return new RegExp("(^|[\\s,(\"'/])((\\.\\./)?media/" + name + "(-640|-960)?\\.jpg)", "g"); }
  function swap(value, re, url) { return value.replace(re, function (m, pre) { return pre + url; }); }
  function showPictures(given) {
    var want = new Map();
    Object.keys(given || {}).forEach(function (k) { var b = given[k]; if (/^pic\.[a-z0-9-]{1,100}$/.test(k) && b instanceof Blob && /^image\/(jpeg|png|webp)$/.test(b.type) && b.size < 20e6) want.set(k, b); });
    pics.forEach(function (was, k) {
      if (want.get(k) === was.blob) return;
      was.undo.forEach(function (f) { f(); });
      URL.revokeObjectURL(was.url); pics.delete(k);
    });
    want.forEach(function (blob, k) {
      if (pics.has(k)) return;
      var url = URL.createObjectURL(blob), re = photoRe(k.slice(4)), undo = [];
      all("img, source, [data-img], [style]").forEach(function (el) {
        ["src", "srcset", "data-img", "style"].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v == null) return;
          re.lastIndex = 0;
          if (!re.test(v)) return;
          re.lastIndex = 0;
          // a photo in several sizes becomes the one picture (the browser picks no size from it)
          var nv = a === "srcset" ? url : swap(v, re, url);
          el.setAttribute(a, nv);
          undo.push(function () { if (el.getAttribute(a) === nv) el.setAttribute(a, v); });
        });
      });
      pics.set(k, { blob: blob, url: url, undo: undo });
    });
  }

  function owners(key) {
    if (/^pic\./.test(key)) {
      var re = photoRe(key.slice(4));
      return all("img, [data-img]").filter(function (el) { var s = (el.getAttribute("src") || "") + " " + (el.getAttribute("srcset") || "") + " " + (el.getAttribute("data-img") || ""); re.lastIndex = 0; return re.test(s) || (pics.has(key) && s.indexOf(pics.get(key).url) >= 0); });
    }
    return all('[data-i18n="' + CSS.escape(key) + '"]');
  }
  function focusOn(key) {
    all(".bb-spine-focus").forEach(function (el) { el.classList.remove("bb-spine-focus"); });
    if (!key) return;
    var els = owners(key), shown = els.filter(function (el) { return el.getClientRects().length; });
    var el = shown[0] || els[0];
    if (el) { el.classList.add("bb-spine-focus"); if (shown.length) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
    tell({ type: "spine:focus", key: key, found: !!el, shown: shown.length > 0 });
  }

  w.addEventListener("message", function (e) {
    if (e.source !== w.parent || !SPINE.test(e.origin)) return;
    var m = e.data;
    if (!m || typeof m !== "object" || m.type !== "spine:preview") return;
    try {
      if (m.content && typeof m.content === "object") showTexts(m.content);
      if (m.pictures && typeof m.pictures === "object") showPictures(m.pictures);
      if (typeof m.focus === "string" || m.focus === null) focusOn(m.focus);
    } catch (err) { tell({ type: "spine:error", message: String(err && err.message || err).slice(0, 200) }); }
  });
  function ready() { tell({ type: "spine:ready", lang: pageLang() }); }
  if (d.readyState === "complete") ready(); else w.addEventListener("load", ready);
})(window, document);
