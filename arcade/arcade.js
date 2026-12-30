// Burger Bro Block Party — the arcade, loaded only when a visitor opens it.
// Entry: openArcade({ returnFocus }) from the site's [data-arcade-open] buttons.
import { api, available, opKey, ApiError, apiBase } from "./api.js";
import { t, lang, errText } from "./i18n.js";
import { Game, INPUT, setSparks } from "./game.js";
import { setTheme } from "./render.js";
import { currentTheme, greeting, spriteSvg, artOf } from "./themes.js";
import { unlockAudio, sleepAudio, sfx } from "./sound.js";

const CSS_ID = "bba-css";
let root = null; // the <dialog>
let state = { session: null, view: null, game: null, run: null, returnFocus: null, lastView: "lobby", lb: "week", celebrated: new Set() };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n) => Number(n || 0).toLocaleString(lang() === "th" ? "th-TH" : "en-US");
const track = (name, props = {}) => { try { window.bbTrack && window.bbTrack(name, { locale: lang(), ...props }); } catch {} };
const pick = (o, base) => (lang() === "th" ? o[base + "_th"] : o[base + "_en"]) || o[base + "_en"] || "";
const bkk = (iso, withTime = false) => new Date(iso).toLocaleString(lang() === "th" ? "th-TH" : "en-GB", {
  timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
});
// Score mode: the target and the coupon it wins.
const reward = () => (state.session && state.session.reward) || null;
const benefit = () => (reward() ? pick(reward(), "benefit") : "");
// The prize wheels' scores (w15, w30) and the words that name them.
const wheelList = () => (reward() && reward().wheels) || [];
const rv = () => { const w = wheelList(); return { benefit: benefit(), a: fmt(w[0] ? w[0].score : 0), b: fmt(w[1] ? w[1].score : 0) }; };
const isGuest = () => !!(state.session && state.session.me && state.session.me.guest);
const phoneOn = () => !!(state.session && state.session.sms && state.session.sms.enabled !== false);
const lineOn = () => !!(state.session && state.session.line && state.session.line.enabled);
// A note carried back from LINE (?line=…) on the play page.
function lineNote() {
  const q = new URLSearchParams(location.search);
  const v = q.get("line");
  if (!v) return null;
  q.delete("line");
  history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  return { cancelled: "lineCancelled", error: "lineError", linked: "lineLinked", in_use: "lineInUse" }[v] || null;
}
const BRANCH = { rama9: { en: "Rama 9", th: "พระราม 9" }, pattanakarn: { en: "Pattanakarn", th: "พัฒนาการ" } };
const branchName = (id) => (BRANCH[id] ? BRANCH[id][lang()] : id);

function loadCss() {
  if (document.getElementById(CSS_ID)) return Promise.resolve();
  return new Promise((resolve) => {
    const l = document.createElement("link");
    l.id = CSS_ID;
    l.rel = "stylesheet";
    l.href = new URL("./arcade.css", import.meta.url).href;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

// ---------- open / close ----------
export async function openArcade({ returnFocus = null } = {}) {
  await loadCss();
  state.returnFocus = returnFocus || document.activeElement;
  if (!root) build();
  applyFest();
  // Browser tests read the board through this; it is set only when a test asks for it.
  if (window.BB_ARCADE_TEST) window.__bba = state;
  if (!root.open) root.showModal();
  document.body.classList.add("bba-open");
  document.dispatchEvent(new CustomEvent("bb:arcade-open"));
  track("arcade_open");
  show("loading");
  if (!(await available())) return show("unavailable");
  try {
    state.session = await api("GET", "session");
  } catch { return show("unavailable"); }
  const note = lineNote();
  if (state.session.pendingUsername) return show("taken", { via: state.session.pendingVia });
  if (!state.session.me) return show(note ? "signup" : "start", { note });
  return show("lobby", { note });
}

async function closeArcade() {
  if (state.game) {
    state.game.setPaused(true);
    try { await Promise.race([state.game.flush(), new Promise((r) => setTimeout(r, 2500))]); } catch {}
    state.game.destroy();
    state.game = null;
  }
  detachKeys();
  sleepAudio();
  if (root && root.open) root.close();
  document.body.classList.remove("bba-open");
  document.dispatchEvent(new CustomEvent("bb:arcade-close"));
  const f = state.returnFocus;
  if (f && document.contains(f)) f.focus();
}

function build() {
  root = document.createElement("dialog");
  root.className = "bba";
  root.setAttribute("aria-labelledby", "bba-title");
  root.innerHTML = `
    <header class="bba-bar">
      <span class="bba-mark" aria-hidden="true">${emblem()}</span>
      <p class="bba-brand" id="bba-title"><span>BURGERBRO!</span> <b>${esc(t("title"))}</b></p>
      <div class="bba-bar-r">
        <button type="button" class="bba-chip" data-act="sound" aria-pressed="${Game.soundOn}"></button>
        <button type="button" class="bba-chip bba-x" data-act="close"><span aria-hidden="true">✕</span> <span class="bba-x-l"></span></button>
      </div>
    </header>
    <main class="bba-main" tabindex="-1"></main>
    <p class="bba-live" aria-live="polite"></p>`;
  document.body.appendChild(root);
  root.addEventListener("cancel", (e) => {
    // Escape pauses a game first; a second Escape (or the button) leaves.
    if (state.game && !state.game.paused) { e.preventDefault(); state.game.setPaused(true); }
    else { e.preventDefault(); closeArcade(); }
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    if (act === "close") closeArcade();
    else if (act === "sound") { Game.setSound(!Game.soundOn); paintBar(); }
    else if (actions[act]) actions[act](b);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && state.game) state.game.setPaused(true); });
  // Browsers allow sound only after a press: wake the audio on the first one.
  // touchend and click are what iOS Safari accepts as the gesture that may start audio.
  for (const ev of ["pointerdown", "touchend", "click", "keydown"]) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  paintBar();
}

function paintBar() {
  const s = root.querySelector('[data-act="sound"]');
  s.setAttribute("aria-pressed", String(Game.soundOn));
  s.innerHTML = `<span aria-hidden="true">♪</span> <span class="bba-sl">${esc(t("sound"))}: </span>${esc(Game.soundOn ? t("on") : t("off"))}`;
  s.setAttribute("aria-label", `${t("sound")}: ${Game.soundOn ? t("on") : t("off")}`);
  root.querySelector(".bba-x-l").textContent = t("exit");
  root.querySelector(".bba-x").setAttribute("aria-label", t("close"));
  root.querySelector(".bba-brand b").textContent = t("title");
  root.setAttribute("lang", lang());
}

function main() { return root.querySelector(".bba-main"); }
function say(text) { const l = root.querySelector(".bba-live"); l.textContent = ""; setTimeout(() => { l.textContent = text; }, 30); }

function emblem() {
  // Original pixel arcade cabinet (the same idea as the site's entry emblem).
  return `<svg viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges" focusable="false">
    <rect x="3" y="1" width="10" height="14" fill="#C42B1C"/><rect x="3" y="1" width="10" height="1" fill="#221511"/>
    <rect x="4" y="3" width="8" height="6" fill="#221511"/><rect x="5" y="4" width="2" height="1" fill="#F1A62B"/><rect x="7" y="5" width="2" height="1" fill="#6A3A22"/>
    <rect x="5" y="6" width="3" height="1" fill="#58A33A"/><rect x="5" y="7" width="6" height="1" fill="#D8A35A"/>
    <rect x="5" y="10" width="2" height="2" fill="#F1A62B"/><rect x="9" y="10" width="1" height="1" fill="#F5EEDF"/><rect x="11" y="10" width="1" height="1" fill="#F5EEDF"/>
    <rect x="4" y="13" width="8" height="1" fill="#6E150D"/></svg>`;
}

// ---------- festive themes (themes.js): the day's look, put on or taken off ----------
let fest = null, festKey = "";
function applyFest() {
  const th = currentTheme(), key = th ? th.id : "";
  if (key === festKey) return;
  festKey = key; fest = th;
  setTheme(th); setSparks(th && th.spark);
  root.querySelector(".bba-fest")?.remove();
  for (const v of ["paper", "deep", "white", "red", "mustard", "ox"]) { if (th) root.style.setProperty("--b-" + v, th.vars[v]); else root.style.removeProperty("--b-" + v); }
  root.classList.toggle("is-fest", !!th);
  root.classList.toggle("is-night", !!(th && th.night));
  if (th) root.dataset.fest = th.id; else delete root.dataset.fest;
  root.querySelector(".bba-mark").innerHTML = th ? spriteSvg(th.mascot) : emblem();
  if (!th) return;
  const hard = (cols, n) => cols.map((c, i) => `${c} ${i * n}px ${(i + 1) * n}px`).join(", ");
  root.style.setProperty("--f-stripe", `repeating-linear-gradient(90deg, ${hard(th.stripe, 16)})`);
  root.style.setProperty("--f-sky", `linear-gradient(${th.sky[0]}, ${th.sky[1]})`);
  root.style.setProperty("--f-floor", th.floor === "rainbow" ? `linear-gradient(${hard(th.stripe, 5)})` : th.floor === "water" ? "linear-gradient(#2F62A8 0 4px, #17386F 4px)" : th.floor);
  root.style.setProperty("--f-title", th.title || "var(--b-ink)");
  const layer = document.createElement("div");
  layer.className = "bba-fest" + (th.rise ? " is-rise" : "") + (th.slow ? " is-slow" : "");
  layer.setAttribute("aria-hidden", "true");
  // 18 small pieces, spread evenly with a little disorder; each keeps its own place, pace and start.
  layer.innerHTML = `<div class="bba-fest-fall">${Array.from({ length: 18 }, (_, i) => {
    const r = (n) => ((i * 7919 + n * 104729) % 97) / 97;
    return `<i class="f-${th.shape}" style="left:${((i + r(1) * 0.8) / 18 * 100).toFixed(1)}%;--c:${th.fall[i % th.fall.length]};--z:${(0.7 + r(2) * 0.8).toFixed(2)};--sway:${Math.round(r(3) * 60 - 30)}px;--at:${Math.round(8 + r(4) * 80)}%;animation-duration:${((th.slow ? 16 : 9) + r(5) * 8).toFixed(1)}s;animation-delay:-${(r(6) * 24).toFixed(1)}s"></i>`;
  }).join("")}</div><div class="bba-fest-floor"></div>`;
  root.prepend(layer);
}
const festTag = () => (fest ? `<p class="bba-fest-tag">${esc(greeting(fest, lang()))}</p>` : "");
// the burger in the day's costume, with the day's things beside it
const festStage = () => (fest ? `<div class="bba-mascot" aria-hidden="true">${spriteSvg(artOf(fest.props[0]), "bba-prop")}${spriteSvg(fest.mascot, "bba-hero-b")}${spriteSvg(artOf(fest.props[1]), "bba-prop")}</div>` : "");
// beside the board
const festSides = () => (fest ? `<div class="bba-sides" aria-hidden="true"><span>${spriteSvg(artOf(fest.props[0]))}${spriteSvg(artOf(fest.props[1]))}</span><span>${spriteSvg(artOf(fest.props[2]))}${spriteSvg(fest.mascot)}</span></div>` : "");

// ---------- views ----------
function show(view, data) {
  if (state.game && view !== "game") { state.game.setPaused(true); }
  if (view !== "game") detachKeys();
  state.view = view;
  if (!state.game) applyFest(); // a day that has changed takes effect between games, never during one
  paintBar();
  const m = main();
  m.className = "bba-main bba-v-" + view;
  m.innerHTML = VIEWS[view](data) || "";
  if (WIRE[view]) WIRE[view](data);
  const focus = m.querySelector("[data-autofocus]") || m.querySelector("h1, h2");
  if (focus) { if (!focus.hasAttribute("tabindex") && /^H\d$/.test(focus.tagName)) focus.setAttribute("tabindex", "-1"); focus.focus({ preventScroll: true }); }
  m.scrollTop = 0;
}

function errorBox(code) { return `<p class="bba-err" role="alert">${esc(errText(code))}</p>`; }
function noteBox(key) { return key ? `<p class="bba-note" role="status">${esc(t(key))}</p>` : ""; }
function lineButton() {
  if (!lineOn()) return "";
  return `<a class="bba-btn bba-line bba-wide" href="${esc(apiBase() + "auth/line/start")}"><span class="bba-line-mark" aria-hidden="true">LINE</span> ${esc(t("lineBtn"))}</a>
    <p class="bba-fine">${esc(t("linePrivacy"))}</p>${phoneOn() ? `<p class="bba-or bba-mono">${esc(t("orPhone"))}</p>` : ""}`;
}

const COUNTRIES = [["TH", "+66"], ["LA", "+856"], ["KH", "+855"], ["MM", "+95"], ["MY", "+60"], ["SG", "+65"], ["VN", "+84"], ["CN", "+86"], ["HK", "+852"], ["JP", "+81"], ["KR", "+82"], ["IN", "+91"], ["GB", "+44"], ["US", "+1"], ["AU", "+61"]];
function countrySelect(id) {
  const allowed = (state.session && state.session.sms && state.session.sms.countries) || ["TH"];
  return `<select id="${id}" name="country" autocomplete="tel-country-code">${COUNTRIES.filter(([c]) => allowed.includes(c)).map(([c, d]) => `<option value="${c}" ${c === "TH" ? "selected" : ""}>${c} ${d}</option>`).join("")}</select>`;
}

const VIEWS = {
  loading: () => `<div class="bba-center"><p class="bba-mono">${esc(t("loading"))}</p></div>`,
  unavailable: () => `<section class="bba-panel bba-narrow"><p class="bba-kick">${esc(t("kicker"))}</p><h1 class="bba-h">${esc(t("unavailable"))}</h1><p>${esc(t("unavailableBody"))}</p>
    <p><button type="button" class="bba-btn bba-red" data-act="close">${esc(t("close"))}</button></p></section>`,

  start: (d = {}) => `<section class="bba-lobby">
      <div class="bba-lobby-l">
        <p class="bba-kick">${esc(t("kicker"))}</p>
        <h1 class="bba-hero">${esc(t("title"))}</h1>
        ${festTag()}<p class="bba-tag-l">${esc(t("startTitle"))}</p>
        ${tiers()}
        <div class="bba-actions">
          <button type="button" class="bba-btn bba-red bba-big" data-act="playGuest" data-autofocus>${esc(t("playNow"))}</button>
          ${lineOn() || phoneOn() ? `<button type="button" class="bba-btn" data-act="toSignin">${esc(t("signInSave"))}</button>` : ""}
        </div>
        ${noteBox(d.note)}${d.error ? errorBox(d.error) : ""}
      </div>
      <div class="bba-lobby-r">${howBox()}${festStage()}</div>
    </section>`,

  signup: (d = {}) => `<section class="bba-onb">
    <p class="bba-kick">${esc(t("kicker"))}</p>
    <h1 class="bba-h">${esc(isGuest() ? t("saveTitle") : t("signupTitle"))}</h1>
    <p class="bba-sub bba-mono">${esc(isGuest() ? t("saveLead") : phoneOn() ? t("signupSub") : t("lineSub"))}</p>
    ${noteBox(d.note)}
    ${isGuest() || d.signin ? "" : `<p><button type="button" class="bba-link" data-act="${state.session && state.session.me ? "toLobby" : "toStart"}">← ${esc(t("back"))}</button></p>`}
    <div class="bba-card bba-step">${lineButton()}${lineOn() || phoneOn() ? "" : `<p>${esc(t("err_phone_disabled"))}</p>`}
      <div ${phoneOn() ? "" : "hidden"}>
      <span class="bba-tag">${esc(t("step1"))}</span>
      <h2 class="bba-h2">${d.signin ? esc(t("signInTitle")) : esc(t("pickName"))}</h2>
      <p>${d.signin ? esc(t("signInLead")) : esc(t("pickNameLead"))}</p>
      <form class="bba-form" data-form="send" novalidate>
        ${d.signin ? "" : `<label class="bba-lab" for="bba-user">${esc(t("username"))}</label>
        <input id="bba-user" name="username" autocomplete="nickname" autocapitalize="off" spellcheck="false" maxlength="16" pattern="[A-Za-z0-9_]{3,16}" required data-autofocus aria-describedby="bba-user-h" value="${esc(d.username || "")}">
        <p class="bba-hint" id="bba-user-h">${esc(t("usernameHint"))}</p>`}
        <label class="bba-lab" for="bba-phone">${esc(t("phone"))}</label>
        <div class="bba-phone">${countrySelect("bba-cc")}<input id="bba-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" required ${d.signin ? "data-autofocus" : ""} value="${esc(d.phone || "")}" placeholder="08X XXX XXXX"></div>
        <div class="bba-msg">${d.error ? errorBox(d.error) : ""}</div>
        <button class="bba-btn bba-red bba-wide" type="submit">${esc(t("sendCode"))}</button>
      </form>
      <button type="button" class="bba-link" data-act="${d.signin ? "toSignup" : "toSignin"}">${esc(d.signin ? t("newPlayer") : t("already"))}</button>
      <p class="bba-fine">${esc(t("privacy"))}</p>
      </div>
    </div></section>`,

  code: (d) => `<section class="bba-onb">
    <p class="bba-kick">${esc(t("kicker"))}</p>
    <div class="bba-card bba-step">
      <span class="bba-tag">${esc(t("step2"))}</span>
      <h1 class="bba-h2">${esc(t("checkTitle"))}</h1>
      <p>${esc(t("checkLead", { to: d.sentTo }))}</p>
      <form class="bba-form" data-form="verify" novalidate>
        <label class="bba-lab" for="bba-code">${esc(t("code"))}</label>
        <input id="bba-code" class="bba-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required data-autofocus>
        <div class="bba-msg">${d.error ? errorBox(d.error) : ""}</div>
        <button class="bba-btn bba-red bba-wide" type="submit">${esc(t("verify"))}</button>
      </form>
      <p class="bba-mono bba-resend" aria-live="polite"></p>
      <button type="button" class="bba-link" data-act="changeNumber">${esc(t("changeNumber"))}</button>
      ${state.session && state.session.sms.demo ? `<p class="bba-demo">${esc(t("demoNote"))} <a href="${esc(new URL("/dev/sms", location.href).href)}" target="_blank" rel="noopener">${esc(t("demoInbox"))}</a></p>` : ""}
      <p class="bba-fine">${esc(t("afterVerify"))}</p>
    </div></section>`,

  taken: (d = {}) => `<section class="bba-onb"><div class="bba-card bba-step">
      <h1 class="bba-h2">${esc(d.via === "line" ? t("pickName") : t("takenTitle"))}</h1><p>${esc(d.via === "line" ? t("pickNameLine") : t("takenLead"))}</p>
      <form class="bba-form" data-form="username" novalidate>
        <label class="bba-lab" for="bba-user2">${esc(t("username"))}</label>
        <input id="bba-user2" name="username" autocapitalize="off" spellcheck="false" maxlength="16" required data-autofocus>
        <p class="bba-hint">${esc(t("usernameHint"))}</p>
        <div class="bba-msg">${d.error ? errorBox(d.error) : ""}</div>
        <button class="bba-btn bba-red bba-wide" type="submit">${esc(t("finish"))}</button>
      </form></div></section>`,

  lobby: (d = {}) => {
    const me = state.session.me;
    return `<section class="bba-lobby">
      <div class="bba-lobby-l">
        <p class="bba-kick">${esc(t("kicker"))}</p>
        <h1 class="bba-hero">${esc(t("title"))}</h1>
        ${festTag()}<p class="bba-tag-l">${esc(t("tagline"))}</p>
        <p class="bba-welcome">${esc(me.guest ? t("welcomeGuest") : t("welcome", { name: me.username }))}</p>
        ${me.guest ? `<p class="bba-fine">${esc(t("guestNote"))}</p>` : ""}
        <div class="bba-actions">
          ${d.active ? `<button type="button" class="bba-btn bba-red bba-big" data-act="resume" data-autofocus>${esc(t("resume"))}</button>` : `<button type="button" class="bba-btn bba-red bba-big" data-act="play" data-autofocus>${esc(t("play"))}</button>`}
          ${me.guest ? `<button type="button" class="bba-btn bba-mustard" data-act="toSave">${esc(t("saveBtn"))}</button>` : ""}
          <button type="button" class="bba-btn" data-act="toBoard">${esc(t("board"))}</button>
          <button type="button" class="bba-btn" data-act="toWallet">${esc(t("rewards"))}</button>
          ${me.guest ? "" : `<button type="button" class="bba-btn" data-act="toAccount">${esc(t("account"))}</button>`}
        </div>
        ${noteBox(d.note)}${d.error ? errorBox(d.error) : ""}
        <dl class="bba-stats"><div><dt>${esc(t("personalBest"))}</dt><dd>${fmt(me.personalBest)}</dd></div><div><dt>${esc(t("points"))}</dt><dd>${fmt(me.points)}</dd></div></dl>
      </div>
      <div class="bba-lobby-r">${howBox()}${festStage()}</div>
    </section>`;
  },

  game: () => `<section class="bba-game">
    <aside class="bba-side bba-card" aria-label="${esc(t("player"))}">
      <p class="bba-lab">${esc(t("player"))}</p><p class="bba-name">${esc(isGuest() ? t("guestName") : state.session.me.username)}</p>
      <p class="bba-lab">${esc(t("score"))}</p><p class="bba-score" data-hud="score">0</p>
      <p class="bba-lvl"><span class="bba-mono">${esc(t("level"))} <b data-hud="level">1</b></span> <span class="bba-mono" data-hud="lines"></span></p>
      <div class="bba-prog" aria-hidden="true"><i data-hud="prog"></i></div>
      <div class="bba-prev"><div><p class="bba-lab">${esc(t("next"))}</p><canvas class="bba-pv" data-next="0"></canvas><canvas class="bba-pv bba-pv-s" data-next="1"></canvas></div>
        <div><p class="bba-lab">${esc(t("hold"))}</p><canvas class="bba-pv" data-hold></canvas></div></div>
      <p class="bba-lab">${esc(t("personalBest"))}</p><p class="bba-mono">${fmt(state.session.me.personalBest)}</p>
      <p class="bba-runlab bba-mono" data-hud="runlab"></p>
      ${reward() ? `<p class="bba-goal" data-hud="goal"></p>` : ""}
    </aside>
    <div class="bba-cab">
      <p class="bba-cab-t bba-mono">${esc(t("tagline"))}</p>
      <div class="bba-wrap">${festSides()}<canvas class="bba-board" role="img" aria-label="${esc(t("title"))}"></canvas>
        <div class="bba-pausecard" hidden><p class="bba-h3">${esc(t("paused"))}</p><button type="button" class="bba-btn bba-red" data-act="resumeGame">${esc(t("resumeGame"))}</button>
          <button type="button" class="bba-btn" data-act="endRun">${esc(t("endRun"))}</button><p class="bba-fine bba-idle"></p></div>
        <div class="bba-gesture" hidden><p class="bba-h3">${esc(t("gestTitle"))}</p>
          <ul><li><b>${esc(t("gestTap"))}</b> ${esc(t("rotate"))}</li><li><b>${esc(t("gestDrag"))}</b> ${esc(t("gestMove"))}</li><li><b>${esc(t("gestDown"))}</b> ${esc(t("drop"))}</li><li><b>${esc(t("gestUp"))}</b> ${esc(t("hold"))}</li></ul>
          <button type="button" class="bba-btn bba-red" data-act="gestOk">${esc(t("gestOk"))}</button></div>
      </div>
      <p class="bba-cab-t bba-mono bba-status" aria-live="polite"></p>
    </div>
    <aside class="bba-side bba-right">
      <div class="bba-strip" aria-hidden="true"><span class="bba-mono">${esc(t("score"))}</span> <b data-hud="score2">0</b> <span class="bba-mono">${esc(t("level"))} <b data-hud="level2">1</b></span> <span class="bba-mono" data-hud="lines2"></span>${reward() ? ` <span class="bba-goal bba-mono" data-hud="goal2"></span>` : ""}</div>
      <div class="bba-card bba-week" data-week></div>
      <div class="bba-ctlrow"><button type="button" class="bba-btn" data-act="pauseGame">${esc(t("pause"))}</button></div>
    </aside>
    <div class="bba-pad" role="group" aria-label="${esc(t("controls"))}">
      <button type="button" class="bba-pb bba-pb-mv" data-in="${INPUT.LEFT}" aria-label="${esc(t("left"))}">${ICON.left}</button>
      <button type="button" class="bba-pb bba-pb-mv" data-in="${INPUT.SOFT_ON}" aria-label="${esc(t("soft"))}">${ICON.down}</button>
      <button type="button" class="bba-pb bba-pb-mv" data-in="${INPUT.RIGHT}" aria-label="${esc(t("right"))}">${ICON.right}</button>
      <button type="button" class="bba-pb bba-pb-rot" data-in="${INPUT.CW}" aria-label="${esc(t("rotate"))}">${ICON.rot}<span class="bba-pl">${esc(t("rotate"))}</span></button>
      <button type="button" class="bba-pb bba-pb-drop" data-in="${INPUT.HARD}" aria-label="${esc(t("drop"))}">${ICON.drop}<span class="bba-pl">${esc(t("drop"))}</span></button>
      <button type="button" class="bba-pb bba-pb-s bba-pb-hold" data-in="${INPUT.HOLD}">${ICON.hold}<span>${esc(t("hold"))}</span></button>
      <button type="button" class="bba-pb bba-pb-s bba-pb-ccw" data-in="${INPUT.CCW}" aria-label="${esc(t("rotateBack"))}">${ICON.rotb}</button>
      <button type="button" class="bba-pb bba-pb-s bba-pb-p" data-act="pauseGame">${ICON.pause}<span>${esc(t("pause"))}</span></button>
    </div>
  </section>`,

  choice: (run) => {
    const blocked = run.spinAvailable;
    const odds = run.wheel ? run.wheel.segments.map((s) => `<li><span>${esc(pick(s, "label"))}</span> <b>${(s.chance * 100).toFixed(s.chance < 0.1 ? 1 : 0)}%</b></li>`).join("") : "";
    return `<section class="bba-choice">
      <h1 class="bba-clear">${esc(t("clear"))}</h1>
      <p>${esc(t("clearSub"))}</p>
      <p class="bba-scorebar bba-mono">${esc(t("scoreLines", { score: fmt(run.milestone.score), lines: run.milestone.lines }))}</p>
      <div class="bba-choices">
        <div class="bba-card bba-opt">
          <p class="bba-kick">${esc(t("takePromo"))}</p><h2 class="bba-h2">${esc(t("spinTitle"))}</h2><p>${esc(t("spinBody"))}</p>
          ${blocked ? `<p class="bba-note" role="note">${esc(t("spinUnavailable_" + blocked))}</p>` : ""}
          <button type="button" class="bba-btn bba-mustard bba-wide" data-act="chooseSpin" ${blocked ? "disabled" : ""}>${esc(t("spinTitle"))}</button>
        </div>
        <div class="bba-card bba-opt">
          <p class="bba-kick">${esc(t("playTop3"))}</p><h2 class="bba-h2">${esc(t("keepTitle"))}</h2><p>${esc(t("keepBody"))}</p>
          <button type="button" class="bba-btn bba-red bba-wide" data-act="chooseKeep">${esc(t("keepTitle"))}</button>
        </div>
      </div>
      <p class="bba-forfeit">${esc(t("forfeit"))}</p>
      <p class="bba-fine">${esc(t("bothSave"))}</p>
      ${odds ? `<details class="bba-odds"><summary>${esc(t("odds"))}</summary><ul>${odds}</ul></details>` : ""}
      <div class="bba-msg"></div>
    </section>`;
  },

  wheel: (run) => `<section class="bba-wheelv bba-stage">${stageDecor()}
    ${stageHead("h1", run.wheelScore)}
    <div class="bba-stage-wheel">
      <div class="bba-wheel-box">${wheelFrame()}<div class="bba-wclip"><div class="bba-wspin">${wheelSvg(run)}</div></div><div class="bba-wgloss" aria-hidden="true"></div><div class="bba-whub" aria-hidden="true">${bbHub()}</div><div class="bba-flapper" aria-hidden="true"></div></div>
      <div class="bba-reveal" hidden aria-live="polite"></div>
    </div>
    <button type="button" class="bba-bigspin" disabled tabindex="-1" aria-hidden="true">${esc(stageText().spinning)}</button>
    <p class="bba-stage-note">${esc(t("wheelLead"))}</p></section>`,

  over: (run) => `<section class="bba-panel bba-narrow bba-overv">
    <p class="bba-kick">${esc(run && run.result && run.state !== "rejected" ? t("runSaved") : t("gameOver"))}</p>
    <h1 class="bba-h">${esc(t("gameOver"))}</h1>
    ${!run ? `<p>${esc(t("verifyingScore"))}</p>` : run.state === "rejected" ? `<p class="bba-err">${esc(t("rejected"))}</p>` : `
      <p class="bba-lab">${esc(t("finalScore"))}</p><p class="bba-score">${fmt(run.result.score)}</p>
      <p class="bba-mono">${esc(t("verified"))} · ${esc(t("level"))} ${run.result.level} · ${run.result.lines} ${esc(t("lines"))}</p>
      ${(run.wheels || []).length ? "" : run.reward && run.reward.coupon ? `<div class="bba-card bba-won"><p class="bba-h2">${esc(t("couponWon", { benefit: pick(run.reward.coupon, "benefit") }))}</p><p>${esc(t("couponWonLead"))}</p>
        ${isGuest() ? `<p class="bba-fine">${esc(t("couponWonGuest"))}</p>` : ""}<p><button type="button" class="bba-btn bba-mustard" data-act="toWallet">${esc(t("viewCoupon"))}</button></p></div>`
        : run.reward ? `<p class="bba-mono">${esc(t("goal", { benefit: pick(run.reward, "benefit") }))}</p>` : ""}
      ${wheelsBox(run)}
      <p>${esc(isGuest() ? t("notWeeklyGuest") : run.result.weekly ? t("weeklyEntry") : t("notWeekly"))}</p>${run.result.held ? `<p class="bba-note">${esc(t("heldReview"))}</p>` : ""}`}
    <div class="bba-actions">${run && isGuest() ? `<button type="button" class="bba-btn bba-mustard" data-act="toSave">${esc(t("saveBtn"))}</button>` : ""}<button type="button" class="bba-btn bba-red" data-act="play" data-autofocus${run ? "" : " disabled"}>${esc(t("playAgain"))}</button>
      <button type="button" class="bba-btn" data-act="toBoard">${esc(t("board"))}</button><button type="button" class="bba-btn" data-act="toLobby">${esc(t("back"))}</button></div></section>`,

  board: () => `<section class="bba-boardv">
    <div class="bba-head"><button type="button" class="bba-link" data-act="back">← ${esc(t("back"))}</button></div>
    <h1 class="bba-h">${esc(t("weeklyTitle"))}</h1><p>${esc(t("weeklyLead"))}</p>
    <div class="bba-tabs" role="group" aria-label="${esc(t("board"))}">
      <button type="button" class="bba-tab" data-act="lbWeek" aria-pressed="${state.lb === "week"}">${esc(t("thisWeek"))}</button>
      <button type="button" class="bba-tab" data-act="lbAll" aria-pressed="${state.lb === "alltime"}">${esc(t("allTime"))}</button>
      <button type="button" class="bba-tab" data-act="lbMine" aria-pressed="${state.lb === "mine"}">${esc(t("myScores"))}</button>
      <span class="bba-mono bba-tz">${esc(t("bangkokTime"))}</span>
    </div>
    <div class="bba-lb" data-lb><p class="bba-mono">${esc(t("loading"))}</p></div></section>`,

  wallet: () => `<section class="bba-walletv">
    <div class="bba-head"><button type="button" class="bba-link" data-act="back">← ${esc(t("back"))}</button></div>
    <h1 class="bba-h">${esc(t("walletTitle"))}</h1><p class="bba-mono">${esc(isGuest() ? t("savedToGuest") : t("savedTo", { name: state.session.me.username }))}</p>
    <div data-wallet><p class="bba-mono">${esc(t("loading"))}</p></div></section>`,

  account: (d = {}) => {
    const me = state.session.me;
    return `<section class="bba-panel bba-narrow">
      <div class="bba-head"><button type="button" class="bba-link" data-act="back">← ${esc(t("back"))}</button></div>
      <h1 class="bba-h">${esc(t("account"))}</h1>
      <dl class="bba-dl"><div><dt>${esc(t("username"))}</dt><dd>${esc(me.username)}</dd></div><div><dt>${esc(me.phone ? t("phoneOnFile") : t("signedInWith"))}</dt><dd class="bba-mono">${esc(me.phone || t("viaLine"))}${me.phone && me.line ? " · LINE" : ""}</dd></div>
        <div><dt>${esc(t("memberSince"))}</dt><dd>${esc(bkk(me.since))}</dd></div></dl>
      <form class="bba-form bba-card" data-form="rename" novalidate><h2 class="bba-h3">${esc(t("changeName"))}</h2><p class="bba-fine">${esc(t("changeNameNote"))}</p>
        <label class="bba-lab" for="bba-rn">${esc(t("username"))}</label><input id="bba-rn" name="username" maxlength="16" autocapitalize="off" spellcheck="false" required>
        <div class="bba-msg">${d.error ? errorBox(d.error) : ""}</div><button class="bba-btn" type="submit">${esc(t("save"))}</button></form>
      ${lineOn() && !me.line ? `<p><a class="bba-btn bba-line" href="${esc(apiBase() + "auth/line/start")}">${esc(t("linkLine"))}</a></p>` : ""}
      ${noteBox(d.note)}
      <p><button type="button" class="bba-btn" data-act="signOut">${esc(t("signOut"))}</button></p></section>`;
  },
};

// ---------- wiring ----------
let resendTimer = 0;
const WIRE = {
  signup(d = {}) {
    const f = main().querySelector('[data-form="send"]');
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = f.querySelector("button[type=submit]");
      const body = { phone: f.phone.value, country: f.country.value, username: f.username ? f.username.value.trim() : undefined };
      btn.disabled = true; btn.textContent = t("sending");
      try {
        const r = await api("POST", "auth/otp/send", body);
        show("code", { ...body, signin: d.signin, sentTo: r.sentTo, resendIn: r.resendIn });
      } catch (err) {
        show("signup", { ...d, ...body, error: err.code });
      }
    });
  },
  code(d) {
    const f = main().querySelector('[data-form="verify"]');
    const input = f.code;
    input.addEventListener("input", () => { input.value = input.value.replace(/\D/g, "").slice(0, 6); if (input.value.length === 6) f.requestSubmit(); });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (input.value.length !== 6) return;
      const btn = f.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = t("verifying");
      try {
        const r = await api("POST", "auth/otp/verify", { phone: d.phone, country: d.country, code: input.value, username: d.username });
        state.session = await api("GET", "session");
        if (r.status === "need_username") return show("taken");
        track("account_verified");
        show("lobby");
      } catch (err) {
        show("code", { ...d, error: err.code });
      }
    });
    const line = main().querySelector(".bba-resend");
    let left = d.resendIn || 45;
    clearInterval(resendTimer);
    const paint = () => {
      if (left > 0) { line.textContent = t("resendIn", { s: left }); }
      else { line.innerHTML = `<button type="button" class="bba-link" data-act="resend">${esc(t("resend"))}</button>`; clearInterval(resendTimer); }
    };
    paint();
    resendTimer = setInterval(() => { left--; paint(); }, 1000);
    actions.resend = async () => {
      try { const r = await api("POST", "auth/otp/send", { phone: d.phone, country: d.country, username: d.username }); show("code", { ...d, sentTo: r.sentTo, resendIn: r.resendIn, error: null }); }
      catch (err) { show("code", { ...d, error: err.code, resendIn: err.body && err.body.retryAfter }); }
    };
    actions.changeNumber = () => show("signup", { signin: d.signin, username: d.username });
  },
  taken() {
    const f = main().querySelector('[data-form="username"]');
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const r = await api("POST", "auth/username", { username: f.username.value.trim() });
        if (r.status === "need_username") return show("taken", { via: state.session.pendingVia, error: r.reason === "taken" ? "username_taken" : "username_format" });
        state.session = await api("GET", "session");
        track("account_verified");
        show("lobby");
      } catch (err) { show("taken", { via: state.session.pendingVia, error: err.code }); }
    });
  },
  async lobby(d = {}) {
    if (d.checked) return;
    try {
      const { run } = await api("GET", "runs/active");
      state.session = await api("GET", "session");
      if (state.view !== "lobby") return;
      if (run) { state.run = run; show("lobby", { active: true, checked: true }); }
      else if (state.session.me) show("lobby", { checked: true, error: d.error, note: d.note });
    } catch {}
  },
  game() { mountGame(); },
  choice(run) {
    const msg = main().querySelector(".bba-msg");
    const choose = async (choice, btn) => {
      main().querySelectorAll("[data-act^=choose]").forEach((b) => (b.disabled = true));
      try {
        const r = await api("POST", `runs/${run.id}/choice`, { choice });
        state.run = r.run;
        // The wheel is drawn with the segments the player was shown at the choice.
        if (r.committed === "spin") { track("reward_issued", { source: "spin" }); return show("wheel", { ...r.run, wheel: run.wheel }); }
        // Keep stacking: back to the same board.
        state.game.continueAfterChoice(r.run);
        show("game");
        setTimeout(() => state.game && state.game.start(), 250);
      } catch (err) {
        msg.innerHTML = errorBox(err.code);
        // Allowance or stock ran out between showing and choosing: Continue stays open.
        const fresh = await api("GET", `runs/${run.id}`).catch(() => null);
        if (fresh && fresh.run.state === "decision_ready") { state.run = fresh.run; show("choice", fresh.run); main().querySelector(".bba-msg").innerHTML = errorBox(err.code); }
      }
    };
    actions.chooseSpin = (b) => choose("spin", b);
    actions.chooseKeep = (b) => choose("continue", b);
  },
  wheel(run) { spinWheel(run); },
  board() { loadBoard(); },
  wallet() { loadWallet(); },
  account() {
    const f = main().querySelector('[data-form="rename"]');
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try { const r = await api("POST", "me/username", { username: f.username.value.trim() }); state.session.me = r.me; show("account"); }
      catch (err) { show("account", { error: err.code }); }
    });
  },
};

const actions = {
  toSignin: () => show("signup", { signin: true }),
  toStart: () => show("start"),
  toSave: () => { state.lastView = "lobby"; show("signup", {}); },
  async playGuest() {
    try {
      await api("POST", "auth/guest");
      state.session = await api("GET", "session");
      await actions.play();
    } catch (err) { show("start", { error: err.code }); }
  },
  toSignup: () => show("signup", {}),
  toBoard: () => { state.lastView = state.view === "game" ? "game" : "lobby"; show("board"); },
  toWallet: () => { state.lastView = state.view === "game" ? "game" : "lobby"; show("wallet"); },
  toAccount: () => { state.lastView = "lobby"; show("account"); },
  toLobby: () => show("lobby"),
  back: () => (state.lastView === "game" && state.game ? show("game") : show("lobby")),
  lbWeek: () => { state.lb = "week"; show("board"); },
  lbAll: () => { state.lb = "alltime"; show("board"); },
  lbMine: () => { state.lb = "mine"; show("board"); },
  signOut: async () => { try { await api("POST", "auth/signout"); } catch {} state.session = await api("GET", "session"); show("start"); },
  async play() {
    state.overRun = null;
    if (state.game) { state.game.destroy(); state.game = null; }
    try {
      const r = await api("POST", "runs", { key: opKey() });
      state.run = r.run;
      show("game");
    } catch (err) {
      if (err.code === "active_run") { state.run = err.body.run; return actions.resume(); }
      show("lobby", { error: err.code, checked: true });
    }
  },
  async resume() {
    const { run } = await api("GET", "runs/active");
    if (!run) return actions.play();
    state.run = run;
    if (state.game) { state.game.destroy(); state.game = null; }
    if (run.state === "decision_ready") { show("game"); return show("choice", run); }
    if (run.reward && run.reward.coupon) state.celebrated.add(run.id);
    show("game");
  },
  toResults: () => (state.overRun ? show("over", state.overRun) : show("lobby")),
  async spinTier(b) {
    const run = state.overRun;
    const tier = b && b.dataset.tier;
    if (!run || !tier || this.spinBusy) return; // the wheel and its button both spin: one press only
    this.spinBusy = true; setTimeout(() => (this.spinBusy = false), 4000);
    main().querySelectorAll("[data-act=spinTier]").forEach((x) => (x.disabled = true));
    try {
      const r = await api("POST", `runs/${run.id}/spin`, { tier });
      const w = (run.wheels || []).find((x) => x.tier === tier);
      state.overRun = r.run;
      track("reward_issued", { source: "wheel" });
      show("wheel", { ...r.run, wheel: w ? w.wheel : null, spin: r.spin, wheelScore: w ? w.score : null });
    } catch (err) {
      const fresh = await api("GET", `runs/${run.id}`).catch(() => null);
      if (fresh) state.overRun = fresh.run;
      show("over", state.overRun);
      const m = main().querySelector(".bba-wheels .bba-msg");
      if (m) m.innerHTML = errorBox(err.code);
    }
  },
  pauseGame: () => state.game && state.game.setPaused(true),
  resumeGame: () => state.game && state.game.start(),
  async endRun() {
    if (!state.game) return;
    if (!window.confirm(t("endRunQ"))) return;
    await finishRun("quit");
  },
};

// The prize wheel's stage (the owner, 14 Dec 2026: the wheel demo's background, "Spin to Win!" and spin button):
// grid paper with burger-coloured blocks around a big heading, the wheel's name, the wheel and a big spin button.
// Every wheel uses it: each prize wheel on the results screen and the wheel that spins.
const STAGE_TEXT = {
  en: { title: 'SPIN TO <span>WIN!</span>', spinning: "Spinning…", prize: "Your prize", testPrize: "Test prize" },
  th: { title: 'หมุนลุ้น<span>รางวัล!</span>', spinning: "กำลังหมุน…", prize: "รางวัลของคุณ", testPrize: "รางวัลทดสอบ" },
};
const stageText = () => STAGE_TEXT[lang()] || STAGE_TEXT.en;
function stageHead(tag, score) {
  return `<${tag} class="bba-stage-h">${stageText().title}</${tag}>${score ? `<p class="bba-tier">${esc(t("wheelName", { n: fmt(score) }))}</p>` : ""}`;
}
const BLOCK_COLORS = [["#d63822", "#91251b", "#ff9578"], ["#ffbd27", "#cb7917", "#ffe991"], ["#68aa34", "#357223", "#c0e680"], ["#d4934a", "#93552b", "#ffe7a6"]];
const BLOCK_MARKS = ["M6 12h5V8h8v4h5v5h-6v-4h-6v4H6Z", "M7 8h5v5H7ZM16 16h6v6h-6Z", "M6 10h5v5h6v-5h6v5h-5v5h-8v-5H6Z", "M6 7h5v4H6ZM15 15h6v4h-6Z"];
function stageBlock(rows, i, style) {
  const [c, d, l] = BLOCK_COLORS[i];
  let tiles = "";
  rows.forEach((r, y) => [...r].forEach((v, x) => {
    if (v === ".") return;
    tiles += `<g transform="translate(${x * 30} ${y * 30})"><path fill="#221511" d="M0 0H30V30H0Z"/><path fill="${c}" d="M2 2H28V28H2Z"/><path fill="${l}" d="M2 2H28V6H6V28H2Z"/><path fill="${d}" d="M28 28H2V24H24V6H28Z"/><path fill="${i === 1 ? d : l}" d="${BLOCK_MARKS[i]}"/></g>`;
  }));
  return `<svg style="${style}" viewBox="0 0 90 ${30 * rows.length}" focusable="false">${tiles}</svg>`;
}
function stageDecor() {
  return `<div class="bba-decor" aria-hidden="true">${[
    [["xx.", ".xx"], 0, "left:3%;top:4%;rotate:-12deg"], [["..x", "xxx"], 1, "right:4%;top:6%;rotate:13deg"],
    [[".xx", "xx."], 2, "left:7%;top:42%;rotate:12deg"], [[".xx", ".xx"], 3, "right:8%;top:46%;rotate:-10deg"],
    [["x..", "xxx"], 1, "left:2%;top:68%;rotate:-9deg"], [["xxx", ".x."], 0, "right:3%;top:71%;rotate:9deg"],
    [["x..", "xxx"], 3, "left:-1%;bottom:-2%"], [[".xx", "xx."], 2, "right:-1%;bottom:-1%"],
  ].map(([rows, i, style]) => stageBlock(rows, i, style)).join("")}</div>`;
}

// The wheels this finished run reached: the wheel itself, ready to spin (the owner, 5 Dec 2026: show the wheel
// right away, not only a button), or what it won, or why not. Spinning goes to the wheel view, which looks the same.
function wheelsBox(run) {
  // A lower wheel set aside for the bigger one says nothing: the player goes straight to the bigger wheel
  // (the owner, 24 Dec 2026: "get rid of the circled area and just automatically take the player to the higher prize wheel").
  const ws = ((run && run.wheels) || []).filter((w) => w.blocked !== "better_wheel");
  if (!ws.length) return "";
  const card = (w) => {
    const name = t("wheelName", { n: fmt(w.score) });
    const ready = !w.spin && !w.blocked && w.wheel && (w.wheel.segments || []).length;
    const body = w.spin ? `<p class="bba-prize">${esc(t("wheelWon", { benefit: pick(w.spin.coupon, "benefit") }))}</p>`
      : w.blocked ? `<p class="bba-note" role="note">${esc(t("wheelBlocked_" + w.blocked))}</p>`
      : ready ? `<div class="bba-stage">${stageDecor()}${stageHead("h2", w.score)}
        <div class="bba-stage-wheel"><div class="bba-wheel-box bba-wheel-ready" data-act="spinTier" data-tier="${esc(w.tier)}" aria-hidden="true">${wheelFrame()}<div class="bba-wclip"><div class="bba-wspin">${wheelSvg({ wheel: w.wheel })}</div></div><div class="bba-wgloss"></div><div class="bba-whub">${bbHub()}</div><div class="bba-flapper"></div></div></div>
        <button type="button" class="bba-bigspin bba-spin-go" data-act="spinTier" data-tier="${esc(w.tier)}" aria-label="${esc(t("spinNow", { n: fmt(w.score) }))}" data-autofocus>${esc(t("spinGo"))}</button>
        <p class="bba-stage-note">${esc(t("wheelOnce"))}</p></div>`
      : `<button type="button" class="bba-btn bba-mustard bba-wide" data-act="spinTier" data-tier="${esc(w.tier)}">${esc(t("spinNow", { n: fmt(w.score) }))}</button>`;
    // A wheel ready to spin is its own stage (its heading names the wheel); the others stay small cards.
    return ready ? `<div class="bba-wheelnow">${body}</div>` : `<div class="bba-card bba-opt"><p class="bba-kick">${esc(name)}</p>${body}</div>`;
  };
  return `<div class="bba-wheels"><h2 class="bba-h3">${esc(t("wheelsTitle"))}</h2><div class="bba-choices">${ws.map(card).join("")}</div>
    <p class="bba-fine">${esc(t("wheelOnce"))}</p><div class="bba-msg"></div></div>`;
}

// The first screen says only "Play now" and the rewards in three tiles; How to play folds away until it is opened
// (the owner, 14 Dec 2026: "short and snappy … we dont need to bombard our users with a word salad").
function tiers() {
  if (!reward()) return "";
  const w = wheelList(), r = rv();
  const rows = [[fmt(2000), benefit()]];
  if (w[0]) rows.push([r.a, t("tierWheel")]);
  if (w[1]) rows.push([r.b + "+", t("tierBig")]);
  return `<ul class="bba-tiers" aria-label="${esc(t("tiersLabel"))}">${rows.map(([p, what]) => `<li><b>${esc(p)} <small>${esc(t("pts"))}</small></b> <span>${esc(what)}</span></li>`).join("")}</ul>`;
}
const howBox = () => `<details class="bba-card bba-how"><summary><span class="bba-h3">${esc(t("howTo"))}</span></summary><div class="bba-how-body"><p>${esc(howToText())}</p><p class="bba-mono bba-keys">${esc(t("keys"))}</p></div></details>`;
function howToText() {
  return reward() ? t("howToBodyScore", rv()) : t("howToBody");
}

// Control-pad icons: drawn shapes, so every phone shows the same thing.
const svg = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="square" stroke-linejoin="miter">${d}</svg>`;
const ICON = {
  left: svg('<path d="M15 4l-8 8 8 8"/>'), right: svg('<path d="M9 4l8 8-8 8"/>'), down: svg('<path d="M4 9l8 8 8-8"/>'),
  drop: svg('<path d="M5 4l7 7 7-7M5 11l7 7 7-7M4 22h16"/>'), rot: svg('<path d="M19 12a7 7 0 1 1-2-5"/><path d="M19 3v5h-5"/>'), rotb: svg('<path d="M5 12a7 7 0 1 0 2-5"/><path d="M5 3v5h5"/>'),
  hold: svg('<rect x="4" y="6" width="16" height="12"/><path d="M9 12h6"/>'), pause: svg('<path d="M9 5v14M15 5v14"/>'),
};

// ---------- the game view ----------
function mountGame() {
  const m = main();
  const wrap = m.querySelector(".bba-wrap");
  if (state.game && state.game.run.id === state.run.id) {
    // Re-attach the existing game to the new elements.
    const g = state.game;
    g.els = gameEls(m);
    g.ro.disconnect(); g.ro = new ResizeObserver(g.layout); g.ro.observe(g.els.wrap);
    g.cell = 0; g.layout();
  } else {
    if (state.game) state.game.destroy();
    state.game = new Game({ run: state.run, els: gameEls(m), reduceMotion: reduceMotion(), hooks: gameHooks() });
  }
  attachKeys();
  wireTouch(m);
  wireGestures(m);
  wrap.setAttribute("tabindex", "-1");
  wrap.focus({ preventScroll: true });
  hud(state.game.hud());
  paintPause(state.game.paused);
  loadWeekMini();
  if (state.run.state === "decision_ready") return;
  // A run whose board had already topped out (its finish was interrupted): finish it now
  // instead of leaving a full board with nothing to press.
  if (state.game.st.phase === "over") { finishRun("over"); return; }
  // A first-time phone player reads the gesture card first; "Got it" starts the game.
  if (state.game.st.phase === "play" && !m.querySelector(".bba-gesture:not([hidden])")) setTimeout(() => state.game && state.view === "game" && state.game.start(), 300);
}

function gameEls(m) {
  return { board: m.querySelector(".bba-board"), wrap: m.querySelector(".bba-wrap"), next: [...m.querySelectorAll("[data-next]")], hold: m.querySelector("[data-hold]") };
}

let idleTimer = 0;
function gameHooks() {
  return {
    onHud: hud,
    onPauseChange: paintPause,
    onStatus(kind, code) {
      const s = main().querySelector(".bba-status");
      if (!s) return;
      if (kind === "offline") s.textContent = t("offline");
      else if (kind === "resynced") { s.textContent = t("resynced"); say(t("resynced")); }
      else if (kind === "ended") { s.textContent = errText(code); show("lobby", { error: code }); }
      else s.textContent = "";
    },
    onRun(run) {
      state.run = { ...state.run, ...run };
      const r = run.reward;
      if (!r) return;
      if (r.coupon && !state.celebrated.has(run.id)) {
        state.celebrated.add(run.id);
        track("reward_issued", { source: "score" });
        const b = pick(r.coupon, "benefit");
        state.game && state.game.callout(b.toUpperCase() + "!", t("popCoupon"), "big");
        sfx("clear", { n: 4, combo: 3 });
        say(t("couponWon", { benefit: b }));
      } else if (r.blocked && !state.celebrated.has("b:" + run.id)) {
        state.celebrated.add("b:" + run.id);
        const s = main().querySelector(".bba-status");
        if (s) s.textContent = t(({ network: "couponNetwork", month: "couponMonth", have: "couponHave", active: "couponActive", stock: "couponStock" })[r.blocked] || "couponDaily");
      }
      hud(state.game ? state.game.hud() : {});
    },
    onMilestone(run) {
      state.run = run;
      track("level_one_clear");
      say(t("clear"));
      show("choice", run);
    },
    async onOver() { await finishRun("over"); },
  };
}

async function finishRun(reason) {
  const g = state.game;
  show("over", null);
  try {
    const run = await g.finish(reason);
    state.game = null;
    g.destroy();
    state.session = await api("GET", "session");
    state.overRun = run;
    show("over", run);
  } catch (err) {
    show("lobby", { error: err.code });
  }
}

function hud(h) {
  const m = main();
  if (!m || state.view !== "game") return;
  const set = (k, v) => m.querySelectorAll(`[data-hud="${k}"]`).forEach((e) => (e.textContent = v));
  if (h.score > (hud.last || 0)) m.querySelectorAll(".bba-score").forEach((e) => { e.classList.remove("is-bump"); void e.offsetWidth; e.classList.add("is-bump"); });
  hud.last = h.score;
  set("score", fmt(h.score)); set("score2", fmt(h.score));
  set("level", h.level); set("level2", h.level);
  const linesTxt = h.nextAt ? t("nextAt", { m: fmt(h.nextAt) }) : t("linesOf", { n: h.lines, m: h.target });
  set("lines", linesTxt); set("lines2", linesTxt);
  const p = m.querySelector('[data-hud="prog"]'); if (p) p.style.transform = `scaleX(${h.progress.toFixed(3)})`;
  set("runlab", reward() ? "" : state.run && state.run.choice === "continue" ? t("runKeep") : t("runLevel1"));
  const rw = state.run && state.run.reward;
  if (rw) {
    const score = h.score || 0, ws = rw.wheels || [];
    const l1 = !!rw.coupon || !!h.l1; // Level 1 cleared, by lines or (bb-6) by points
    const next = ws.find((w) => score < w.score);
    let txt, done = false;
    if (!l1) txt = t("goal", { benefit: pick(rw, "benefit") });
    else if (next) txt = t(next === ws[0] ? "goalWheel" : "goalWheel2", { n: fmt(next.score) });
    else { txt = ws.length ? t("goalAll") : t("goalDone", { benefit: pick(rw.coupon || rw, "benefit") }); done = true; }
    set("goal", txt); set("goal2", txt);
    m.querySelectorAll(".bba-goal").forEach((e) => e.classList.toggle("is-done", done));
    // a wheel just came within reach: say so once (the server decides at the end of the run)
    ws.forEach((w, i) => {
      const k = "w:" + state.run.id + ":" + w.id;
      if (score >= w.score && !state.celebrated.has(k)) {
        state.celebrated.add(k);
        if (state.game) state.game.callout(t(i ? "popWheel2" : "popWheel"), t("popWheelSub"), "big");
        sfx("clear", { n: 4, combo: 3 });
        say(t(i ? "popWheel2" : "popWheel"));
      }
    });
  }
}

function paintPause(paused) {
  const card = main().querySelector(".bba-pausecard");
  if (!card || state.view !== "game") return;
  const hint = main().querySelector(".bba-gesture:not([hidden])");
  const show_ = paused && state.game && state.game.st.phase === "play" && !hint;
  card.hidden = !show_;
  clearTimeout(idleTimer);
  if (show_) {
    const mins = (state.run && state.run.idleLimitMinutes) || 10;
    idleTimer = setTimeout(() => { const i = card.querySelector(".bba-idle"); if (i) i.textContent = t("idleWarn", { m: mins }); }, Math.max(0, (mins - 2) * 60000));
    const b = card.querySelector('[data-act="resumeGame"]');
    if (b && root.contains(document.activeElement) === false) b.focus();
  }
}

// Keyboard: only while the game view is showing.
const KEYMAP = { ArrowLeft: INPUT.LEFT, ArrowRight: INPUT.RIGHT, ArrowDown: INPUT.SOFT_ON, ArrowUp: INPUT.CW, x: INPUT.CW, X: INPUT.CW, z: INPUT.CCW, Z: INPUT.CCW, " ": INPUT.HARD, c: INPUT.HOLD, C: INPUT.HOLD };
function onKeyDown(e) {
  if (state.view !== "game" || !state.game || !root || !root.open) return;
  if (e.target.closest && e.target.closest("input, select, textarea")) return;
  if (e.key === "p" || e.key === "P") { e.preventDefault(); state.game.paused ? state.game.start() : state.game.setPaused(true); return; }
  const code = KEYMAP[e.key];
  if (code == null) return;
  // Buttons keep Space/Enter for themselves when paused.
  if (state.game.paused) return;
  e.preventDefault();
  if (e.repeat) return;
  state.game.press(code);
}
function onKeyUp(e) {
  if (!state.game) return;
  const code = KEYMAP[e.key];
  if (code === INPUT.LEFT || code === INPUT.RIGHT || code === INPUT.SOFT_ON) state.game.release(code);
}
let keysOn = false;
// On the document, not the dialog: a view change can leave focus on <body>.
function attachKeys() { if (keysOn) return; keysOn = true; document.addEventListener("keydown", onKeyDown, true); document.addEventListener("keyup", onKeyUp, true); }
function detachKeys() { if (!keysOn) return; keysOn = false; document.removeEventListener("keydown", onKeyDown, true); document.removeEventListener("keyup", onKeyUp, true); }

// Touch: pointer events on the control pad only (the rest of the page scrolls normally).
function wireTouch(m) {
  m.querySelectorAll(".bba-pb[data-in]").forEach((b) => {
    const code = Number(b.dataset.in);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.setPointerCapture && b.setPointerCapture(e.pointerId);
      b.classList.add("is-down");
      if (state.game && state.game.paused && state.game.st.phase === "play") state.game.start();
      state.game && state.game.press(code);
    });
    const up = () => { b.classList.remove("is-down"); state.game && state.game.release(code); };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    b.addEventListener("click", (e) => { if (e.detail === 0 && state.game) { state.game.press(code); state.game.release(code); } }); // keyboard on the pad
  });
}

// Touch on the board: tap rotates, drag left/right moves a column per cell of finger
// travel, drag down soft-drops, a quick flick down drops, a flick up holds. Every gesture
// becomes the same inputs as the keys, so the server checks it the same way.
const seenHint = () => { try { return localStorage.getItem("bba-gest") === "1"; } catch { return false; } };
function hideHint(m) {
  const h = m.querySelector(".bba-gesture");
  if (h && !h.hidden) { h.hidden = true; try { localStorage.setItem("bba-gest", "1"); } catch {} }
}
function wireGestures(m) {
  const wrap = m.querySelector(".bba-wrap");
  if (!wrap || wrap.dataset.gest) return;
  wrap.dataset.gest = "1";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (coarse && !seenHint()) { const h = m.querySelector(".bba-gesture"); if (h) h.hidden = false; }
  actions.gestOk = () => { hideHint(m); state.game && state.game.st.phase === "play" && state.game.start(); };
  let g = null;
  const tap = (code) => { const gm = state.game; if (!gm) return; gm.press(code); gm.release(code); };
  wrap.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || e.target.closest("button, .bba-gesture, .bba-pausecard")) return;
    const gm = state.game;
    if (!gm || gm.st.phase !== "play") return;
    e.preventDefault();
    if (gm.paused) { gm.start(); return; }
    hideHint(m);
    try { wrap.setPointerCapture(e.pointerId); } catch {}
    g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t0: performance.now(), moved: false, soft: false, last: [e.clientY, performance.now()] };
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id || !state.game) return;
    const cell = Math.max(14, (state.game.cell || 24) * 0.85);
    while (e.clientX - g.x >= cell) { tap(INPUT.RIGHT); g.x += cell; g.moved = true; }
    while (g.x - e.clientX >= cell) { tap(INPUT.LEFT); g.x -= cell; g.moved = true; }
    const dy = e.clientY - g.y0, dx = Math.abs(e.clientX - g.x0);
    if (!g.soft && dy > cell * 1.5 && dy > dx * 1.5) { g.soft = true; state.game.press(INPUT.SOFT_ON); }
    g.last = [e.clientY, performance.now(), g.last[0], g.last[1]];
  });
  const end = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const gm = state.game, done = g; g = null;
    if (!gm) return;
    const dt = performance.now() - done.t0, dx = e.clientX - done.x0, dy = e.clientY - done.y0;
    const cell = Math.max(14, (gm.cell || 24) * 0.85);
    // Speed over the last few moves, in px per ms: a flick, not a slow drag.
    const [y1, t1, y0, t0] = done.last, v = t0 ? (y1 - y0) / Math.max(1, t1 - t0) : dy / Math.max(1, dt);
    if (done.soft) gm.release(INPUT.SOFT_ON);
    if (e.type === "pointercancel") return;
    if (dy > cell * 2 && v > 0.9 && Math.abs(dx) < dy) tap(INPUT.HARD);
    else if (-dy > cell * 2 && Math.abs(dx) < -dy) tap(INPUT.HOLD);
    else if (!done.moved && !done.soft && Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 350) tap(INPUT.CW);
  };
  wrap.addEventListener("pointerup", end);
  wrap.addEventListener("pointercancel", end);
}

async function loadWeekMini() {
  const box = main().querySelector("[data-week]");
  if (!box) return;
  try {
    const lb = await api("GET", "leaderboard");
    if (state.view !== "game") return;
    const rows = lb.top.slice(0, 4).map((r) => `<li class="${lb.me && lb.me.rank === r.rank ? "is-me" : ""}"><span>${String(r.rank).padStart(2, "0")}</span><span>${esc(r.username)}</span><b>${fmt(r.score)}</b></li>`).join("");
    box.innerHTML = `<h2 class="bba-wk-h"><span>${esc(t("thisWeek"))}</span><span class="bba-mono">${esc(remaining(lb.competition.endsAt))}</span></h2>
      <ol class="bba-wk">${rows || `<li class="bba-empty">${esc(t("noScores"))}</li>`}</ol>
      ${lb.thirdPlaceScore != null ? `<p class="bba-mono bba-target">${esc(t("nextTarget", { n: fmt(lb.thirdPlaceScore + 1) }))}</p>` : ""}
      ${lb.prizes.length ? `<p class="bba-fine">${esc(lb.prizes.map((p) => pick(p, "benefit")).join(" · "))}</p>` : ""}`;
  } catch {}
}

function remaining(endIso) {
  const ms = Math.max(0, Date.parse(endIso) - Date.now());
  return t("remaining", { d: Math.floor(ms / 86400000), h: Math.floor((ms % 86400000) / 3600000) });
}

// ---------- leaderboard ----------
async function loadBoard() {
  const box = main().querySelector("[data-lb]");
  try {
    if (state.lb === "mine") {
      const { runs } = await api("GET", "me/runs");
      box.innerHTML = `<ol class="bba-list">${runs.filter((r) => r.score != null).map((r) => `<li><span class="bba-mono">${esc(bkk(r.at, true))}</span><span>${esc(t("level"))} ${r.level}</span><span>${esc(r.weekly ? t("weeklyEntry") : r.choice === "spin" ? t("spinTitle") : "")}</span><b>${fmt(r.score)}</b></li>`).join("") || `<li class="bba-empty">—</li>`}</ol>`;
      return;
    }
    const lb = await api("GET", "leaderboard" + (state.lb === "alltime" ? "?scope=alltime" : ""));
    if (state.lb === "alltime") {
      box.innerHTML = list(lb.top, lb.me);
      return;
    }
    const [a, b, c] = lb.top;
    const prize = (r) => { const p = lb.prizes.find((x) => x.rank === r); return p ? pick(p, "benefit") : ""; };
    const pod = (r, cls) => r ? `<div class="bba-pod ${cls}"><span class="bba-rank">${r.rank}</span><p class="bba-mono">${esc(r.username)}</p><p class="bba-pscore">${fmt(r.score)}</p><p class="bba-mono bba-fine">${esc(prize(r.rank))}</p></div>` : `<div class="bba-pod ${cls} is-empty"><span class="bba-rank">${cls === "p1" ? 1 : cls === "p2" ? 2 : 3}</span><p class="bba-fine">—</p></div>`;
    const status = lb.competition.status === "final" ? t("final") : lb.competition.status === "open" ? remaining(lb.competition.endsAt) : t("pendingResults");
    box.innerHTML = `<p class="bba-mono bba-left">${esc(status)}</p>
      <div class="bba-podium">${pod(b, "p2")}${pod(a, "p1")}${pod(c, "p3")}</div>
      ${lb.me ? `<div class="bba-me"><span class="bba-you">${esc(t("you"))}</span><span class="bba-mono">${String(lb.me.rank).padStart(2, "0")}</span><span>${esc(lb.me.username)}</span><b>${fmt(lb.me.score)}</b><span class="bba-mono">${lb.me.toBeatThird ? esc(t("toBeat", { n: fmt(lb.me.toBeatThird) })) : ""}</span></div>` : ""}
      ${list(lb.top.slice(3), null, 4)}
      ${lb.top.length ? "" : `<p>${esc(t("noScores"))}</p>`}
      ${lb.prizes.length ? `<p class="bba-fine">${esc(t("prizeNote"))} ${lb.prizes.some((p) => p.test) ? esc(t("testReward")) : ""}</p>` : "" /* no weekly prize (the owner, 30 Dec 2026) */}`;
  } catch (err) { box.innerHTML = errorBox(err.code); }
}
function list(rows, me) {
  return `<ol class="bba-list">${rows.map((r) => `<li class="${me && me.rank === r.rank ? "is-me" : ""}"><span class="bba-mono">${String(r.rank).padStart(2, "0")}</span><span>${esc(r.username)}</span><span class="bba-mono">${esc(t("level"))} ${r.level}</span><b>${fmt(r.score)}</b></li>`).join("")}</ol>
    ${me && !rows.some((r) => r.rank === me.rank) ? `<div class="bba-me"><span class="bba-you">${esc(t("you"))}</span><span class="bba-mono">${String(me.rank).padStart(2, "0")}</span><span>${esc(me.username)}</span><b>${fmt(me.score)}</b></div>` : ""}`;
}

// ---------- wallet ----------
let walletTimer = 0;
async function loadWallet(openId = null) {
  clearTimeout(walletTimer);
  const box = main().querySelector("[data-wallet]");
  try {
    const w = await api("GET", "me/rewards");
    // Withdrawn rewards are not shown to the player (the owner, 24 Dec 2026: "remove this from the view").
    const groups = ["available", "redeemed", "expired"];
    const src = (c) => c.source === "weekly" && c.award ? t("weeklyRank", { r: c.award.rank }) : c.source === "score" ? t("fromScore") : c.wheel ? t("fromWheel", { n: fmt((wheelList().find((w) => w.id === c.wheel) || {}).score) }) : c.source === "spin" ? t("fromSpin") : t("fromAdmin");
    const card = (c) => `<li class="bba-coupon is-${c.status}">
      <button type="button" class="bba-cbtn" data-coupon="${esc(c.id)}" ${c.status === "available" ? "" : 'aria-disabled="true"'}>
        <span class="bba-cben">${esc(pick(c, "benefit"))}</span><span class="bba-mono">${esc(src(c))}</span>
        <span class="bba-mono bba-fine">${esc(t(c.status))}${c.status === "available" ? " · " + esc(t("expires", { d: bkk(c.expiresAt) })) : ""}${c.test ? " · TEST" : ""}</span></button></li>`;
    const sections = groups.map((g) => {
      const list = w.coupons.filter((c) => c.status === g);
      return list.length ? `<h2 class="bba-lab">${esc(t(g))}</h2><ul class="bba-coupons">${list.map(card).join("")}</ul>` : "";
    }).join("");
    // one reward a month: say when the next one can be won
    const lock = w.monthLock ? `<p class="bba-note" role="note">${esc(t("monthLock", { d: new Date(w.monthLock.until + "T00:00:00+07:00").toLocaleDateString(lang() === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "long", timeZone: "Asia/Bangkok" }) }))}</p>` : "";
    box.innerHTML = `<div class="bba-walletgrid"><div class="bba-card bba-mine">${lock}${sections || lock ? sections : `<p>${esc(reward() ? t("noRewardsScore", rv()) : t("noRewards"))}</p>`}
        <hr><p class="bba-lab">${esc(t("points"))}</p>${w.points.entries.length ? `<p class="bba-mono">${esc(t("pointsBalance", { n: fmt(w.points.balance) }))}</p>` : `<p class="bba-fine">${esc(t("pointsNone"))}</p>`}</div>
      <div class="bba-receiptbox" data-receipt></div></div>`;
    let shown = null;
    const showReceipt = (c, focus = true) => {
      shown = c.id;
      const r = box.querySelector("[data-receipt]");
      r.innerHTML = `<article class="bba-receipt is-${c.status}" tabindex="-1">
        <p class="bba-rlogo">BURGERBRO!</p><p class="bba-mono bba-rsub">${esc(src(c))}</p><hr class="bba-dash">
        <p class="bba-rben">${esc(pick(c, "benefit"))}</p>
        ${c.test ? `<p class="bba-testmark">${esc(t("testReward"))}</p>` : ""}
        ${c.qrSvg && c.pos ? `<div class="bba-qr">${c.qrSvg}</div><p class="bba-mono bba-code">${esc(c.pos.code)}</p><p class="bba-fine">${esc(t("posCode"))}</p><p>${esc(t("posAsk", { name: c.pos.name_en }) /* the promotion is named in English in Wongnai */)}</p>`
          : c.qrSvg ? `<div class="bba-qr">${c.qrSvg}</div><p class="bba-mono bba-code">${esc(c.backupCode)}</p><p class="bba-fine">${esc(t("backupCode"))}</p><p>${esc(t("showStaff"))}</p>` : c.status === "redeemed" ? `<p class="bba-usedmark">${esc(t("redeemed"))}</p>${c.redeemed ? `<p class="bba-mono bba-fine">${esc(t("usedAt", { d: bkk(c.redeemed.at), b: branchName(c.redeemed.branch) }))}</p>` : ""}<p>${esc(t("usedNote"))}</p>` : `<p class="bba-mono">${esc(t(c.status))}</p>`}
        ${c.qrSvg ? `<p class="bba-fine bba-once">${esc(t("useOnce"))}</p>` : ""}
        <hr class="bba-dash">
        <dl class="bba-dl bba-fine"><div><dt>${esc(t("expires", { d: "" }))}</dt><dd>${esc(bkk(c.expiresAt))}</dd></div>
          <div><dt>${esc(t("branches"))}</dt><dd>${esc(c.branches.map(branchName).join(", "))}</dd></div>
          <div><dt>${esc(t("conditions"))}</dt><dd>${esc(pick(c, "conditions"))}</dd></div></dl>
        <p class="bba-fine">${esc(t("channel"))}</p></article>`;
      if (focus) r.querySelector(".bba-receipt").focus();
    };
    box.querySelectorAll("[data-coupon]").forEach((b) => b.addEventListener("click", () => showReceipt(w.coupons.find((c) => c.id === b.dataset.coupon))));
    const seen = w.coupons.filter((c) => c.status !== "void");
    const first = seen.find((c) => c.id === openId) || seen.find((c) => c.status === "available") || seen[0];
    if (first) showReceipt(first, false);
    // While a coupon can still be used, look again now and then: when staff confirm it, this screen turns to "Used" by itself.
    const states = (x) => x.coupons.map((c) => c.id + c.status).join();
    const again = async () => {
      if (!box.isConnected) return;
      if (!document.hidden) {
        try { const now = await api("GET", "me/rewards"); if (!box.isConnected) return; if (states(now) !== states(w)) return loadWallet(shown); } catch { /* offline: try later */ }
      }
      walletTimer = setTimeout(again, 8000);
    };
    if (w.coupons.some((c) => c.status === "available")) walletTimer = setTimeout(again, 8000);
  } catch (err) { box.innerHTML = errorBox(err.code); }
}

// ---------- the wheel: the server already chose; this only reveals it ----------
// A casino bonus wheel (the owner, 3 Dec 2026): a gold rim with chasing bulbs, pegs between the
// prizes and a flapper that clicks over each one, a wind-up, a long spin that creeps over the
// last pegs and settles back, then the winning slice glows while the lights flash.
const BULBS = 24;
const bbArt={
burger:`
......########......
....##yyyyyyyy##....
...#yywyyyyywyyy#...
..#ywwyyywyyyywyy#..
.#yyyyywyyyyyyyyyy#.
.#yyooyyyyyyyyyooy#.
#yy###yyyyyyyy###yy#
#oyy##yyyyyyyy##yyo#
#ooy##yy#yy#yy##yoo#
.###yyyyy##yyyyy###.
#hgg############ggh#
#ggghggghggghggghgg#
.##ggg##gggg##ggg##.
.#rr##rrrrrrwrr##r#.
..################..
.#yyyyyyyyyyyyyyyy#.
#bbbbbbyyybbbbbyybb#
#bbdbbbbybbdbbbbbbd#
.##################.
.#oyyyyyyyyyyyyyyo#.
..#oooooooooooooo#..
...##############...`,
dog:`
............####..
..........##yyyy#.
........##yyyoorr#
......##yyyoorrwr#
....##yyyoorryrr#y#
..##yyyoorryyyrr#y#
.#yyyoorryyyrr#yyo#
#yyoorrrryrr#yyyo#.
#yorryyrrr#yyyo##..
#orryyrr#yyyo##....
.#rryr#yyyo##......
..###yyyo##........
....#####..........`,
corn:`
.......####.....
......#ywyy#....
..####oyoyy#....
.#ywyy#yyyy####.
.#yyoyy#oo#ywyy#
..#yoyo###yyoyy#
.###oo#yyy#yoyo#
#rrr######o####.
#rrwwrrwwrrrrr#.
.#rwwrrwwrrwr#..
.#rwwrrwwrrwr#..
..#rwrrwwrrr#...
..#rrrrrrrrr#...
...#########....`,
wedges:`
...###..##......
..#yyo##yy#..##.
..#ywo#yyyo##yy#
..#ywo#yyyoyyyo#
..#yyoyyyoyyyo#.
.#oyyoyyoyyyo#..
#r#oooyooyoo##..
#rr########rr#..
#rrrwwwwrrrrd#..
.#rrryyrrrrd#...
.#rryyyyrrrd#...
..#rryyrrrd#....
..#rrrrrrrd#....
...########.....`,
curly:`
......####......
.###.#wyyy#.###.
#wyy##o###.#wyy#
#o##.#yyyy##o##.
#yyy#.###o##yyy#
.##o##wyyy#.##o#
#wyy##o###.#wyy#
#o##.#yyyy##o##.
#yyy#.###o##yyy#
#r#o##yyyy#.#or#
#rr##########rr#
#rrrwwwwwwwwrrd#
.#rrrryyyyrrrd#.
.#rrryyyyyyrrd#.
..#rrryyyyrrd#..
..#rrrrrrrrrd#..
...##########...`,
baht:`
.....#######.....
...##yyyyyyy##...
..#ywwyyyyyyyo#..
.#ywyyyy#yyyyyo#.
.#ywy#####yyyyo#.
#ywyy#yy#y#yyyyo#
#ywyy#yy#y#yyyyo#
#yyyy######yyyyo#
#yyyy#yy#yy#yyyo#
#yyyy#yy#yy#yyyo#
#yyyy#yy#yy#yyyo#
.#yyy######yyyo#.
.#yyyyyy#yyyyyo#.
..#yyyyyyyyyyo#..
...##ooooooo##...
.....#######.....`,
ticket:`
.###############.
#yyyyyyyyyyyyyyy#
#ywyy###yyyyyyyo#
#yyy#www#yyy#wyo#
.##y#www#yy#wyo#.
..#yy###yy#wyyy#.
..#yyyyyy#wyyyy#.
..#yyyyy#wyy###..
.##yyyy#wyy#www##
#oyyyy#wyyy#wwwy#
#oyyy#wyyyy###yo#
#ooooooooooooooo#
.###############.`,
star:`
.....##.....
....#yy#....
....#yy#....
####yyyy####
#yyyyyyyyyy#
.#yyyyyyyy#.
..#yyyyyy#..
..#yyyyyy#..
.#yyy##yyy#.
.#yy#..#yy#.
.###....###.`
};
const bbInk='#221511';
function bbSprite(key,x,y,size){
 const colors={'#':bbInk,y:'#ffc537',w:'#fff9df',r:'#e73a23',g:'#73b731',h:'#c1ec64',o:'#ec8420',b:'#964623',d:'#571f12',p:'#ff9baf'};
 const rows=bbArt[key].trim().split('\n'), w=Math.max(...rows.map(r=>r.length)),s=size/Math.max(w,rows.length);
 const paths={}; rows.forEach((r,j)=>[...r].forEach((c,i)=>{if(colors[c])paths[c]=(paths[c]||'')+'M'+i+' '+j+'h1v1h-1Z'}));
 return '<g transform="translate('+[x-w*s/2,y-rows.length*s/2].join(' ')+') scale('+s+')">'+Object.entries(paths).map(([c,d])=>'<path fill="'+colors[c]+'" stroke="'+colors[c]+'" stroke-width=".12" d="'+d+'"/>').join('')+'</g>';
}
function bbIcon(label){
 for(const [re,k] of [[/dog/i,'dog'],[/corn/i,'corn'],[/curly/i,'curly'],[/wedg|fries/i,'wedges'],[/฿|baht/i,'baht'],[/burger/i,'burger'],[/%/,'ticket']])if(re.test(label))return k;
 return 'star';
}
function wheelFrame(){
 let out='<svg class="bba-wframe" viewBox="-300 -300 600 600" aria-hidden="true"><circle r="296" fill="#ee9b21" stroke="#221511" stroke-width="8"/><circle r="288" fill="#ffd456" stroke="#fff2b3" stroke-width="5"/><circle r="277" fill="none" stroke="#221511" stroke-width="29"/>';
 for(let i=0;i<36;i++)out+='<g transform="rotate('+i*10+')"><rect class="bbLamp l'+i%3+'" x="-7" y="-284" width="14" height="14" rx="2" fill="#fff1b5"/><path d="M-6 -283h6v5h-6Z" fill="#fff" opacity=".7"/></g>';
 return out+'<circle r="260" fill="#221511" stroke="#f8aa24" stroke-width="5"/></svg>';
}
function wheelSvg(run){
 const list=run.wheel?.segments||[],odds=(run.spin?.odds||list).map(s=>({id:s.id,weight:Number(s.weight)})),total=odds.reduce((a,b)=>a+b.weight,0)||1;
 let start=0,faces='',labels='',pins='';
 const pt=a=>[255*Math.sin(a*Math.PI/180),-255*Math.cos(a*Math.PI/180)].join(' ');
 odds.forEach((o,i)=>{
  const sweep=o.weight/total*360,mid=start+sweep/2,end=start+sweep;
  const item=list.find(s=>s.id===o.id)||{label_en:o.id,label_th:o.id},label=pick(item,'label')||item.label_en;
  const color=['#ca301e','#ffca3e','#fff1d5','#ca301e','#ffca3e','#fff1d5','#ca301e','#ffca3e','#fff1d5'][i%9];
  const path='M0 0L'+pt(start)+'A255 255 0 '+(sweep>180?1:0)+' 1 '+pt(end-.00001)+'Z';
  faces+='<path d="'+path+'" stroke="#221511" stroke-width="4" fill="'+color+'"/><path class="bba-winseg" data-seg="'+esc(o.id)+'" d="'+path+'"/>';
  const scale=Math.min(1,sweep/40),font=24,len=Math.min(84,label.length*font*.47);
  if(sweep>12)labels+='<g transform="rotate('+mid+') translate(0 -181)"><g class="bbUpright" data-mid="'+mid+'" transform="rotate('+(-mid)+')"><g transform="scale('+scale+')">'+bbSprite(bbIcon(item.label_en),0,-15,62)+'<text y="39" font-family="Anton,Kanit,Impact,sans-serif" text-anchor="middle" font-size="'+font+'" textLength="'+len+'" lengthAdjust="spacingAndGlyphs" fill="'+(i%3===0?'#fff8e5':bbInk)+'">'+esc(label.toUpperCase())+'</text></g></g></g>';
  pins+='<g transform="rotate('+start+')"><circle cy="-250" r="8" fill="#ffbd22" stroke="#221511" stroke-width="4"/><circle cx="-2" cy="-252" r="3" fill="#fff9df"/></g>';
  o._start=start;o._sweep=sweep;o._mid=mid-90;start=end;
 });
 wheelSvg.odds=odds;
 return '<svg class="bba-wheel" viewBox="-300 -300 600 600">'+faces+'<circle r="249" fill="none" stroke="#221511" stroke-opacity=".15" stroke-width="10"/>'+labels+pins+'</svg>';
}
function bbHub(){
 return '<svg viewBox="-90 -90 180 180"><circle cy="5" r="84" fill="#221511"/><circle r="83" fill="#ffbf28" stroke="#221511" stroke-width="7"/><circle r="72" fill="#fff3cf" stroke="#221511" stroke-width="4"/>'+bbSprite('burger',0,0,110)+'</svg>';
}

function bbOrient(disc,angle){
 for(const el of disc.querySelectorAll('.bbUpright')){
  el.setAttribute('transform','rotate('+(-Number(el.dataset.mid)-angle)+')');
 }
}

function spinWheel(run) {
  const box = main().querySelector(".bba-wheel-box");
  const spinner = main().querySelector(".bba-wspin");
  const flap = main().querySelector(".bba-flapper");
  const reveal = main().querySelector(".bba-reveal");
  const won = run.spin;
  const odds = wheelSvg.odds || [];
  const seg = odds.find((o) => o.id === won.promotionId);
  // where the winning slice stops under the flapper: not dead centre every time, always well inside it
  const jitter = seg ? (Math.random() * 2 - 1) * seg._sweep * 0.3 : 0;
  const target = seg ? seg._start + seg._sweep / 2 + jitter : 0;
  const final = 7 * 360 + ((360 - target) % 360);
  const winSeg = seg ? [...main().querySelectorAll(".bba-winseg")].find((p) => p.getAttribute("data-seg") === seg.id) : null;
  const done = () => {
    bbOrient(spinner,final);
    box.classList.remove("is-spin");
    box.classList.add("is-win");
    if (winSeg) winSeg.classList.add("is-on");
    sfx("win");
    const spinning = main().querySelector(".bba-wheelv .bba-bigspin");
    if (spinning) spinning.hidden = true;
    // the prize's own picture from the wheel, above its name
    const prizeSeg = ((run.wheel && run.wheel.segments) || []).find((s) => s.id === won.promotionId);
    const prizeIcon = bbIcon((prizeSeg && prizeSeg.label_en) || won.coupon.benefit_en || "");
    reveal.hidden = false;
    // the prize card of the wheel demo: a star line, the prize's picture and name, and the big button
    reveal.innerHTML = `<div class="bba-reveal-card">
      <p class="bba-reveal-kick">★ &nbsp; ${esc(won.coupon.test ? stageText().testPrize : stageText().prize)} &nbsp; ★</p>
      <svg class="bba-prize-ico" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${bbSprite(prizeIcon, 50, 50, 96)}</svg>
      <p class="bba-reveal-name">${esc(pick(won.coupon, "benefit"))}</p>
      <p class="bba-reveal-sub">${esc(won.coupon.test ? t("testReward") : t("savedToRewards"))}</p>
      <button type="button" class="bba-bigspin bba-coupon-btn" data-act="toWallet" data-autofocus><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 7v10" stroke="currentColor" stroke-width="2" stroke-dasharray="2 2"/></svg>${esc(t("viewCoupon"))}</button>
      <button type="button" class="bba-bigspin bba-again-btn" data-act="play">${esc(t("playAgain"))}</button>
      ${state.overRun ? `<p class="bba-reveal-links"><button type="button" class="bba-link" data-act="toResults">${esc(t("backToResults"))}</button></p>` : ""}</div>`;
    reveal.querySelector("[data-autofocus]").focus();
    say(t("niceOne") + " " + pick(won.coupon, "benefit"));
    if (!reduceMotion()) { confetti(reveal); confetti(box, 40); }
  };
  if (reduceMotion()) { spinner.style.transform = `rotate(${final}deg)`; done(); return; }

  // pegs sit on the slice edges; one passes the flapper whenever (peg + rotation) crosses a full turn
  const pegAt = odds.map((o) => o._start);
  const passed = (r) => pegAt.reduce((n, p) => n + Math.floor((p + r) / 360), 0);
  const WIND = 420, MAIN = 5600, SETTLE = 650, BACK = 12, OVER = Math.min(5, seg ? seg._sweep * 0.12 : 4);
  const easeIO = (u) => 0.5 - Math.cos(Math.PI * u) / 2;
  const easeOut = (u) => 1 - Math.pow(1 - u, 4.2);
  const angle = (ms) => {
    if (ms < WIND) return -BACK * easeIO(ms / WIND);
    if (ms < WIND + MAIN) return -BACK + (final + OVER + BACK) * easeOut((ms - WIND) / MAIN);
    if (ms < WIND + MAIN + SETTLE) return final + OVER - OVER * easeIO((ms - WIND - MAIN) / SETTLE);
    return final;
  };
  let t0 = 0, last = 0, lastN = passed(0), lastTick = 0, blur = "", kickT = 0;
  box.classList.add("is-spin");
  sfx("whoosh");
  const frame = (now) => {
    if (!box.isConnected) return; // the visitor left the screen mid-spin: the coupon is already saved
    if (!t0) t0 = now;
    const ms = now - t0;
    const r = angle(ms);
    spinner.style.transform = `rotate(${r.toFixed(2)}deg)`;
    bbOrient(spinner,r);
    const n = passed(r);
    if (n !== lastN) {
      flap.style.setProperty("--kick", (n > lastN ? -24 : 18) + "deg");
      lastN = n;
      flap.classList.add("is-kick");
      clearTimeout(kickT);
      kickT = setTimeout(() => flap.classList.remove("is-kick"), 70);
      if (now - lastTick > 26) { sfx("tick"); lastTick = now; }
    }
    const speed = Math.abs(r - last) / 16.7; // degrees per ms at 60 fps
    last = r;
    const b = speed > 1.1 ? "blur(1.4px)" : speed > 0.55 ? "blur(.6px)" : "";
    if (b !== blur) { spinner.style.filter = b; blur = b; }
    if (ms < WIND + MAIN + SETTLE) requestAnimationFrame(frame);
    else { spinner.style.filter = ""; done(); }
  };
  requestAnimationFrame(frame);
}

function confetti(el, count = 22) {
  const box = document.createElement("div");
  box.className = "bba-confetti";
  box.setAttribute("aria-hidden", "true");
  const c = fest ? fest.fall : ["#C42B1C", "#F1A62B", "#58A33A", "#6A3A22", "#F5EEDF"];
  for (let i = 0; i < count; i++) {
    const s = document.createElement("i");
    s.style.setProperty("--x", (Math.random() * 2 - 1) * 140 + "px");
    s.style.setProperty("--y", -(60 + Math.random() * 110) + "px");
    s.style.setProperty("--r", Math.round(Math.random() * 540) + "deg");
    s.style.background = c[i % c.length];
    box.appendChild(s);
  }
  el.appendChild(box);
  setTimeout(() => box.remove(), 1300);
}

export default openArcade;
