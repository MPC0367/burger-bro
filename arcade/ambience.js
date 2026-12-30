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
  petals: { n: 5, size: [4, 8], vy: [16, 34], sway: 30, a: [0.45, 0.8], draw: petal, spin: 0.7 },
  seeds: { n: 5, size: [3, 5], vy: [12, 26], sway: 14, a: [0.6, 0.95], draw: petal, spin: 0.4 },
  drops: { n: 5, size: [1.4, 2.8], vy: [60, 110], sway: 2, a: [0.35, 0.7], draw: drop },
  confetti: { n: 5, size: [3.5, 6.5], vy: [18, 38], sway: 20, a: [0.45, 0.8], draw: paper, spin: 1.1 },
  glows: { n: 4, size: [8, 20], vy: [-22, -8], sway: 16, a: [0.4, 0.85], draw: glow, twinkle: true },
  mist: { n: 1, min: 6, size: [120, 260], vy: [-2, 2], vx: [7, 18], sway: 10, a: [0.12, 0.22], draw: glow, cloud: true },
};
function dot(c, p) { c.beginPath(); c.arc(p.x, p.y, p.s, 0, TAU); c.fill(); }
function drop(c, p) { c.beginPath(); c.ellipse(p.x, p.y, p.s * 0.6, p.s * 2.4, 0, 0, TAU); c.fill(); }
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
  const c = canvas.getContext("2d");
  const dark = inside || theme.night;
  const colors = (inside && theme.inside) || theme.bits;
  let w = 0, h = 0, raf = 0, last = 0, stopped = false, layers = [];

  // ---- drifting pieces ----
  const drift = (name) => {
    const kind = DRIFT[name];
    const tint = kind.cloud ? theme.bits.slice(0, 1) : colors;
    const make = (anywhere) => {
      const up = kind.vy[1] < 0, s = rnd(...kind.size);
      const near = (s - kind.size[0]) / (kind.size[1] - kind.size[0]); // nearer pieces are bigger and quicker
      const vy = kind.cloud ? rnd(...kind.vy) : up ? kind.vy[1] + (kind.vy[0] - kind.vy[1]) * near : kind.vy[0] + (kind.vy[1] - kind.vy[0]) * near;
      return { x: rnd(0, w), y: anywhere ? rnd(0, h) : up ? h + s : -s, s, vy, vx: kind.vx ? rnd(...kind.vx) : 0, sway: rnd(0.3, 1) * kind.sway, ph: rnd(0, TAU), r: kind.tilt ? 0 : rnd(0, TAU), a: rnd(...kind.a), c: pickOf(tint) };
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

  const draw = (dt, now) => { c.clearRect(0, 0, w, h); for (const layer of layers) layer(dt, now); c.globalAlpha = 1; };
  const size = () => {
    const nw = host.clientWidth, nh = host.clientHeight, d = Math.min(1.5, window.devicePixelRatio || 1);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh;
    canvas.width = w * d; canvas.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    layers = [].concat(theme.fx).map((fx) => (fx === "fireworks" ? fireworks() : fx === "ripples" ? ripples() : drift(fx)));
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
