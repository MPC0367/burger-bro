/* ============================================================
   BURGER BRO! — Google Analytics, only after a visitor says yes (22 Nov 2026, the owner: "add google analytics
   and cookie tracking for me"). Loaded by the homepage and the full menu, after shared/site.js.

   - Nothing from Google loads, and no cookie is written, until the visitor presses Accept.
   - The question appears once at the bottom of the page; the answer is kept for 180 days in this browser
     (localStorage "bb-cookies"), then asked again. "Cookie settings" in the footer asks again at any time.
   - Analytics only: Consent Mode v2 with every advertising signal denied, Google signals off, GA cookies
     that end after 180 days instead of Google's two years. A "No thanks" after a yes deletes the _ga cookies.
   - The tag runs only on the live address (HOSTS), so a preview on this Mac never sends test visits
     into the real reports. The question itself shows everywhere, so it can be seen and tested.
   - When the tag is running, the site's own events (bbTrack in shared/site.js: order-button hand-offs,
     branch choice, menu views and searches, arcade opens) are sent to it as GA events, with the same
     allow-list of properties (branch, provider, locale, device) and never anything a visitor typed.

   Property: "Burger Bro website" in O2's Google Analytics account (admin@o2-designstudio.com),
   web stream burgerbrobangkok.com, Measurement ID below.
   ============================================================ */
(function (w, d) {
  "use strict";
  // inside SPINE's preview frame (Website > Texts and Pictures): no question and no visits counted
  if (/[?&]spine-preview(=|&|$)/.test(location.search) && w.parent !== w) return;

  var ID = "G-DC61Q736FJ";
  var HOSTS = ["burgerbrobangkok.com", "www.burgerbrobangkok.com"];
  var KEY = "bb-cookies", VERSION = 1, DAYS = 180;
  var LAYER = "bbgtag"; // gtag.js keeps its queue under this name, apart from anything else on the page

  var TEXT = {
    en: {
      title: "Cookies?",
      body: "We'd like to use Google Analytics cookies to count visits and see which parts of the site people use. No ads, nothing sold. You can change your mind any time with Cookie settings at the bottom of the page.",
      yes: "Accept", no: "No thanks", settings: "Cookie settings", label: "Cookie choice", page: "Cookies", more: "Cookie details"
    },
    th: {
      title: "ขอใช้คุกกี้นะ?",
      body: "เราขอใช้คุกกี้ของ Google Analytics เพื่อนับจำนวนคนเข้าเว็บ และดูว่าส่วนไหนของเว็บมีคนใช้ ไม่มีโฆษณา ไม่ขายข้อมูล เปลี่ยนใจได้ทุกเมื่อที่ปุ่มตั้งค่าคุกกี้ท้ายหน้า",
      yes: "ยอมรับ", no: "ไม่ใช้", settings: "ตั้งค่าคุกกี้", label: "การใช้คุกกี้", page: "คุกกี้", more: "รายละเอียดคุกกี้"
    }
  };
  function lang() { return d.documentElement.lang === "th" ? "th" : "en"; }
  function t(k) { return TEXT[lang()][k]; }
  // the cookie page (26 Nov 2026), in the language on screen; the site is served from the root of its domain
  function pageHref() { return "/cookies/" + (lang() === "th" ? "?lang=th" : ""); }

  var onHost = HOSTS.indexOf(w.location.hostname) > -1;

  function read() {
    try {
      var v = JSON.parse(w.localStorage.getItem(KEY));
      if (v && v.v === VERSION && (v.c === "yes" || v.c === "no") && Date.now() - v.t < DAYS * 864e5) return v.c;
    } catch (e) {}
    return null;
  }
  function write(c) {
    try { w.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, c: c, t: Date.now() })); } catch (e) {}
  }

  /* ---- the Google tag, only after a yes ---- */
  var started = false;
  function gtag() { w[LAYER].push(arguments); }
  function start() {
    w["ga-disable-" + ID] = false;
    if (!onHost) return;
    if (started) { gtag("consent", "update", { analytics_storage: "granted" }); return; }
    started = true;
    w[LAYER] = w[LAYER] || [];
    gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      analytics_storage: "denied", functionality_storage: "denied", personalization_storage: "denied", security_storage: "denied"
    });
    gtag("consent", "update", { analytics_storage: "granted" });
    gtag("set", "ads_data_redaction", true);
    // the cookies' lifetime for the whole tag AND in the config, before gtag("js"): given anywhere else, the
    // real tag writes its 2-year default (400 days in browsers) — found live on O2's site and here, 22 Nov 2026
    var cookie = { cookie_expires: DAYS * 86400, cookie_flags: "SameSite=Lax;Secure", cookie_update: true };
    gtag("set", cookie);
    gtag("js", new Date());
    gtag("config", ID, { allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: cookie.cookie_expires, cookie_flags: cookie.cookie_flags, cookie_update: true });
    w.bbGtag = function (name, props) { gtag("event", name, props || {}); };
    var s = d.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID + "&l=" + LAYER;
    d.head.appendChild(s);
  }
  function stop() {
    w["ga-disable-" + ID] = true;
    w.bbGtag = null;
    if (started) gtag("consent", "update", { analytics_storage: "denied" });
    var host = w.location.hostname, doms = ["", host, "." + host.replace(/^www\./, "")];
    d.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (/^_ga/.test(n)) doms.forEach(function (dom) { d.cookie = n + "=; Max-Age=0; path=/" + (dom ? "; domain=" + dom : ""); });
    });
  }

  /* ---- the question ---- */
  var css =
    ".bbc{position:fixed;z-index:2147483000;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));" +
    "margin:0 auto;max-width:440px;padding:18px 18px 16px;background:var(--paper,#F5EEDF);color:var(--ink,#221511);border:2px solid var(--ink,#221511);" +
    "border-radius:14px;box-shadow:6px 6px 0 var(--ink,#221511);font:15px/1.45 var(--font-body,'Libre Franklin',sans-serif);" +
    "transform:translateY(calc(100% + 40px));opacity:0;transition:transform .55s cubic-bezier(.16,1,.3,1),opacity .3s ease}" +
    ".bbc.is-in{transform:none;opacity:1}" +
    "html[lang=th] .bbc{font-family:var(--font-th,'Kanit',sans-serif)}" +
    ".bbc h2{margin:0 0 6px;font:400 26px/1 var(--font-display,'Anton',Impact,sans-serif);letter-spacing:.01em;text-transform:uppercase;color:var(--red,#C42B1C)}" +
    "html[lang=th] .bbc h2{font-family:var(--font-display-th,'Kanit',sans-serif);font-weight:700;font-size:22px;text-transform:none}" +
    ".bbc p{margin:0 0 14px}" +
    ".bbc-more{color:inherit;text-decoration:underline;text-underline-offset:3px}.bbc-more:hover{color:var(--red,#C42B1C)}" +
    ".bbc-more:focus-visible{outline:2px solid var(--mustard,#F1A62B);outline-offset:2px}" +
    ".bbc-foot a{color:inherit;text-decoration:underline;text-underline-offset:3px}.bbc-foot a:hover{color:var(--mustard,#F1A62B)}" +
    ".bbc-row{display:flex;gap:10px;flex-wrap:wrap}" +
    ".bbc button{flex:1 1 120px;min-height:44px;padding:10px 16px;border:2px solid var(--ink,#221511);border-radius:999px;cursor:pointer;" +
    "font:700 13px/1 var(--font-mono,'Space Mono',monospace);letter-spacing:.08em;text-transform:uppercase;transition:transform .16s cubic-bezier(.16,1,.3,1),box-shadow .16s}" +
    "html[lang=th] .bbc button{font-family:var(--font-th,'Kanit',sans-serif);font-size:15px;letter-spacing:0;text-transform:none}" +
    ".bbc-yes{background:var(--red,#C42B1C);color:var(--white,#FFF9EE);box-shadow:3px 3px 0 var(--ink,#221511)}" +
    ".bbc-no{background:transparent;color:var(--ink,#221511)}" +
    ".bbc button:hover{transform:translate(-1px,-1px)}.bbc-yes:hover{box-shadow:4px 4px 0 var(--ink,#221511)}" +
    ".bbc button:active{transform:translate(2px,2px);box-shadow:none;transition-duration:.09s}" +
    ".bbc button:focus-visible{outline:3px solid var(--mustard,#F1A62B);outline-offset:2px}" +
    "@media (min-width:900px){.bbc{left:auto;right:max(24px,env(safe-area-inset-right));bottom:24px;margin:0}}" +
    ".bbc-settings{display:inline;margin:0;padding:6px 0;border:0;background:none;color:inherit;cursor:pointer;" +
    "font:inherit;letter-spacing:inherit;text-transform:inherit;text-decoration:underline;text-underline-offset:3px}" +
    ".bbc-settings:hover{color:var(--mustard,#F1A62B)}" +
    ".bbc-settings:focus-visible{outline:2px solid var(--mustard,#F1A62B);outline-offset:2px}" +
    "@media (prefers-reduced-motion:reduce){.bbc{transition:opacity .2s}.bbc,.bbc.is-in{transform:none}}";

  var box = null;
  function paint() {
    if (!box) return;
    box.setAttribute("aria-label", t("label"));
    box.querySelector("h2").textContent = t("title");
    var p = box.querySelector("p");
    p.textContent = t("body") + " ";
    var more = d.createElement("a");
    more.className = "bbc-more"; more.href = pageHref(); more.textContent = t("more");
    p.appendChild(more);
    box.querySelector(".bbc-yes").textContent = t("yes");
    box.querySelector(".bbc-no").textContent = t("no");
  }
  function ask(focus) {
    if (!box) {
      box = d.createElement("section");
      box.className = "bbc";
      box.setAttribute("role", "region");
      box.innerHTML = '<h2></h2><p></p><div class="bbc-row"><button type="button" class="bbc-yes"></button><button type="button" class="bbc-no"></button></div>';
      box.querySelector(".bbc-yes").addEventListener("click", function () { answer("yes"); });
      box.querySelector(".bbc-no").addEventListener("click", function () { answer("no"); });
      // first in the page, so the O2 credit in the footer stays the last link (the box is fixed on screen anyway)
      d.body.insertBefore(box, d.body.firstChild);
    }
    paint();
    box.hidden = false;
    w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { box.classList.add("is-in"); }); });
    if (focus) box.querySelector(".bbc-yes").focus({ preventScroll: true });
  }
  function answer(c) {
    write(c);
    if (c === "yes") start(); else stop();
    if (box) {
      box.classList.remove("is-in");
      var b = box;
      w.setTimeout(function () { b.hidden = true; }, 560);
    }
  }

  function settingsButtons() {
    // at the end of the footer's small print, just before the O2 credit (which stays the last link on the page)
    d.querySelectorAll(".foot-credit").forEach(function (credit) {
      var p = credit.previousElementSibling;
      if (!p || p.querySelector(".bbc-settings")) return;
      var wrap = d.createElement("span");
      wrap.className = "bbc-foot";
      wrap.appendChild(d.createTextNode(" · "));
      var link = d.createElement("a");
      link.className = "bbc-page"; link.href = pageHref(); link.textContent = t("page");
      wrap.appendChild(link);
      wrap.appendChild(d.createTextNode(" · "));
      var btn = d.createElement("button");
      btn.type = "button";
      btn.className = "bbc-settings";
      btn.textContent = t("settings");
      btn.addEventListener("click", function () { ask(true); });
      wrap.appendChild(btn);
      p.appendChild(wrap);
    });
  }
  function relabel() {
    // the page rewrites the small print's words on a language switch, so put the button back if it went
    w.setTimeout(function () {
      settingsButtons();
      d.querySelectorAll(".bbc-settings").forEach(function (b) { b.textContent = t("settings"); });
      d.querySelectorAll(".bbc-page").forEach(function (a) { a.textContent = t("page"); a.href = pageHref(); });
      paint();
    }, 60);
  }

  function init() {
    var st = d.createElement("style");
    st.textContent = css;
    d.head.appendChild(st);
    settingsButtons();
    // the page switches language without reloading: keep the words in step
    new MutationObserver(relabel).observe(d.documentElement, { attributes: true, attributeFilter: ["lang"] });
    var c = read();
    if (c === "yes") start();
    else if (c === null) w.setTimeout(function () { ask(false); }, 3400); // after the loading screen has lifted
  }

  w.BBConsent = { ask: function () { ask(true); }, state: read, id: ID };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", init); else init();
})(window, document);
