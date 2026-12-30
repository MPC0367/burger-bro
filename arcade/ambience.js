// The quiet animation behind a festive day: snow, hearts, distant fireworks, mist… One canvas lies under the page and
// another behind the game board. It runs without end, about 30 times a second, faint enough to read and play over. It
// rests while the page is hidden, and stands still (fireworks: not at all) for anyone who asks for less motion. It never
// touches the game.
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOf = (a) => a[(Math.random() * a.length) | 0];

// Things that drift: how many (per 100,000 square pixels), size, speeds in pixels a second (minus = upwards), strength.
const DRIFT = {
  snow: { n: 14, size: [1.3, 4], vy: [20, 48], sway: 16, a: [0.4, 0.9], draw: dot },
  hearts: { n: 5, size: [5, 11], vy: [-34, -14], sway: 18, a: [0.35, 0.7], draw: heart, tilt: true },
  embers: { n: 9, size: [1.2, 3.2], vy: [-30, -11], sway: 14, a: [0.35, 0.85], draw: dot, twinkle: true },
  eggs: { n: 4.5, size: [7, 13], vy: [16, 38], sway: 18, a: [0.55, 0.9], draw: egg, tilt: true },
  seeds: { n: 5, size: [3, 5], vy: [12, 26], sway: 14, a: [0.6, 0.95], draw: petal, spin: 0.4 },
  blossoms: { n: 4, size: [5, 10], vy: [10, 24], sway: 40, a: [0.5, 0.9], draw: blossom, spin: 0.6 },
  confetti: { n: 5, size: [3.5, 6.5], vy: [18, 38], sway: 20, a: [0.45, 0.8], draw: paper, spin: 1.1 },
  glows: { n: 4, size: [8, 20], vy: [-22, -8], sway: 16, a: [0.4, 0.85], draw: glow, twinkle: true },
  mist: { n: 1, min: 6, size: [120, 260], vy: [-2, 2], vx: [7, 18], sway: 10, a: [0.12, 0.22], draw: glow, cloud: true },
};
function dot(c, p) { c.beginPath(); c.arc(p.x, p.y, p.s, 0, TAU); c.fill(); }
function turned(c, p, fn) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); fn(p.s); c.restore(); }
function petal(c, p) { turned(c, p, (s) => { c.beginPath(); c.ellipse(0, 0, s, s * 0.52, 0, 0, TAU); c.fill(); }); }
function paper(c, p) { turned(c, p, (s) => { c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.r * 1.7))); c.fillRect(-s / 2, -s / 2, s, s); }); }
function heart(c, p) {
  turned(c, p, (s) => {
    c.beginPath(); c.moveTo(0, s * 0.95);
    c.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.75, -s * 1.15, 0, -s * 0.35);
    c.bezierCurveTo(s * 0.75, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.95);
    c.fill();
  });
}
// Easter: a painted egg, a band or dots across it.
function eggPath(c, s) { c.beginPath(); c.moveTo(0, -s * 1.25); c.bezierCurveTo(s * 0.72, -s * 1.2, s * 1.02, -s * 0.1, s * 0.95, s * 0.3); c.bezierCurveTo(s * 0.85, s * 1.25, -s * 0.85, s * 1.25, -s * 0.95, s * 0.3); c.bezierCurveTo(-s * 1.02, -s * 0.1, -s * 0.72, -s * 1.2, 0, -s * 1.25); }
function egg(c, p) {
  turned(c, p, (s) => {
    eggPath(c, s); c.fill(); c.clip();
    c.fillStyle = c.strokeStyle = "#FFFFFF"; c.globalAlpha *= 0.75; c.lineWidth = s * 0.2;
    if (p.k < 0.4) { c.beginPath(); for (let i = -4; i <= 4; i++) c.lineTo(i * s * 0.3, s * (i % 2 ? 0.28 : -0.02)); c.stroke(); c.fillRect(-s, s * 0.55, s * 2, s * 0.13); c.fillRect(-s, -s * 0.45, s * 2, s * 0.13); }
    else if (p.k < 0.7) for (const [x, y] of [[0, -0.7], [-0.45, -0.2], [0.45, -0.2], [0, 0.2], [-0.5, 0.6], [0.5, 0.6]]) { c.beginPath(); c.arc(x * s, y * s, s * 0.15, 0, TAU); c.fill(); }
    else { c.fillRect(-s, -s * 0.18, s * 2, s * 0.3); c.fillRect(-s, s * 0.34, s * 2, s * 0.14); }
  });
}
// Songkran: a five-petalled flower.
function blossom(c, p) {
  turned(c, p, (s) => {
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -s * 0.58, s * 0.36, s * 0.52, 0, 0, TAU); c.fill(); }
    c.fillStyle = "#FFB000"; c.beginPath(); c.arc(0, 0, s * 0.24, 0, TAU); c.fill();
  });
}
// A soft round light, drawn once per colour and then stamped.
const lights = new Map();
function light(color) {
  let k = lights.get(color);
  if (k) return k;
  k = document.createElement("canvas"); k.width = k.height = 128;
  const x = k.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(0.35, color + "80"); g.addColorStop(1, color + "00");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  lights.set(color, k);
  return k;
}
function glow(c, p) { c.drawImage(light(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }

// inside: behind the game board, where the ground is always dark.
export function startAmbience(host, theme, { still = false, inside = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "bba-ambience";
  canvas.setAttribute("aria-hidden", "true");
  if (inside) host.append(canvas); else host.prepend(canvas); // last in the cabinet: its first line is hidden on phones by position
  const c = canvas.getContext("2d"), main = c;
  const dark = inside || theme.night;
  const colors = (inside && theme.inside) || theme.bits;
  let w = 0, h = 0, raf = 0, last = 0, stopped = false, layers = [];

  // ---- drifting pieces ----
  const drift = (name) => {
    const kind = DRIFT[name];
    const tint = kind.cloud ? theme.bits.slice(0, 1) : (name === "blossoms" && theme.flowers) || colors;
    const make = (anywhere) => {
      const up = kind.vy[1] < 0, s = rnd(...kind.size);
      const near = (s - kind.size[0]) / (kind.size[1] - kind.size[0]); // nearer pieces are bigger and quicker
      const vy = kind.cloud ? rnd(...kind.vy) : up ? kind.vy[1] + (kind.vy[0] - kind.vy[1]) * near : kind.vy[0] + (kind.vy[1] - kind.vy[0]) * near;
      return { x: rnd(0, w), y: anywhere ? rnd(0, h) : up ? h + s : -s, s, vy, vx: kind.vx ? rnd(...kind.vx) : 0, sway: rnd(0.3, 1) * kind.sway, ph: rnd(0, TAU), r: kind.tilt ? 0 : rnd(0, TAU), k: Math.random(), a: rnd(...kind.a), c: pickOf(tint) };
    };
    const n = Math.min(110, Math.max(kind.min || 8, Math.round((w * h * kind.n * (inside ? 1.5 : 1)) / 1e5)));
    const bits = Array.from({ length: n }, () => make(true));
    return (dt, now) => {
      for (let i = 0; i < bits.length; i++) {
        const p = bits[i], pad = p.s + kind.sway, wave = Math.cos(p.ph + now / 1900);
        p.y += p.vy * dt; p.x += (p.vx + wave * p.sway * 0.45) * dt;
        if (kind.tilt) p.r = wave * 0.28; else p.r += (kind.spin || 0) * dt;
        if (p.y > h + p.s + 2 || p.y < -p.s - 2) { if (kind.cloud) p.vy = -p.vy; else { bits[i] = make(false); continue; } }
        if (p.x > w + pad) p.x = -pad; else if (p.x < -pad) p.x = w + pad;
        c.globalAlpha = p.a * (kind.twinkle ? 0.65 + 0.35 * Math.sin(p.ph + now / 900) : 1);
        c.fillStyle = p.c;
        kind.draw(c, p);
      }
    };
  };

  // ---- fireworks: soft bursts, opening slowly and fading as they fall ----
  const fireworks = () => {
    let sparks = [], next = 0.2;
    const burst = () => {
      const x = rnd(0.08, 0.92) * w, y = rnd(0.1, inside ? 0.62 : 0.55) * h, n = 34, far = rnd(60, 120) * Math.min(1, Math.max(w, h) / 620), col = pickOf(colors), col2 = pickOf(colors);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.05, 0.05), f = far * (i % 2 ? 1 : 0.62) * rnd(0.92, 1.05); sparks.push({ x, y, dx: Math.cos(a) * f, dy: Math.sin(a) * f, t: 0, c: i % 2 ? col : col2 }); }
    };
    return (dt) => {
      if (still) return;
      next -= dt;
      if (next <= 0) { burst(); next = rnd(0.9, 1.9); }
      sparks = sparks.filter((p) => (p.t += dt / 2.4) < 1);
      for (const p of sparks) for (const [lag, k] of [[0, 1], [0.035, 0.5], [0.07, 0.25]]) { // the spark and a short tail
        const t = Math.max(0, p.t - lag), e = 1 - (1 - t) ** 3;
        c.globalAlpha = 0.85 * k * (1 - p.t) ** 1.2; c.fillStyle = p.c;
        c.beginPath(); c.arc(p.x + p.dx * e, p.y + p.dy * e + 30 * t * t, dark ? 1.8 : 2.2, 0, TAU); c.fill();
      }
    };
  };

  // ---- Songkran: rings opening on water ----
  const ripples = () => {
    const ring = (t) => ({ x: rnd(0, w), y: rnd(0, h), t, far: rnd(34, 90), c: pickOf(colors) });
    let rings = Array.from({ length: 5 }, () => ring(rnd(0.1, 0.7))), next = 0.4;
    const most = Math.min(14, Math.max(6, Math.round((w * h) / 9e4)));
    return (dt) => {
      next -= dt;
      if (next <= 0 && rings.length < most) { rings.push(ring(0)); next = rnd(0.25, 0.7); }
      rings = rings.filter((p) => (p.t += dt / 4.2) < 1);
      c.lineWidth = 2;
      for (const p of rings) for (const lag of [0, 0.14, 0.28]) {
        const t = p.t - lag; if (t <= 0) continue;
        c.globalAlpha = 0.75 * (1 - p.t); c.strokeStyle = p.c;
        c.beginPath(); c.ellipse(p.x, p.y, p.far * t, p.far * t * 0.42, 0, 0, TAU); c.stroke();
      }
    };
  };

  // ---- Songkran: water thrown about, bursts from below and jets from the sides ----
  const splashes = () => {
    let drops = [], jets = [], next = 0.1;
    const add = (x, y, a, v, s, life) => drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s, t: 0, life, c: pickOf(colors) });
    const reach = () => Math.min(1.25, Math.max(0.72, h / 720));
    return (dt) => {
      if (still) return;
      next -= dt;
      if (next <= 0) {
        next = rnd(0.45, 1) * (w < 500 ? 1.3 : 1);
        if (Math.random() < 0.4) { const left = Math.random() < 0.5; jets.push({ x: left ? -4 : w + 4, y: rnd(0.45, 0.85) * h, a: left ? rnd(-1.05, -0.7) : Math.PI + rnd(0.7, 1.05), v: rnd(300, 400) * reach(), t: 0.9 }); }
        else { const x = rnd(0.05, 0.95) * w, y = rnd(0.35, 1) * h; for (let i = 0; i < 26; i++) add(x, y, -Math.PI / 2 + rnd(-1.05, 1.05), rnd(110, 330) * reach(), rnd(1.6, 4.4), rnd(1.1, 1.7)); }
      }
      jets = jets.filter((j) => (j.t -= dt) > 0);
      for (const j of jets) for (let i = 0; i < 3; i++) add(j.x, j.y, j.a + rnd(-0.05, 0.05), j.v * rnd(0.9, 1.05), rnd(1.5, 3.6), 1.7);
      drops = drops.filter((p) => (p.t += dt / p.life) < 1);
      for (const p of drops) {
        p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        c.globalAlpha = 0.8 * Math.min(1, (1 - p.t) * 2.2); c.fillStyle = p.c;
        c.beginPath(); c.ellipse(p.x, p.y, p.s * (1 + Math.min(0.9, Math.hypot(p.vx, p.vy) / 420)), p.s * 0.8, Math.atan2(p.vy, p.vx), 0, TAU); c.fill();
      }
    };
  };

  // ---- Halloween: a few pale ghosts wandering about ----
  const ghosts = () => {
    const n = Math.min(8, Math.max(inside ? 4 : 3, Math.round((w * h) / 1.3e5)));
    const all = Array.from({ length: n }, (_, i) => { const s = rnd(15, 27) * (w < 500 ? 0.85 : 1); return { x: ((i + rnd(0.2, 0.8)) / n) * w, y: rnd(0.08, 0.92) * h, s, vx: rnd(7, 16) * (i % 2 ? 1 : -1), vy: rnd(-7, -3), ph: rnd(0, TAU), a: rnd(0.22, 0.42) }; });
    return (dt, now) => {
      for (const g of all) {
        const s = g.s, k = now / 1000 + g.ph;
        g.x += g.vx * dt; g.y += (g.vy + Math.cos(k * 1.1) * 9) * dt;
        if (g.x > w + s * 2) g.x = -s * 2; else if (g.x < -s * 2) g.x = w + s * 2;
        if (g.y < -s * 2.4) g.y = h + s * 2;
        c.save(); c.translate(g.x, g.y); c.rotate(Math.sin(k * 0.9) * 0.12); c.scale(g.vx < 0 ? -1 : 1, 1);
        c.globalAlpha = g.a * (0.8 + 0.2 * Math.sin(k * 0.7)); c.fillStyle = "#F4EEFF";
        c.beginPath(); c.moveTo(-s, s * 1.1);
        c.bezierCurveTo(-s * 1.05, -s * 0.4, -s * 0.85, -s * 1.3, 0, -s * 1.3);
        c.bezierCurveTo(s * 0.85, -s * 1.3, s * 1.05, -s * 0.4, s, s * 1.1);
        for (let i = 0; i < 4; i++) { const x0 = s - i * s * 0.5; c.quadraticCurveTo(x0 - s * 0.25, s * (1.1 + (i % 2 ? -0.34 : 0.4) + 0.12 * Math.sin(k * 3 + i)), x0 - s * 0.5, s * 1.1); }
        c.fill();
        c.fillStyle = "#2A1540"; c.globalAlpha *= 1.5;
        for (const x of [-0.12, 0.48]) { c.beginPath(); c.ellipse(s * x, -s * 0.42, s * 0.13, s * 0.21, 0, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(s * 0.18, s * 0.06, s * 0.12, s * 0.17, 0, 0, TAU); c.fill();
        c.restore();
      }
    };
  };

  // ---- Chinese New Year: one long dragon crossing the sky, far off. The page and the cabinet share it (same clock, the
  // page's own coordinates), so it is seen passing behind the board. ----
  const dragon = () => {
    const root = host.closest(".bba") || host, R = root.getBoundingClientRect(), H = host.getBoundingClientRect();
    const ox = H.left + host.clientLeft - R.left, oy = H.top + host.clientTop - R.top, RW = R.width, RH = R.height;
    const z = Math.min(1.15, Math.max(0.62, RW / 1100)), N = 64, gap = 7.4 * z, len = N * gap, girth = 9.5 * z, speed = 62 * z + 14, span = RW + len + 260 * z, cycle = span / speed;
    const sheet = document.createElement("canvas"), c = sheet.getContext("2d"), res = canvas.width / w; // drawn solid on its own sheet, laid in once
    sheet.width = canvas.width; sheet.height = canvas.height;
    return (_, now) => {
      c.setTransform(res, 0, 0, res, 0, 0); c.clearRect(0, 0, w, h);
      const clock = still ? cycle * 0.62 : (now / 1000 + 4) % (cycle * 2), back = clock >= cycle, d = (clock % cycle) * speed - 90 * z;
      const base = RH * (back ? 0.62 : 0.34), k = still ? 0 : now / 1000;
      const at = (q) => ({ x: q, y: base + Math.sin(q / (41 * z) - k * 0.5) * 21 * z + Math.sin(q / (260 * z) + 1) * 34 * z });
      const P = Array.from({ length: N }, (_, i) => at(d - i * gap));
      const wide = (i) => girth * (i < 5 ? 0.72 + i * 0.056 : Math.max(0.1, 1 - ((i - 5) / (N - 5)) ** 1.7));
      const dir = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)]; return Math.atan2(a.y - b.y, a.x - b.x); };
      c.save(); c.translate(-ox, -oy); if (back) { c.translate(RW, 0); c.scale(-1, 1); }
      c.lineJoin = c.lineCap = "round";
      const gold = "#FFC94D", deep = "#D9822B", pale = "#FFE7A6";
      // legs
      c.strokeStyle = deep; c.lineWidth = 3.4 * z;
      for (const i of [10, 13, 31, 34]) { const p = P[i], w0 = wide(i), s = Math.sin(k * 1.6 + i) * 4 * z; c.beginPath(); c.moveTo(p.x, p.y + w0 * 0.5); c.quadraticCurveTo(p.x + 6 * z, p.y + w0 + 7 * z, p.x - 5 * z + s, p.y + w0 + 14 * z); c.stroke(); for (const t of [-4, 0, 4]) { c.beginPath(); c.moveTo(p.x - 5 * z + s, p.y + w0 + 14 * z); c.lineTo(p.x - 7 * z + s + t * z, p.y + w0 + 19 * z); c.lineWidth = 1.5 * z; c.stroke(); } c.lineWidth = 3.4 * z; }
      // the fins along the back
      c.fillStyle = "#FF6B3D"; c.beginPath();
      for (let i = 3; i < N - 3; i += 2) { const a = dir(i), p = P[i], w0 = wide(i), q = P[i + 2]; c.moveTo(p.x + Math.sin(a) * w0 * 0.7, p.y - Math.cos(a) * w0 * 0.7); c.lineTo(q.x + Math.sin(a) * w0 * 1.75, q.y - Math.cos(a) * w0 * 1.75); c.lineTo(q.x + Math.sin(a) * w0 * 0.6, q.y - Math.cos(a) * w0 * 0.6); }
      c.fill();
      // body: one smooth ribbon, then its belly and scales
      const side = (m, from, to) => { for (let i = from; from < to ? i <= to : i >= to; i += from < to ? 1 : -1) { const a = dir(i), w0 = wide(i) * m; c.lineTo(P[i].x + Math.sin(a) * w0, P[i].y - Math.cos(a) * w0); } };
      c.fillStyle = gold; c.beginPath(); side(1, 0, N - 1); side(-1, N - 1, 0); c.closePath(); c.fill();
      c.fillStyle = pale; c.beginPath(); side(-0.45, 2, N - 1); side(-1, N - 1, 2); c.closePath(); c.fill();
      c.strokeStyle = deep; c.lineWidth = 1.1 * z; c.beginPath();
      for (let i = 4; i < N - 6; i += 1) { const a = dir(i), w0 = wide(i), p = P[i]; for (const m of [0.55, 0.02]) { const x = p.x + Math.sin(a) * w0 * m, y = p.y - Math.cos(a) * w0 * m; c.moveTo(x + w0 * 0.3 * Math.sin(a), y - w0 * 0.3 * Math.cos(a)); c.arc(x, y, w0 * 0.3, a - Math.PI / 2, a - Math.PI * 1.5, true); } }
      c.stroke();
      // tail
      { const p = P[N - 1], a = dir(N - 1); c.save(); c.translate(p.x, p.y); c.rotate(a); c.fillStyle = "#FF6B3D"; for (const t of [-0.5, 0, 0.5]) { c.save(); c.rotate(t + Math.sin(k * 2) * 0.12); c.beginPath(); c.moveTo(4 * z, 0); c.quadraticCurveTo(-10 * z, -7 * z, -26 * z, 0); c.quadraticCurveTo(-10 * z, 5 * z, 4 * z, 0); c.fill(); c.restore(); } c.restore(); }
      // head
      { const p = P[0]; c.save(); c.translate(p.x, p.y); c.rotate(dir(1) * 0.7); c.scale(z * 1.15, z * 1.15);
        c.fillStyle = "#FF6B3D"; for (let i = 0; i < 6; i++) { c.save(); c.rotate(-0.75 + i * 0.3); c.beginPath(); c.moveTo(2, -4); c.quadraticCurveTo(-14, -9 + Math.sin(k * 2 + i) * 1.5, -25, Math.sin(k * 2 + i) * 2); c.quadraticCurveTo(-12, 4, 2, 4); c.fill(); c.restore(); }
        c.strokeStyle = pale; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, -9); c.quadraticCurveTo(-5, -18, -17, -21); c.moveTo(-6, -17.5); c.quadraticCurveTo(-9, -23, -8, -27); c.stroke();
        c.fillStyle = gold; c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(2, -15, 11, -9); c.quadraticCurveTo(17, -6, 24, -8); c.quadraticCurveTo(31, -8, 30, -2); c.quadraticCurveTo(22, 1, 13, 1); c.lineTo(8, 9); c.quadraticCurveTo(-4, 11, -9, 7); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(8, 3); c.quadraticCurveTo(18, 5, 25, 4); c.quadraticCurveTo(23, 10, 12, 10.5); c.quadraticCurveTo(4, 11, 2, 7); c.closePath(); c.fill();
        c.fillStyle = "#5E0606"; c.beginPath(); c.ellipse(9.5, -7, 2.6, 2.1, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(26.5, -5, 1.2, 0, TAU); c.fill();
        c.strokeStyle = pale; c.lineWidth = 1.4; c.beginPath(); c.moveTo(27, -2); c.bezierCurveTo(37, -6 + Math.sin(k * 1.7) * 3, 38, 8, 24 + Math.sin(k * 1.3) * 3, 17); c.moveTo(24, 0); c.bezierCurveTo(30, 6, 24, 15, 10 + Math.sin(k * 1.5) * 3, 21); c.stroke();
        c.restore(); }
      c.restore();
      main.globalAlpha = inside ? 0.52 : 0.4; main.drawImage(sheet, 0, 0, w, h);
    };
  };

  // ---- Loy Krathong: a little water in the box, and a krathong the waves push to and fro. Everything is drawn solid on
  // its own sheet and laid in once, so what is seen is 20% strong (the board's tint over it is allowed for). ----
  const SEEN = 0.2, TINT = 0x8c / 255;
  const pond = () => {
    const sheet = document.createElement("canvas"), s = sheet.getContext("2d");
    return (_, now) => {
      const board = host.querySelector(".bba-board"); if (!board) return;
      const B = board.getBoundingClientRect(), H = host.getBoundingClientRect(), bw = Math.round(B.width), bh = Math.round(B.height);
      if (!bw || !bh) return;
      if (sheet.width !== bw * 2 || sheet.height !== bh * 2) { sheet.width = bw * 2; sheet.height = bh * 2; }
      s.setTransform(2, 0, 0, 2, 0, 0); s.clearRect(0, 0, bw, bh);
      const k = still ? 1 : now / 1000, base = bh * 0.72, amp = Math.max(2.5, bw * 0.016);
      const top = (x, n) => base + n * bh * 0.035 + Math.sin(x / (bw * 0.13) + k * (1.1 - n * 0.2) + n * 2) * amp + Math.sin(x / (bw * 0.29) - k * 0.7 + n) * amp * 0.9;
      const water = (n, col) => { s.fillStyle = col; s.beginPath(); s.moveTo(0, bh); for (let x = 0; x <= bw; x += 4) s.lineTo(x, top(x, n)); s.lineTo(bw, bh); s.closePath(); s.fill(); };
      water(0, "#3F86D8");
      // the krathong
      const u = bw * 0.2, x = bw * (0.5 + 0.23 * Math.sin(k * 0.33) + 0.05 * Math.sin(k * 0.83)), y = top(x, 0.5), lean = Math.atan2(top(x + u * 0.5, 0) - top(x - u * 0.5, 0), u) * 0.9;
      s.save(); s.translate(x, y); s.rotate(lean);
      s.strokeStyle = "#E9C79A"; s.lineWidth = Math.max(1, u * 0.03); for (const t of [-0.2, 0.2, 0.28]) { s.beginPath(); s.moveTo(u * t, -u * 0.3); s.lineTo(u * t * 1.25, -u * 1.05); s.stroke(); s.fillStyle = "#FF7A3D"; s.beginPath(); s.arc(u * t * 1.25, -u * 1.06, u * 0.03, 0, TAU); s.fill(); }
      const leaf = (cx, w0, h0, col, a) => { s.save(); s.translate(cx, -u * 0.08); s.rotate(a); s.fillStyle = col; s.beginPath(); s.moveTo(-w0, 0); s.quadraticCurveTo(-w0 * 0.9, -h0 * 0.6, 0, -h0); s.quadraticCurveTo(w0 * 0.9, -h0 * 0.6, w0, 0); s.closePath(); s.fill(); s.restore(); };
      for (let i = -3; i <= 3; i++) leaf(u * i * 0.26, u * 0.17, u * 0.56, "#2F9E4F", i * 0.2);
      for (let i = -2; i <= 2; i++) leaf(u * i * 0.17, u * 0.13, u * 0.62, "#FF8FBC", i * 0.26);
      s.fillStyle = "#FFF3D0"; s.fillRect(-u * 0.05, -u * 0.98, u * 0.1, u * 0.5);
      for (let i = -1; i <= 1; i++) leaf(u * i * 0.14, u * 0.12, u * 0.46, "#FFC3DB", i * 0.24);
      for (let i = -3; i <= 3; i++) leaf(u * (i * 0.27), u * 0.17, u * 0.34, "#5CC36B", i * 0.16);
      s.fillStyle = "#24763A"; s.beginPath(); s.moveTo(-u, -u * 0.12); s.quadraticCurveTo(-u * 0.75, u * 0.34, 0, u * 0.34); s.quadraticCurveTo(u * 0.75, u * 0.34, u, -u * 0.12); s.closePath(); s.fill();
      s.fillStyle = "#FFC23C"; for (let i = -3; i <= 3; i++) { s.beginPath(); s.arc(u * i * 0.25, -u * 0.02 + Math.abs(i) * -u * 0.012, u * 0.07, 0, TAU); s.fill(); }
      const f = still ? 0 : Math.sin(k * 9) * 0.03 + Math.sin(k * 5.3) * 0.03;
      s.drawImage(light("#FFC65C"), -u * 0.7, -u * 1.85, u * 1.4, u * 1.4);
      s.fillStyle = "#FFB52E"; s.beginPath(); s.moveTo(-u * 0.075, -u * 1.02); s.quadraticCurveTo(-u * 0.09, -u * 1.15, u * f, -u * 1.32); s.quadraticCurveTo(u * 0.09, -u * 1.15, u * 0.075, -u * 1.02); s.closePath(); s.fill();
      s.restore();
      water(1.3, "#2C6CC0"); water(3, "#2359A8");
      s.strokeStyle = "#CFE8FF"; s.lineWidth = 1.6; for (const n of [0, 1.3, 3]) { s.globalAlpha = n ? 0.55 : 0.8; s.beginPath(); for (let q = 0; q <= bw; q += 4) s.lineTo(q, top(q, n)); s.stroke(); } s.globalAlpha = 1;
      c.globalAlpha = Math.min(1, SEEN / (1 - TINT));
      c.drawImage(sheet, B.left - H.left - host.clientLeft, B.top - H.top - host.clientTop, bw, bh);
    };
  };

  const SCENES = { fireworks, ripples, splashes, ghosts, dragon, pond };
  const draw = (dt, now) => { c.clearRect(0, 0, w, h); for (const layer of layers) layer(dt, now); c.globalAlpha = 1; };
  const size = () => {
    const nw = host.clientWidth, nh = host.clientHeight, d = Math.min(1.5, window.devicePixelRatio || 1);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh;
    canvas.width = w * d; canvas.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    layers = [].concat(theme.fx, (inside && theme.fxInside) || []).filter((fx) => SCENES[fx] || DRIFT[fx]).map((fx) => (SCENES[fx] ? SCENES[fx]() : drift(fx)));
    draw(0, 0);
  };
  const stop = () => { stopped = true; cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); };
  const frame = (now) => {
    if (stopped) return;
    if (!canvas.isConnected) { stop(); return; } // the game view was taken away
    raf = requestAnimationFrame(frame);
    if (now - last < 32 || !w) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden) draw(dt, now);
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();
  if (!still) raf = requestAnimationFrame(frame);
  return stop;
}
