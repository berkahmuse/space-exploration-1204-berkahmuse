// render.js — sky, the ringed giant, parallax ridges and the textured
// ground. Everything is drawn with canvas paths; there are no image files.

import { heightAt, makeRng, ridgePoints, WORLD_W } from "./terrain.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;

// dayPhase 0..1: 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight.
export function skyPalette(dayPhase) {
  const sun = Math.sin(dayPhase * Math.PI * 2); // 1 at noon, -1 at midnight
  const dusk = Math.max(0, 1 - Math.abs(sun) * 2.6);
  const darkness = Math.max(0, Math.min(1, (0.25 - sun) * 0.95));
  function mix(a, b, t) {
    return a.map((v, i) => Math.round(v + (b[i] - v) * t));
  }
  const top = mix(mix([38, 62, 140], [7, 10, 38], darkness), [64, 38, 96], dusk * 0.55);
  const mid = mix(mix([96, 140, 205], [18, 22, 64], darkness), [196, 96, 110], dusk * 0.6);
  const low = mix(mix([188, 216, 235], [44, 40, 92], darkness), [255, 158, 96], dusk * 0.75);
  const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  return { top: css(top), mid: css(mid), low: css(low), darkness, dusk, sun };
}

export function buildStars(seed) {
  const rng = makeRng(seed * 31 + 7);
  const stars = [];
  for (let i = 0; i < 340; i++) {
    stars.push({ x: rng(), y: Math.pow(rng(), 1.5) * 0.72, r: 0.6 + rng() * 1.9, tw: rng() * 6.28 });
  }
  return stars;
}

function drawStars(ctx, stars, camX, time, darkness) {
  const alpha = 0.25 + darkness * 0.75;
  for (const s of stars) {
    const x = ((s.x * 2200 - camX * 0.06) % 1400 + 1400) % 1400 - 60;
    const y = s.y * VIEW_H;
    const tw = 0.65 + Math.sin(time * 2.2 + s.tw) * 0.35;
    ctx.fillStyle = `rgba(240,246,255,${alpha * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The ringed giant that owns this sky, plus its two small moons.
function drawRingedGiant(ctx, camX, time, palette) {
  const cx = 792 - camX * 0.045;
  const cy = 228;
  const R = 130;
  // Halo.
  const halo = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.5);
  halo.addColorStop(0, "rgba(255,214,170,0.28)");
  halo.addColorStop(1, "rgba(255,214,170,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  // Back half of the rings.
  ringBand(ctx, R, Math.PI, Math.PI * 2);
  // Banded sphere.
  const sphere = ctx.createRadialGradient(-R * 0.42, -R * 0.45, R * 0.15, 0, 0, R * 1.12);
  sphere.addColorStop(0, "#ffe9c9");
  sphere.addColorStop(0.38, "#f2b98a");
  sphere.addColorStop(0.68, "#c97e6d");
  sphere.addColorStop(1, "#6e4468");
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.clip();
  const bands = [
    [-0.78, 0.16, "rgba(255,240,214,0.5)"],
    [-0.52, 0.2, "rgba(190,110,96,0.45)"],
    [-0.24, 0.15, "rgba(255,226,188,0.55)"],
    [0.02, 0.22, "rgba(214,132,104,0.5)"],
    [0.32, 0.14, "rgba(255,238,210,0.45)"],
    [0.58, 0.2, "rgba(160,96,104,0.45)"],
    [0.84, 0.16, "rgba(120,78,104,0.5)"],
  ];
  for (const [off, h, colour] of bands) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(0, off * R, R * 1.05, h * R, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The great pale storm eye.
  ctx.fillStyle = "rgba(255,244,224,0.75)";
  ctx.beginPath();
  ctx.ellipse(R * 0.34, R * 0.18, R * 0.3, R * 0.15, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(214,132,104,0.55)";
  ctx.beginPath();
  ctx.ellipse(R * 0.34, R * 0.18, R * 0.19, R * 0.09, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Night terminator creeping in from the lower right.
  const shade = ctx.createLinearGradient(-R, -R, R * 1.1, R * 1.1);
  shade.addColorStop(0.45, "rgba(20,16,60,0)");
  shade.addColorStop(1, `rgba(20,16,60,${0.42 + palette.darkness * 0.3})`);
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();
  // Front half of the rings, over the sphere.
  ringBand(ctx, R, 0, Math.PI);
  ctx.restore();

  // Two companion moons.
  moon(ctx, 148 - camX * 0.03, 302, 31, "#e8e4f2", "#9a92b8", time);
  moon(ctx, 1180 - camX * 0.025, 442, 19, "#f2e2c8", "#b89a78", time + 2);
}

function ringBand(ctx, R, start, end) {
  const rings = [
    [1.34, 0.16, "rgba(255,226,190,0.5)"],
    [1.56, 0.11, "rgba(240,196,168,0.75)"],
    [1.74, 0.2, "rgba(255,238,214,0.9)"],
    [1.98, 0.09, "rgba(214,178,168,0.55)"],
    [2.14, 0.13, "rgba(255,232,204,0.35)"],
  ];
  for (const [scale, width, colour] of rings) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * R;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * scale, R * scale * 0.3, 0, start, end);
    ctx.stroke();
  }
}

function moon(ctx, x, y, r, light, dark, time) {
  const grad = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.1);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(90,84,120,0.35)";
  for (const [dx, dy, cr] of [[-0.3, 0.1, 0.22], [0.25, -0.28, 0.16], [0.1, 0.42, 0.13]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.arc(x, y, r * (1.25 + Math.sin(time * 0.8) * 0.03), 0, Math.PI * 2);
  ctx.fill();
}

const FAR_RIDGE = ridgePoints(4242, 520, 120, 260);
const NEAR_RIDGE = ridgePoints(9871, 592, 84, 190);

function drawRidge(ctx, pts, camX, parallax, colour, snowColour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-40, VIEW_H);
  for (const p of pts) {
    ctx.lineTo(p.x - camX * parallax, p.y);
  }
  ctx.lineTo(VIEW_W + 40, VIEW_H);
  ctx.closePath();
  ctx.fill();
  if (snowColour) {
    ctx.fillStyle = snowColour;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      if (p.y < pts[i - 1].y && p.y < pts[i + 1].y) {
        const x = p.x - camX * parallax;
        if (x < -80 || x > VIEW_W + 80) continue;
        ctx.beginPath();
        ctx.moveTo(x - 34, p.y + 30);
        ctx.lineTo(x, p.y + 2);
        ctx.lineTo(x + 34, p.y + 30);
        ctx.lineTo(x + 12, p.y + 20);
        ctx.lineTo(x, p.y + 30);
        ctx.lineTo(x - 14, p.y + 19);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

export function drawSky(ctx, state) {
  const palette = skyPalette(state.dayPhase);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, palette.top);
  grad.addColorStop(0.52, palette.mid);
  grad.addColorStop(0.82, palette.low);
  grad.addColorStop(1, palette.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx, state.stars, state.camX, state.time, palette.darkness);
  drawRingedGiant(ctx, state.camX, state.time, palette);
  const far = palette.darkness > 0.5 ? "#232052" : "#5d5a96";
  const near = palette.darkness > 0.5 ? "#2e2860" : "#4a4478";
  drawRidge(ctx, FAR_RIDGE, state.camX, 0.18, far, "rgba(240,244,255,0.5)");
  drawRidge(ctx, NEAR_RIDGE, state.camX, 0.38, near, null);
  return palette;
}

export function drawGround(ctx, state, palette) {
  const camX = state.camX;
  const grad = ctx.createLinearGradient(0, 500, 0, VIEW_H);
  if (palette.darkness > 0.55) {
    grad.addColorStop(0, "#4a3f6e");
    grad.addColorStop(0.25, "#372e58");
    grad.addColorStop(1, "#1c1838");
  } else if (palette.dusk > 0.4) {
    grad.addColorStop(0, "#c98a68");
    grad.addColorStop(0.3, "#96604e");
    grad.addColorStop(1, "#4c2f42");
  } else {
    grad.addColorStop(0, "#b7a6c9");
    grad.addColorStop(0.28, "#8d7aa8");
    grad.addColorStop(1, "#463a66");
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-20, VIEW_H);
  for (let sx = -20; sx <= VIEW_W + 20; sx += 16) {
    ctx.lineTo(sx, heightAt(camX + sx));
  }
  ctx.lineTo(VIEW_W + 20, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // A bright rim along the surface line so the driveable edge reads.
  ctx.strokeStyle = palette.dusk > 0.4 ? "rgba(255,206,150,0.95)" : "rgba(240,238,255,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let sx = -20; sx <= VIEW_W + 20; sx += 16) {
    const y = heightAt(camX + sx);
    if (sx === -20) ctx.moveTo(sx, y);
    else ctx.lineTo(sx, y);
  }
  ctx.stroke();

  // Strata bands under the surface.
  ctx.strokeStyle = "rgba(24,18,52,0.28)";
  ctx.lineWidth = 7;
  for (const depth of [44, 92, 148]) {
    ctx.beginPath();
    for (let sx = -20; sx <= VIEW_W + 20; sx += 32) {
      const y = heightAt(camX + sx) + depth + Math.sin((camX + sx) * 0.004 + depth) * 6;
      if (sx === -20) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();
  }

  drawScatter(ctx, state);
}

function drawScatter(ctx, state) {
  const camX = state.camX;
  const { rocks, boulders, tufts, craters } = state.scatter;
  for (const c of craters) {
    const x = c.x - camX;
    if (x < -220 || x > VIEW_W + 220) continue;
    const y = heightAt(c.x);
    ctx.fillStyle = "rgba(26,20,56,0.3)";
    ctx.beginPath();
    ctx.ellipse(x, y + 7, c.w / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(240,238,255,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, c.w / 2, 10, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  for (const b of boulders) {
    const x = b.x - camX;
    if (x < -120 || x > VIEW_W + 120) continue;
    const y = heightAt(b.x);
    ctx.save();
    ctx.translate(x, y + 3);
    ctx.rotate(b.lean);
    const grad = ctx.createLinearGradient(0, -b.h, 0, 4);
    grad.addColorStop(0, b.tone > 0.5 ? "#8d84b0" : "#7a6f9c");
    grad.addColorStop(1, "#443a66");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-b.w / 2, 2);
    ctx.lineTo(-b.w * 0.28, -b.h);
    ctx.lineTo(b.w * 0.18, -b.h * 0.86);
    ctx.lineTo(b.w / 2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(-b.w * 0.28, -b.h);
    ctx.lineTo(b.w * 0.18, -b.h * 0.86);
    ctx.lineTo(b.w * 0.05, -b.h * 0.4);
    ctx.lineTo(-b.w * 0.3, -b.h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const r of rocks) {
    const x = r.x - camX;
    if (x < -30 || x > VIEW_W + 30) continue;
    const y = heightAt(r.x);
    ctx.fillStyle = r.tone > 0.6 ? "rgba(232,226,248,0.75)" : "rgba(52,42,88,0.65)";
    ctx.beginPath();
    ctx.ellipse(x, y - r.r * (1 - r.buried) + 2, r.r, r.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(125,240,205,0.55)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (const t of tufts) {
    const x = t.x - camX;
    if (x < -30 || x > VIEW_W + 30) continue;
    const y = heightAt(t.x);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3, y + 1);
      ctx.quadraticCurveTo(x + i * 5 + t.lean * 6, y - t.h * 0.6, x + i * 7 + t.lean * 12, y - t.h);
      ctx.stroke();
    }
  }
}

// Dust storm: layered streaks and a warm haze that swallows the distance.
export function drawStorm(ctx, state) {
  const level = state.stormLevel;
  if (level <= 0.02) return;
  ctx.fillStyle = `rgba(196,128,84,${level * 0.34})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = makeRng(555);
  ctx.lineCap = "round";
  for (let i = 0; i < 150; i++) {
    const speed = 620 + rng() * 620;
    const span = VIEW_W + 320;
    const x = ((rng() * span - state.time * speed) % span + span) % span - 160;
    const y = rng() * VIEW_H;
    const len = 42 + rng() * 130;
    ctx.strokeStyle = `rgba(255,214,170,${level * (0.14 + rng() * 0.3)})`;
    ctx.lineWidth = 1.4 + rng() * 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - len * 0.14);
    ctx.stroke();
  }
  const grad = ctx.createLinearGradient(0, VIEW_H * 0.45, 0, VIEW_H);
  grad.addColorStop(0, "rgba(160,96,62,0)");
  grad.addColorStop(1, `rgba(160,96,62,${level * 0.42})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawParticles(ctx, particles, camX) {
  for (const p of particles) {
    const x = p.x - camX;
    if (x < -40 || x > VIEW_W + 40) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScanBeam(ctx, state) {
  if (!state.beam) return;
  const { x1, y1, x2, y2, progress } = state.beam;
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, "rgba(125,240,220,0.95)");
  grad.addColorStop(1, "rgba(125,240,220,0.25)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -state.time * 90;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Reticle and progress ring at the target.
  ctx.strokeStyle = "rgba(190,255,240,0.95)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x2, y2, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#37e0b0";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x2, y2, 26, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  for (const [dx, dy] of [[-38, 0], [38, 0], [0, -38], [0, 38]]) {
    ctx.beginPath();
    ctx.moveTo(x2 + dx * 0.78, y2 + dy * 0.78);
    ctx.lineTo(x2 + dx, y2 + dy);
    ctx.stroke();
  }
}

export { WORLD_W };
