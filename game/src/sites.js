// sites.js — every place worth driving to on the Hollow Moon, and how each
// one looks. Sampling a site writes a named entry into the discovery log.

import { heightAt } from "./terrain.js";

export const LANDER_X = 430;
export const SAMPLE_GOAL = 5;

export const SITES = [
  { id: "crystal-a", kind: "crystal", x: 1020, name: "Singing Crystal Cluster",
    log: "Singing crystals hum in B-flat when drilled.", sample: "Resonant crystal shard" },
  { id: "ruins-a", kind: "ruins", x: 1560, name: "Gate of the Hollow Kings",
    log: "Ruined gate. Glyphs count down from nine moons.", sample: "Carved glyph tablet" },
  { id: "geyser", kind: "geyser", x: 2240, name: "Old Faithless Geyser",
    log: "Geyser water tastes of iron and old rain.", sample: "Mineral vent crust" },
  { id: "probe", kind: "probe", x: 2860, name: "Wreck of Probe Tern-3",
    log: "Tern-3 still blinks. Its last photo: a ringed giant.", sample: "Probe memory core" },
  { id: "cave", kind: "cave", x: 3420, name: "Mouth of the Listening Cave",
    log: "The cave echoes back one second late.", sample: "Echo-bat guano crystal" },
  { id: "crystal-b", kind: "crystal", x: 4120, name: "Violet Crystal Choir",
    log: "Violet crystals chime when the dust storm passes.", sample: "Violet choir crystal" },
  { id: "ruins-b", kind: "ruins", x: 4720, name: "Sunken Observatory",
    log: "A buried telescope still points at the ringed giant.", sample: "Star-chart bronze disc" },
  { id: "geyser-b", kind: "geyser", x: 5150, name: "Little Sister Geyser",
    log: "A shy geyser. It sprays only when unwatched.", sample: "Warm silica pearl" },
];

export const STATIONS = [
  { x: 1880, name: "Charge Pylon East" },
  { x: 3720, name: "Charge Pylon Far" },
];

export function nearestSite(x, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const site of SITES) {
    const d = Math.abs(site.x - x);
    if (d < bestD) { best = site; bestD = d; }
  }
  return best;
}

function shadow(ctx, x, y, w) {
  ctx.fillStyle = "rgba(10,8,28,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, w, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLander(ctx, camX, time, ready) {
  const x = LANDER_X - camX;
  const y = heightAt(LANDER_X);
  shadow(ctx, x, y, 120);
  // Legs and footpads.
  ctx.strokeStyle = "#8d93b8";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 34, y - 92);
    ctx.lineTo(x + s * 86, y - 6);
    ctx.stroke();
    ctx.fillStyle = "#c8cdea";
    ctx.beginPath();
    ctx.ellipse(x + s * 92, y - 3, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hull: a fat teardrop capsule with a warm window.
  const hull = ctx.createLinearGradient(x, y - 230, x, y - 70);
  hull.addColorStop(0, "#f4f6ff");
  hull.addColorStop(0.55, "#b9c2e8");
  hull.addColorStop(1, "#6f79ad");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(x, y - 238);
  ctx.bezierCurveTo(x + 62, y - 205, x + 76, y - 140, x + 58, y - 88);
  ctx.lineTo(x - 58, y - 88);
  ctx.bezierCurveTo(x - 76, y - 140, x - 62, y - 205, x, y - 238);
  ctx.fill();
  ctx.fillStyle = "#ff8a4c";
  ctx.fillRect(x - 58, y - 112, 116, 13);
  ctx.fillStyle = "#16204a";
  ctx.beginPath();
  ctx.arc(x, y - 178, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ready ? "#8ff5d2" : "#ffd98a";
  ctx.beginPath();
  ctx.arc(x, y - 178, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(x - 7, y - 186, 7, 4, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // Mast, dish and a blinking beacon.
  ctx.strokeStyle = "#dfe5ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 238);
  ctx.lineTo(x, y - 272);
  ctx.stroke();
  ctx.fillStyle = "#e8ecff";
  ctx.beginPath();
  ctx.ellipse(x + 26, y - 252, 22, 9, -0.7, 0, Math.PI * 2);
  ctx.fill();
  const blink = (Math.sin(time * 3.2) + 1) / 2;
  ctx.fillStyle = `rgba(255,92,92,${0.35 + blink * 0.65})`;
  ctx.beginPath();
  ctx.arc(x, y - 276, 5 + blink * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,92,92,0.16)";
  ctx.beginPath();
  ctx.arc(x, y - 276, 16 + blink * 10, 0, Math.PI * 2);
  ctx.fill();
  // Ramp down to the regolith.
  ctx.fillStyle = "#59628f";
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 92);
  ctx.lineTo(x + 128, y - 2);
  ctx.lineTo(x + 104, y - 2);
  ctx.lineTo(x + 8, y - 92);
  ctx.closePath();
  ctx.fill();
  label(ctx, x, y - 300, "LANDER  ·  HOME");
}

function label(ctx, x, y, text) {
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = "rgba(8,12,36,0.62)";
  roundRect(ctx, x - w / 2, y - 15, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = "#eaf0ff";
  ctx.fillText(text, x, y + 2);
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCrystal(ctx, x, y, time, done, violet) {
  shadow(ctx, x, y, 74);
  const glow = ctx.createRadialGradient(x, y - 70, 6, x, y - 70, 150);
  glow.addColorStop(0, violet ? "rgba(196,120,255,0.4)" : "rgba(90,240,220,0.38)");
  glow.addColorStop(1, "rgba(90,240,220,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 70, 150, 0, Math.PI * 2);
  ctx.fill();
  const shards = [
    { dx: -46, h: 92, w: 24, lean: -0.32 },
    { dx: -16, h: 150, w: 32, lean: -0.1 },
    { dx: 20, h: 118, w: 27, lean: 0.16 },
    { dx: 52, h: 70, w: 20, lean: 0.42 },
    { dx: 2, h: 66, w: 18, lean: 0.02 },
  ];
  for (const s of shards) {
    const tipX = x + s.dx + Math.sin(s.lean) * s.h;
    const tipY = y - Math.cos(s.lean) * s.h;
    const grad = ctx.createLinearGradient(x + s.dx, y, tipX, tipY);
    if (violet) {
      grad.addColorStop(0, "#5b2a9e");
      grad.addColorStop(0.6, "#a55eea");
      grad.addColorStop(1, "#e9c8ff");
    } else {
      grad.addColorStop(0, "#0d6e6e");
      grad.addColorStop(0.6, "#22c9b8");
      grad.addColorStop(1, "#c8fff4");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + s.dx - s.w / 2, y);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(x + s.dx + s.w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + s.dx, y - 4);
    ctx.lineTo(tipX, tipY + 8);
    ctx.stroke();
  }
  if (!done) sparkle(ctx, x, y - 120, time);
}

function sparkle(ctx, x, y, time) {
  for (let i = 0; i < 5; i++) {
    const a = time * 1.4 + i * 1.256;
    const px = x + Math.cos(a) * 58;
    const py = y + Math.sin(a * 1.7) * 42;
    const r = 3 + Math.sin(time * 4 + i * 2.1) * 1.6;
    ctx.fillStyle = "rgba(255,255,230,0.9)";
    ctx.beginPath();
    ctx.moveTo(px, py - r * 2.2);
    ctx.lineTo(px + r, py);
    ctx.lineTo(px, py + r * 2.2);
    ctx.lineTo(px - r, py);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRuins(ctx, x, y, time, done) {
  shadow(ctx, x, y, 130);
  const stone = ctx.createLinearGradient(x, y - 210, x, y);
  stone.addColorStop(0, "#a79bc4");
  stone.addColorStop(1, "#574e78");
  ctx.fillStyle = stone;
  // Two standing pillars, one fallen, and a lintel that slipped.
  for (const p of [{ dx: -92, h: 196 }, { dx: 88, h: 168 }]) {
    ctx.fillRect(x + p.dx - 21, y - p.h, 42, p.h);
    ctx.fillRect(x + p.dx - 30, y - p.h - 16, 60, 18);
    ctx.fillRect(x + p.dx - 30, y - 14, 60, 14);
    ctx.fillStyle = "rgba(30,24,60,0.35)";
    for (let i = 1; i < 5; i++) ctx.fillRect(x + p.dx - 21, y - (p.h / 5) * i, 42, 3);
    ctx.fillStyle = stone;
  }
  ctx.save();
  ctx.translate(x - 4, y - 208);
  ctx.rotate(-0.045);
  ctx.fillRect(-128, -20, 256, 34);
  ctx.restore();
  ctx.save();
  ctx.translate(x + 18, y - 16);
  ctx.rotate(0.1);
  ctx.fillRect(-70, -15, 140, 30);
  ctx.restore();
  // Glowing glyphs down the left pillar.
  ctx.fillStyle = done ? "rgba(140,255,220,0.95)" : "rgba(255,205,110,0.95)";
  ctx.font = "700 17px Georgia, serif";
  ctx.textAlign = "center";
  const glyphs = ["◈", "☾", "✦", "◎", "☽"];
  glyphs.forEach((g, i) => {
    const pulse = 0.65 + Math.sin(time * 2 + i * 1.3) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillText(g, x - 92, y - 160 + i * 34);
  });
  ctx.globalAlpha = 1;
  // Broken steps up to the gate.
  ctx.fillStyle = "#6d6392";
  ctx.fillRect(x - 78, y - 12, 156, 12);
  ctx.fillRect(x - 58, y - 24, 116, 12);
}

function drawGeyser(ctx, x, y, time, done) {
  shadow(ctx, x, y, 96);
  // Mineral cone with banded terraces.
  const cone = ctx.createLinearGradient(x, y - 90, x, y);
  cone.addColorStop(0, "#e8d9b8");
  cone.addColorStop(0.6, "#b08d63");
  cone.addColorStop(1, "#6e5138");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 104, y);
  ctx.quadraticCurveTo(x - 40, y - 78, x - 18, y - 86);
  ctx.lineTo(x + 20, y - 86);
  ctx.quadraticCurveTo(x + 46, y - 70, x + 104, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.4)";
  ctx.lineWidth = 3;
  for (const t of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    ctx.ellipse(x, y - 86 * (1 - t) - 6, 30 + t * 62, 7 + t * 5, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.fillStyle = "#3d2c1c";
  ctx.beginPath();
  ctx.ellipse(x, y - 87, 21, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // The plume breathes on a slow cycle; droplets fall back as spray.
  const cycle = (Math.sin(time * 0.55) + 1) / 2;
  const plumeH = 90 + cycle * 190;
  const grad = ctx.createLinearGradient(x, y - 86, x, y - 86 - plumeH);
  grad.addColorStop(0, "rgba(220,245,255,0.85)");
  grad.addColorStop(1, "rgba(220,245,255,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 86);
  ctx.quadraticCurveTo(x - 30 - cycle * 22, y - 86 - plumeH * 0.6, x, y - 86 - plumeH);
  ctx.quadraticCurveTo(x + 30 + cycle * 22, y - 86 - plumeH * 0.6, x + 13, y - 86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(235,250,255,0.9)";
  for (let i = 0; i < 26; i++) {
    const ph = ((time * 0.7 + i / 26) % 1);
    const px = x + Math.sin(i * 12.9898) * (14 + ph * 66);
    const py = y - 86 - plumeH * Math.sin(ph * Math.PI * 0.62);
    ctx.beginPath();
    ctx.arc(px, py, 2.4 - ph, 0, Math.PI * 2);
    ctx.fill();
  }
  // Steam pool at the base.
  ctx.fillStyle = "rgba(150,220,235,0.5)";
  ctx.beginPath();
  ctx.ellipse(x + 74, y - 3, 52, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (done) sparkle(ctx, x, y - 120, time);
}

function drawProbe(ctx, x, y, time, done) {
  shadow(ctx, x, y, 104);
  ctx.save();
  ctx.translate(x, y - 34);
  ctx.rotate(-0.32);
  // Crushed bus body.
  const body = ctx.createLinearGradient(0, -44, 0, 30);
  body.addColorStop(0, "#d7dbe8");
  body.addColorStop(1, "#7c84a3");
  ctx.fillStyle = body;
  roundRect(ctx, -58, -42, 116, 72, 14);
  ctx.fill();
  ctx.fillStyle = "#ff8a4c";
  ctx.fillRect(-58, -8, 116, 12);
  ctx.fillStyle = "#232c52";
  roundRect(ctx, -40, -32, 46, 20, 6);
  ctx.fill();
  ctx.fillStyle = done ? "#8ff5d2" : "#ffd98a";
  ctx.beginPath();
  ctx.arc(-17, -22, 6, 0, Math.PI * 2);
  ctx.fill();
  // Bent solar wing, half buried.
  ctx.save();
  ctx.translate(52, -6);
  ctx.rotate(0.5);
  ctx.fillStyle = "#27407e";
  ctx.fillRect(0, -5, 118, 44);
  ctx.strokeStyle = "rgba(150,190,255,0.55)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 19, -5);
    ctx.lineTo(i * 19, 39);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 17);
  ctx.lineTo(118, 17);
  ctx.stroke();
  ctx.restore();
  // Snapped mast with the dish face-down in the dust.
  ctx.strokeStyle = "#aab2cc";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, -42);
  ctx.lineTo(-72, -96);
  ctx.stroke();
  ctx.fillStyle = "#e8ecff";
  ctx.beginPath();
  ctx.ellipse(-84, -104, 34, 13, -0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const blink = (Math.sin(time * 2.4) + 1) / 2;
  ctx.fillStyle = `rgba(255,120,90,${0.3 + blink * 0.7})`;
  ctx.beginPath();
  ctx.arc(x - 44, y - 92, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCave(ctx, x, y, time, done) {
  shadow(ctx, x, y, 140);
  // A shoulder of dark rock with a tall mouth.
  const rock = ctx.createLinearGradient(x, y - 250, x, y);
  rock.addColorStop(0, "#5d5480");
  rock.addColorStop(1, "#2c2748");
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(x - 168, y);
  ctx.quadraticCurveTo(x - 150, y - 190, x - 52, y - 238);
  ctx.quadraticCurveTo(x + 70, y - 262, x + 138, y - 176);
  ctx.quadraticCurveTo(x + 172, y - 90, x + 168, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(x - 120, y - 60);
  ctx.quadraticCurveTo(x - 96, y - 190, x - 30, y - 224);
  ctx.quadraticCurveTo(x - 70, y - 130, x - 66, y - 40);
  ctx.closePath();
  ctx.fill();
  // The mouth itself, with a teal glow breathing deep inside.
  const mouth = ctx.createRadialGradient(x + 6, y - 70, 8, x + 6, y - 80, 130);
  mouth.addColorStop(0, done ? "rgba(90,240,210,0.55)" : "rgba(70,160,200,0.4)");
  mouth.addColorStop(0.45, "#101736");
  mouth.addColorStop(1, "#05071a");
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.moveTo(x - 58, y);
  ctx.quadraticCurveTo(x - 62, y - 150, x + 2, y - 186);
  ctx.quadraticCurveTo(x + 66, y - 150, x + 62, y);
  ctx.closePath();
  ctx.fill();
  // Stalactite teeth and two glow-worm eyes of light.
  ctx.fillStyle = "#1c1a38";
  for (const t of [-38, -12, 16, 42]) {
    ctx.beginPath();
    ctx.moveTo(x + t - 8, y - 168 + Math.abs(t) * 0.5);
    ctx.lineTo(x + t, y - 128 + Math.abs(t) * 0.4);
    ctx.lineTo(x + t + 8, y - 168 + Math.abs(t) * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  const breathe = 0.6 + Math.sin(time * 1.6) * 0.4;
  ctx.fillStyle = `rgba(140,255,225,${breathe})`;
  for (const dx of [-16, 22]) {
    ctx.beginPath();
    ctx.arc(x + dx, y - 58, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSite(ctx, site, camX, time, done, near) {
  const x = site.x - camX;
  if (x < -320 || x > 1600) return;
  const y = heightAt(site.x);
  if (site.kind === "crystal") drawCrystal(ctx, x, y, time, done, site.id.endsWith("-b"));
  else if (site.kind === "ruins") drawRuins(ctx, x, y, time, done);
  else if (site.kind === "geyser") drawGeyser(ctx, x, y, time, done);
  else if (site.kind === "probe") drawProbe(ctx, x, y, time, done);
  else if (site.kind === "cave") drawCave(ctx, x, y, time, done);
  if (near || done) {
    label(ctx, x, y - (site.kind === "cave" ? 292 : 248), (done ? "✓ " : "◆ ") + site.name.toUpperCase());
  }
}

export function drawStation(ctx, station, camX, time, active) {
  const x = station.x - camX;
  if (x < -220 || x > 1500) return;
  const y = heightAt(station.x);
  shadow(ctx, x, y, 62);
  ctx.strokeStyle = "#9aa4c8";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 128);
  ctx.stroke();
  // Solar sail tilted at the ringed giant.
  ctx.save();
  ctx.translate(x, y - 128);
  ctx.rotate(-0.42);
  ctx.fillStyle = "#27407e";
  roundRect(ctx, -62, -30, 124, 52, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(150,190,255,0.6)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-62 + i * 20, -30);
    ctx.lineTo(-62 + i * 20, 22);
    ctx.stroke();
  }
  ctx.restore();
  const pulse = 0.55 + Math.sin(time * 3) * 0.45;
  ctx.fillStyle = active ? `rgba(140,255,210,${pulse})` : "rgba(255,217,138,0.9)";
  ctx.beginPath();
  ctx.arc(x, y - 76, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(140,255,210,0.15)";
  ctx.beginPath();
  ctx.arc(x, y - 76, 24 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, x, y - 196, "⚡ CHARGE PYLON");
}
