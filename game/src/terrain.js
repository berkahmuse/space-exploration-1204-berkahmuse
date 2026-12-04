// terrain.js — the Hollow Moon surface: one smooth height field, seeded
// decoration, and the ground the rover actually drives on.

export const WORLD_W = 5400;
export const GROUND_BASE = 618;

// Small deterministic generator so every visit (and every screenshot seed)
// grows the same rocks and stars instead of reshuffling the moon.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Flat pads keep the lander and the two charge pylons readable and parkable.
const PADS = [
  { x: 430, half: 190 },
  { x: 1880, half: 120 },
  { x: 3720, half: 120 },
];

function rawHeight(x) {
  return GROUND_BASE
    + Math.sin(x * 0.0016 + 1.2) * 54
    + Math.sin(x * 0.0042 + 4.0) * 30
    + Math.sin(x * 0.011 + 0.7) * 11
    + Math.sin(x * 0.031 + 2.4) * 3.5;
}

export function heightAt(x) {
  const clamped = Math.max(0, Math.min(WORLD_W, x));
  let y = rawHeight(clamped);
  for (const pad of PADS) {
    const d = Math.abs(clamped - pad.x);
    if (d < pad.half + 170) {
      const padY = rawHeight(pad.x);
      const t = Math.max(0, Math.min(1, (d - pad.half) / 170));
      const ease = t * t * (3 - 2 * t);
      y = padY + (y - padY) * ease;
    }
  }
  return y;
}

export function slopeAt(x) {
  const a = heightAt(x - 14);
  const b = heightAt(x + 14);
  return Math.atan2(b - a, 28);
}

// Pre-grown scatter: pebbles, boulders and dry tufts pinned to the surface.
export function buildScatter(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const rocks = [];
  for (let i = 0; i < 260; i++) {
    const x = rng() * WORLD_W;
    rocks.push({ x, r: 2 + rng() * 9, tone: rng(), buried: rng() * 0.45 });
  }
  const boulders = [];
  for (let i = 0; i < 46; i++) {
    const x = 120 + rng() * (WORLD_W - 240);
    boulders.push({ x, w: 26 + rng() * 58, h: 16 + rng() * 34, tone: rng(), lean: (rng() - 0.5) * 0.35 });
  }
  const tufts = [];
  for (let i = 0; i < 170; i++) {
    tufts.push({ x: rng() * WORLD_W, h: 9 + rng() * 17, lean: (rng() - 0.5) * 0.9, tone: rng() });
  }
  const craters = [];
  for (let i = 0; i < 22; i++) {
    craters.push({ x: 200 + rng() * (WORLD_W - 400), w: 70 + rng() * 150, tone: rng() });
  }
  return { rocks, boulders, tufts, craters };
}

// Layered ridge silhouettes for parallax depth behind the driveable ground.
export function ridgePoints(seed, baseY, amp, step) {
  const rng = makeRng(seed);
  const pts = [];
  let y = baseY;
  for (let x = -step; x <= WORLD_W + step; x += step) {
    y += (rng() - 0.5) * amp;
    y = Math.max(baseY - amp * 1.5, Math.min(baseY + amp * 0.7, y));
    pts.push({ x, y });
  }
  return pts;
}
