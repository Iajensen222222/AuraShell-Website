// Browser preview of each pack's cursor and click effect.
// Drawn on a <canvas> over the mock desktop; nothing here talks to the app.

type Effect = 'slash' | 'debris' | 'ripple' | 'petals' | 'sparks' | 'stars';

interface DemoPack {
  id: string;
  name: string;
  status: 'test' | 'concept';
  effect: Effect;
  cursor: string;
  border: string | [string, string];
  colors: [string, string, string, string];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'square' | 'line' | 'petal' | 'star' | 'ring' | 'arc' | 'crack';
  rot: number;
  vr: number;
  extra?: number;
}

const GRAVITY = 900; // px/s² at 1x scale
const KNIGHTS_RED = '#ff3b4e';
const KNIGHTS_BLUE = '#3d7bff';
const STATUS_TEXT = { test: 'in the test build', concept: 'concept, not built yet' };

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function hexToRgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// ---- Sound (opt-in, synthesized) ------------------------------------------

let audio: AudioContext | null = null;

function playSound(effect: Effect) {
  if (!audio) {
    try {
      audio = new AudioContext();
    } catch {
      return;
    }
  }
  const ctx = audio;
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.connect(ctx.destination);

  if (effect === 'slash') {
    // A short "zooom": detuned saws sweeping down through a low-pass.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.35);
    filter.connect(out);
    [0, 7].forEach((detune) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, now);
      o.frequency.exponentialRampToValueAtTime(70, now + 0.38);
      o.detune.value = detune;
      o.connect(filter);
      o.start(now);
      o.stop(now + 0.4);
    });
    out.gain.setValueAtTime(0.0001, now);
    out.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    return;
  }

  if (effect === 'debris' || effect === 'sparks') {
    // Noise burst: a crunch for blocks, a bright clink for sparks.
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = effect === 'debris' ? 'lowpass' : 'highpass';
    filter.frequency.value = effect === 'debris' ? 900 : 3000;
    src.connect(filter);
    filter.connect(out);
    out.gain.value = effect === 'debris' ? 0.5 : 0.18;
    src.start(now);
    if (effect === 'sparks') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 1760;
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.5);
    }
    return;
  }

  // Ripple, petals, stars: a soft two-note chime.
  const notes = effect === 'ripple' ? [523.25, 784] : effect === 'petals' ? [659.25, 880] : [880, 1318.5];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const t = now + i * 0.07;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.65);
  });
  out.gain.value = 1;
}

// ---- Effects ---------------------------------------------------------------

function spawn(effect: Effect, x: number, y: number, w: number, scale: number, pack: DemoPack): Particle[] {
  const ps: Particle[] = [];
  const base = { rot: 0, vr: 0 };

  switch (effect) {
    case 'slash': {
      const color = x < w / 2 ? KNIGHTS_RED : KNIGHTS_BLUE;
      ps.push({ ...base, kind: 'arc', x, y, vx: 0, vy: 0, life: 0, max: 0.42, size: 70 * scale, color, rot: rand(-0.5, 0.2) });
      for (let i = 0; i < 16; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(160, 420) * scale;
        ps.push({ ...base, kind: 'line', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rand(0.25, 0.5), size: 2 * scale, color: i % 3 ? color : '#ffffff' });
      }
      break;
    }
    case 'debris': {
      ps.push({ ...base, kind: 'crack', x, y, vx: 0, vy: 0, life: 0, max: 0.5, size: 22 * scale, color: '#000000', rot: rand(0, Math.PI) });
      const palette = pick([
        ['#7b7b84', '#5f5f68', '#9a9aa3'],
        ['#7a4e2c', '#5a3b23', '#94633a'],
        ['#7b7b84', '#f5b13d', '#ffd76a'],
        ['#7b7b84', '#5fe0e6', '#a9f4f6'],
      ]);
      for (let i = 0; i < 18; i++) {
        const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
        const s = rand(140, 360) * scale;
        ps.push({ kind: 'square', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rand(0.7, 1.1), size: rand(5, 10) * scale, color: pick(palette), rot: 0, vr: 0 });
      }
      break;
    }
    case 'ripple': {
      [0, 0.12, 0.24].forEach((delay, i) => {
        ps.push({ ...base, kind: 'ring', x, y, vx: 0, vy: 0, life: -delay, max: 0.8, size: 60 * scale, color: i === 1 ? pack.colors[3] : pack.colors[2] });
      });
      break;
    }
    case 'petals': {
      for (let i = 0; i < 12; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(40, 130) * scale;
        ps.push({ kind: 'petal', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40 * scale, life: 0, max: rand(1.1, 1.6), size: rand(4, 7) * scale, color: pick(['#e79c88', '#f3c3b2', '#d9896b', '#fff4ea']), rot: rand(0, Math.PI), vr: rand(-4, 4) });
      }
      break;
    }
    case 'sparks': {
      for (let i = 0; i < 26; i++) {
        const a = rand(-Math.PI, 0);
        const s = rand(180, 520) * scale;
        ps.push({ ...base, kind: 'line', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rand(0.4, 0.9), size: 1.6 * scale, color: pick(['#ff7a1a', '#ffd38f', '#ffb066', '#ffffff']), extra: 1 });
      }
      break;
    }
    case 'stars': {
      const n = 6;
      const start = rand(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const a = start + (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
        const s = rand(50, 110) * scale;
        ps.push({ ...base, kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 1.2, size: rand(3, 6) * scale, color: i % 2 ? '#fff1bf' : '#c9b8ff', extra: i });
      }
      break;
    }
  }
  return ps;
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const d = i % 2 ? r * 0.35 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- Init -----------------------------------------------------------------

export function initDesktopDemo(root: HTMLElement) {
  const packs: DemoPack[] = JSON.parse(root.dataset.packs || '[]');
  const screen = root.querySelector<HTMLElement>('[data-screen]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-fx]')!;
  const cursorEl = root.querySelector<SVGSVGElement>('[data-cursor-el]')!;
  const hit = root.querySelector<HTMLButtonElement>('[data-hit]')!;
  const soundBtn = root.querySelector<HTMLButtonElement>('[data-sound]')!;
  const soundLabel = root.querySelector<HTMLElement>('[data-sound-label]')!;
  const statusLine = root.querySelector<HTMLElement>('[data-status-line]')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let current = packs[0];
  let particles: Particle[] = [];
  let running = false;
  let last = 0;
  let soundOn = false;
  let cursorX = 0;
  let cursorY = 0;
  let swingTimer = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const applyPack = (pack: DemoPack) => {
    current = pack;
    screen.dataset.pack = pack.id;
    screen.dataset.cursor = pack.cursor;
    root.querySelectorAll<HTMLElement>('[data-wall]').forEach((w) => {
      w.hidden = w.dataset.wall !== pack.id;
    });
    root.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.pick === pack.id));
    });
    const border = Array.isArray(pack.border) ? pack.border[1] : pack.border;
    screen.style.setProperty('--border', border);
    screen.style.setProperty('--border-glow', hexToRgba(border, 0.45));
    screen.style.setProperty('--icon-a', pack.id === 'knights' ? KNIGHTS_RED : pack.colors[2]);
    screen.style.setProperty('--icon-bin', pack.id === 'deep-mine' ? '#ff6a1a' : '#c9c6d6');
    statusLine.textContent = `${pack.name}: ${STATUS_TEXT[pack.status]}.`;
    particles = [];
  };

  const updateBladeColor = () => {
    if (current.cursor !== 'blade') return;
    const w = screen.clientWidth;
    cursorEl.style.setProperty('--blade', cursorX < w / 2 ? KNIGHTS_RED : KNIGHTS_BLUE);
  };

  const placeCursor = () => {
    const size = cursorEl.clientWidth;
    const swing = swingTimer > 0 ? Math.sin((1 - swingTimer / 0.22) * Math.PI) * -38 : 0;
    // Hotspot: top-left for arrows, tip for tools.
    const ox = current.cursor === 'glow' ? size * 0.12 : current.cursor === 'ink' ? size * 0.16 : size * 0.5;
    const oy = current.cursor === 'glow' ? size * 0.1 : current.cursor === 'ink' ? size * 0.84 : size * 0.1;
    cursorEl.style.transform = `translate(${cursorX - ox}px, ${cursorY - oy}px) rotate(${swing}deg)`;
  };

  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const scale = w / 640;
    ctx.clearRect(0, 0, w, h);

    if (swingTimer > 0) {
      swingTimer = Math.max(0, swingTimer - dt);
      placeCursor();
    }

    particles = particles.filter((p) => p.life < p.max);
    for (const p of particles) {
      p.life += dt;
      if (p.life < 0) continue;
      const k = p.life / p.max;
      const fade = 1 - k;

      if (p.kind === 'square' || p.kind === 'line' || p.kind === 'petal') {
        if (p.kind !== 'petal') p.vy += GRAVITY * scale * dt * (p.extra ? 0.6 : 1);
        else {
          p.vy += 60 * scale * dt;
          p.vx *= 0.98;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      } else if (p.kind === 'star') {
        p.x += p.vx * dt * (1 - k);
        p.y += p.vy * dt * (1 - k);
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;

      switch (p.kind) {
        case 'arc': {
          const sweep = Math.min(1, k * 3.2);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.lineCap = 'round';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 18 * scale;
          ctx.lineWidth = 10 * scale * fade;
          ctx.beginPath();
          ctx.arc(-p.size * 0.2, p.size * 0.6, p.size, -Math.PI * 0.85, -Math.PI * 0.85 + Math.PI * 0.75 * sweep);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * scale * fade;
          ctx.stroke();
          break;
        }
        case 'line': {
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          ctx.stroke();
          break;
        }
        case 'square': {
          ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.fillStyle = 'rgba(0,0,0,.25)';
          ctx.fillRect(p.x - p.size / 2, p.y + p.size / 6, p.size, p.size / 3);
          break;
        }
        case 'crack': {
          ctx.globalAlpha = 0.7 * fade;
          ctx.strokeStyle = '#120c08';
          ctx.lineWidth = 2 * Math.max(scale, 0.6);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * p.size * 0.5, Math.sin(a) * p.size * 0.5);
            ctx.lineTo(Math.cos(a + 0.3) * p.size, Math.sin(a + 0.3) * p.size);
          }
          ctx.stroke();
          break;
        }
        case 'ring': {
          ctx.lineWidth = 3 * scale * fade + 0.5;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * k * 1.6 + 4, (p.size * k * 1.6 + 4) * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'petal': {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'star': {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10 * scale;
          drawStar(ctx, p.x, p.y, p.size * (0.6 + 0.4 * Math.sin(k * Math.PI)));
          break;
        }
      }
      ctx.restore();
    }

    // Constellation lines between this burst's stars.
    const stars = particles.filter((p) => p.kind === 'star' && p.life > 0);
    if (stars.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(201,184,255,0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i < stars.length - 1; i++) {
        const a = stars[i];
        const b = stars[i + 1];
        if (a.extra === undefined || b.extra !== a.extra + 1) continue;
        ctx.globalAlpha = Math.max(0, 1 - a.life / a.max) * 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (particles.length || swingTimer > 0) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      ctx.clearRect(0, 0, w, h);
    }
  };

  const start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };

  const trigger = (x: number, y: number) => {
    const w = canvas.clientWidth;
    const scale = w / 640;
    if (soundOn) playSound(current.effect);

    if (reducedMotion.matches) {
      // No motion: show the effect as a still frame for a moment.
      ctx.clearRect(0, 0, w, canvas.clientHeight);
      const still = spawn(current.effect, x, y, w, scale, current);
      still.forEach((p) => {
        p.life = p.max * 0.3;
        p.x += p.vx * 0.12;
        p.y += p.vy * 0.12;
        p.vx = p.vy = p.vr = 0;
      });
      particles = still;
      last = performance.now();
      frame(last);
      particles = [];
      window.setTimeout(() => ctx.clearRect(0, 0, w, canvas.clientHeight), 700);
      return;
    }

    if (current.cursor !== 'glow' && current.cursor !== 'comet') swingTimer = 0.22;
    particles.push(...spawn(current.effect, x, y, w, scale, current));
    start();
  };

  // Pointer: custom cursor follows inside the screen.
  hit.addEventListener('pointermove', (e) => {
    const r = screen.getBoundingClientRect();
    cursorX = e.clientX - r.left;
    cursorY = e.clientY - r.top;
    if (e.pointerType === 'mouse') screen.classList.add('is-hover');
    updateBladeColor();
    placeCursor();
  });
  hit.addEventListener('pointerleave', () => screen.classList.remove('is-hover'));

  hit.addEventListener('click', (e) => {
    const r = screen.getBoundingClientRect();
    // Keyboard activation reports detail 0: use a point on the window.
    const fromKeyboard = e.detail === 0;
    const x = fromKeyboard ? r.width * (0.35 + Math.random() * 0.3) : e.clientX - r.left;
    const y = fromKeyboard ? r.height * (0.3 + Math.random() * 0.3) : e.clientY - r.top;
    cursorX = x;
    cursorY = y;
    updateBladeColor();
    trigger(x, y);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) => {
    b.addEventListener('click', () => {
      const pack = packs.find((p) => p.id === b.dataset.pick);
      if (pack) applyPack(pack);
    });
  });

  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundLabel.textContent = soundOn ? 'Sound on' : 'Sound off';
    if (soundOn) audio?.resume?.().catch(() => {});
  });

  // Other parts of the page can ask the demo to show a pack.
  window.addEventListener('aura:preview-pack', (e) => {
    const id = (e as CustomEvent<string>).detail;
    const pack = packs.find((p) => p.id === id);
    if (!pack) return;
    applyPack(pack);
    screen.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
    const r = screen.getBoundingClientRect();
    window.setTimeout(() => trigger(r.width * 0.55, r.height * 0.42), reducedMotion.matches ? 0 : 450);
  });

  applyPack(current);
}
