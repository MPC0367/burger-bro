// The one quiet animation behind a festive day: snow, distant fireworks, mist… Drawn on a canvas under everything, about
// 30 times a second, faint enough to read over. It rests while the page is hidden, and stands still (fireworks: not at
// all) for anyone who asks for less motion. It never touches the game.
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOf = (a) => a[(Math.random() * a.length) | 0];

// Things that drift: how many (per 100,000 square pixels), size, speeds in pixels a second, how strongly drawn.
const DRIFT = {
  snow: { n: 9, size: [1.2, 3.4], vy: [16, 38], sway: 14, a: [0.35, 0.8], draw: dot },
  embers: { n: 5, size: [0.9, 2.2], vy: [-24, -9], sway: 12, a: [0.25, 0.7], draw: dot, twinkle: true },
  petals: { n: 3.2, size: [4, 7.5], vy: [14, 28], sway: 30, a: [0.3, 0.6], draw: petal, spin: 0.7 },
  seeds: { n: 3.6, size: [2.6, 4.2], vy: [10, 20], sway: 12, a: [0.55, 0.9], draw: petal, spin: 0.4 },
  confetti: { n: 4, size: [3, 5.5], vy: [16, 32], sway: 20, a: [0.35, 0.65], draw: paper, spin: 1.1 },
  glows: { n: 2.6, size: [7, 17], vy: [-16, -6], sway: 16, a: [0.25, 0.6], draw: glow, twinkle: true },
  mist: { n: 0, count: 7, size: [150, 300], vy: [-1, 1], vx: [5, 13], sway: 10, a: [0.07, 0.13], draw: glow },
};
function dot(c, p) { c.beginPath(); c.arc(p.x, p.y, p.s, 0, TAU); c.fill(); }
function petal(c, p) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.beginPath(); c.ellipse(0, 0, p.s, p.s * 0.52, 0, 0, TAU); c.fill(); c.restore(); }
function paper(c, p) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.r * 1.7))); c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); c.restore(); }
function glow(c, p) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); g.addColorStop(0, p.c); g.addColorStop(1, p.c + "00"); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.s, 0, TAU); c.fill(); }

export function startAmbience(host, theme, { still = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "bba-ambience";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const c = canvas.getContext("2d");
  const kind = DRIFT[theme.fx];
  let w = 0, h = 0, raf = 0, last = 0, bits = [], next = 0.4, stopped = false;

  const make = (anywhere) => {
    const up = kind.vy[1] <= 0;
    const s = rnd(...kind.size);
    const depth = (s - kind.size[0]) / (kind.size[1] - kind.size[0]); // nearer pieces are bigger and quicker
    const v = kind.vy[0] + (kind.vy[1] - kind.vy[0]) * (up ? 1 - depth : depth);
    return { x: rnd(0, w), y: anywhere ? rnd(0, h) : up ? h + s : -s, s, vy: theme.fx === "mist" ? rnd(...kind.vy) : v, vx: kind.vx ? rnd(...kind.vx) : 0, sway: rnd(0.3, 1) * kind.sway, ph: rnd(0, TAU), r: rnd(0, TAU), a: rnd(...kind.a), c: pickOf(theme.bits) };
  };
  const size = () => {
    const r = host.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1);
    if (!r.width || (Math.round(r.width) === w && Math.round(r.height) === h)) return;
    w = Math.round(r.width); h = Math.round(r.height);
    canvas.width = w * d; canvas.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    bits = kind ? Array.from({ length: kind.count || Math.min(70, Math.round((w * h * kind.n) / 1e5)) }, () => make(true)) : [];
    if (still) draw(0, 0);
  };

  // Fireworks: one soft burst at a time, high up, opening slowly and fading as it falls.
  const burst = () => {
    const x = rnd(0.08, 0.92) * w, y = rnd(0.1, 0.5) * h, n = 30, far = rnd(55, 105), col = pickOf(theme.bits);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.05, 0.05), f = far * (i % 2 ? 1 : 0.62) * rnd(0.92, 1.05); bits.push({ x, y, dx: Math.cos(a) * f, dy: Math.sin(a) * f, t: 0, c: i % 2 ? col : pickOf(theme.bits) }); }
  };
  const fireworks = (dt) => {
    next -= dt;
    if (next <= 0) { burst(); next = rnd(1.5, 2.8); }
    bits = bits.filter((p) => (p.t += dt / 2.3) < 1);
    for (const p of bits) {
      for (const [lag, k] of [[0, 1], [0.035, 0.5], [0.07, 0.25]]) { // the spark and a short tail
        const t = Math.max(0, p.t - lag), e = 1 - (1 - t) ** 3;
        c.globalAlpha = (theme.night ? 0.62 : 0.8) * k * (1 - p.t) ** 1.4; c.fillStyle = p.c;
        c.beginPath(); c.arc(p.x + p.dx * e, p.y + p.dy * e + 26 * t * t, theme.night ? 1.7 : 2.1, 0, TAU); c.fill();
      }
    }
  };
  // Songkran: rings opening on still water.
  const ripples = (dt) => {
    next -= dt;
    if (next <= 0 && bits.length < 9) { bits.push({ x: rnd(0, w), y: rnd(0, h), t: 0, far: rnd(34, 90), c: pickOf(theme.bits) }); next = rnd(0.5, 1.1); }
    bits = bits.filter((p) => (p.t += dt / 4.2) < 1);
    c.lineWidth = 2;
    for (const p of bits) for (const lag of [0, 0.14, 0.28]) {
      const t = p.t - lag; if (t <= 0) continue;
      c.globalAlpha = 0.75 * (1 - p.t); c.strokeStyle = p.c;
      c.beginPath(); c.ellipse(p.x, p.y, p.far * t, p.far * t * 0.42, 0, 0, TAU); c.stroke();
    }
  };
  const draw = (dt, now) => {
    c.clearRect(0, 0, w, h);
    if (theme.fx === "fireworks") { if (!still) fireworks(dt); }
    else if (theme.fx === "ripples") {
      if (still && !bits.length) bits = Array.from({ length: 6 }, () => ({ x: rnd(0, w), y: rnd(0, h), t: rnd(0.35, 0.6), far: rnd(34, 90), c: pickOf(theme.bits) }));
      ripples(dt);
    } else for (let i = 0; i < bits.length; i++) {
      const p = bits[i], pad = p.s + kind.sway;
      p.y += p.vy * dt; p.x += (p.vx + Math.cos(p.ph + now / 1900) * p.sway * 0.45) * dt; p.r += (kind.spin || 0) * dt;
      if (p.y > h + p.s + 2 || p.y < -p.s - 2) { if (theme.fx === "mist") p.vy = -p.vy; else { bits[i] = make(false); continue; } }
      if (p.x > w + pad) p.x = -pad; else if (p.x < -pad) p.x = w + pad;
      c.globalAlpha = p.a * (kind.twinkle ? 0.65 + 0.35 * Math.sin(p.ph + now / 900) : 1);
      c.fillStyle = p.c;
      kind.draw(c, p);
    }
    c.globalAlpha = 1;
  };
  const frame = (now) => {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 32 || !w) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden) draw(dt, now);
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();
  if (!still) raf = requestAnimationFrame(frame);
  return () => { stopped = true; cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); };
}
