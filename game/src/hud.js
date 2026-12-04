// hud.js — the rover's instrument glass: resources, mission, discovery log
// and a strip map of the whole traverse. Drawn on canvas so screenshots
// carry the full interface exactly as the player sees it.

import { roundRect, SITES, STATIONS, LANDER_X, SAMPLE_GOAL } from "./sites.js";
import { WORLD_W } from "./terrain.js";
import { VIEW_W, VIEW_H } from "./render.js";

const FONT = "'Segoe UI', system-ui, Arial, sans-serif";

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(7,11,34,${alpha ?? 0.72})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(150,190,255,0.35)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function resourceBar(ctx, x, y, w, label, value, colour, warn) {
  ctx.textAlign = "left";
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = "rgba(220,232,255,0.92)";
  ctx.fillText(label, x, y);
  ctx.textAlign = "right";
  ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = warn ? "#ff9a7a" : "#ffffff";
  ctx.fillText(String(Math.max(0, Math.round(value))), x + w, y + 1);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x, y + 7, w, 11, 6);
  ctx.fill();
  const fill = Math.max(0, Math.min(1, value / 100));
  if (fill > 0.01) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, colour[0]);
    grad.addColorStop(1, colour[1]);
    ctx.fillStyle = warn ? "#ff7a5c" : grad;
    roundRect(ctx, x, y + 7, Math.max(11, w * fill), 11, 6);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  drawResources(ctx, state);
  drawMission(ctx, state);
  drawDiscoveryLog(ctx, state);
  drawStripMap(ctx, state);
  drawPrompt(ctx, state);
  if (state.banner) drawBanner(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  if (state.mode === "won" || state.mode === "lost") drawEndCard(ctx, state);
}

function drawResources(ctx, state) {
  panel(ctx, 18, 16, 292, 148);
  ctx.textAlign = "left";
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = "#8ff5d2";
  ctx.fillText("ROVER  ·  HOLLOW MOON", 34, 42);
  resourceBar(ctx, 34, 68, 260, "⚡ BATTERY", state.battery, ["#ffb84c", "#ffe29a"], state.battery < 26);
  resourceBar(ctx, 34, 104, 260, "◍ OXYGEN", state.oxygen, ["#4cc9f0", "#b8f1ff"], state.oxygen < 26);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = "rgba(220,232,255,0.9)";
  ctx.textAlign = "left";
  ctx.fillText("◆ SAMPLES", 34, 152);
  ctx.textAlign = "right";
  ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = "#37e0b0";
  ctx.fillText(`${state.samples} / ${SAMPLE_GOAL}`, 294, 153);
}

function drawMission(ctx, state) {
  const text = state.missionText;
  ctx.font = `800 19px ${FONT}`;
  const w = Math.min(620, ctx.measureText(text).width + 52);
  const x = (VIEW_W - w) / 2;
  panel(ctx, x, 16, w, 52, 0.66);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, VIEW_W / 2, 49);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = "rgba(220,232,255,0.85)";
  ctx.fillText(state.missionSub, VIEW_W / 2, 86);
}

function drawDiscoveryLog(ctx, state) {
  const w = 348;
  const x = VIEW_W - w - 18;
  const entries = state.log.slice(-4);
  const h = 64 + Math.max(1, entries.length) * 52;
  panel(ctx, x, 16, w, h);
  ctx.textAlign = "left";
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = "#ffd98a";
  ctx.fillText("✦ DISCOVERY LOG", x + 18, 42);
  ctx.textAlign = "right";
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = "rgba(220,232,255,0.85)";
  ctx.fillText(`${state.log.length} found`, x + w - 18, 42);
  if (entries.length === 0) {
    ctx.textAlign = "left";
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = "rgba(220,232,255,0.75)";
    ctx.fillText("Drive east. Scan a glowing site with E.", x + 18, 74);
    return;
  }
  entries.forEach((entry, i) => {
    const y = 66 + i * 52;
    ctx.fillStyle = "rgba(55,224,176,0.16)";
    roundRect(ctx, x + 12, y - 18, w - 24, 46, 9);
    ctx.fill();
    ctx.textAlign = "left";
    ctx.font = `800 14.5px ${FONT}`;
    ctx.fillStyle = "#a8ffe4";
    ctx.fillText(`✓ ${entry.name}`, x + 22, y);
    ctx.font = `600 12.5px ${FONT}`;
    ctx.fillStyle = "rgba(232,240,255,0.88)";
    ctx.fillText(entry.note, x + 22, y + 18);
  });
}

function drawStripMap(ctx, state) {
  const x = 18;
  const y = VIEW_H - 58;
  const w = VIEW_W - 36;
  panel(ctx, x, y, w, 42, 0.62);
  const toX = (wx) => x + 26 + (wx / WORLD_W) * (w - 52);
  ctx.strokeStyle = "rgba(180,205,255,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toX(0), y + 24);
  ctx.lineTo(toX(WORLD_W), y + 24);
  ctx.stroke();
  // Lander home.
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.moveTo(toX(LANDER_X), y + 10);
  ctx.lineTo(toX(LANDER_X) + 8, y + 28);
  ctx.lineTo(toX(LANDER_X) - 8, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,233,190,0.95)";
  ctx.fillText("HOME", toX(LANDER_X), y + 39);
  for (const st of STATIONS) {
    ctx.fillStyle = "#ffe29a";
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText("⚡", toX(st.x), y + 29);
  }
  for (const site of SITES) {
    const done = state.found.has(site.id);
    ctx.fillStyle = done ? "#37e0b0" : "rgba(200,220,255,0.85)";
    ctx.beginPath();
    const mx = toX(site.x);
    ctx.moveTo(mx, y + 15);
    ctx.lineTo(mx + 6, y + 24);
    ctx.lineTo(mx, y + 33);
    ctx.lineTo(mx - 6, y + 24);
    ctx.closePath();
    ctx.fill();
  }
  // The rover itself, with a soft pulse.
  const rx = toX(state.rover.x);
  const pulse = 9 + Math.sin(state.time * 4) * 2.5;
  ctx.fillStyle = "rgba(125,240,220,0.25)";
  ctx.beginPath();
  ctx.arc(rx, y + 24, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(rx, y + 24, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#37e0b0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rx, y + 24, 5.5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPrompt(ctx, state) {
  if (!state.prompt || state.mode !== "play") return;
  ctx.font = `800 18px ${FONT}`;
  const w = ctx.measureText(state.prompt).width + 48;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - 128;
  panel(ctx, x, y, w, 46, 0.78);
  ctx.textAlign = "center";
  ctx.fillStyle = "#a8ffe4";
  ctx.fillText(state.prompt, VIEW_W / 2, y + 30);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  const alpha = Math.max(0, Math.min(1, b.life / 0.6, (b.maxLife - b.life) / 0.4 + 0.2));
  ctx.globalAlpha = alpha;
  let fontSize = 27;
  ctx.font = `800 ${fontSize}px ${FONT}`;
  while (ctx.measureText(b.text).width > 540 && fontSize > 17) {
    fontSize -= 1;
    ctx.font = `800 ${fontSize}px ${FONT}`;
  }
  const w = ctx.measureText(b.text).width + 64;
  const x = (VIEW_W - w) / 2;
  const y = 118;
  ctx.fillStyle = b.danger ? "rgba(84,26,30,0.85)" : "rgba(10,44,52,0.85)";
  roundRect(ctx, x, y, w, 58, 16);
  ctx.fill();
  ctx.strokeStyle = b.danger ? "rgba(255,150,120,0.8)" : "rgba(125,240,220,0.8)";
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, 58, 16);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(b.text, VIEW_W / 2, y + 38);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(5,8,28,0.42)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 760;
  const x = (VIEW_W - w) / 2;
  const y = 196;
  panel(ctx, x, y, w, 348, 0.88);
  ctx.textAlign = "center";
  ctx.font = `800 54px ${FONT}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("ROVER OF THE", VIEW_W / 2, y + 76);
  ctx.fillStyle = "#8ff5d2";
  ctx.fillText("HOLLOW MOON", VIEW_W / 2, y + 134);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = "rgba(232,240,255,0.94)";
  ctx.fillText("Sample 5 strange sites. Mind your battery, oxygen and the dust storms.", VIEW_W / 2, y + 178);
  ctx.fillText("Then bring every sample home to the lander.", VIEW_W / 2, y + 206);
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = "#ffd98a";
  ctx.fillText("A / D or ← →  drive      W / ↑ / Space  hop-thrust", VIEW_W / 2, y + 254);
  ctx.fillText("Hold E or mouse  scan + drill      Mouse aims the scan beam", VIEW_W / 2, y + 284);
  ctx.font = `800 22px ${FONT}`;
  const blink = 0.65 + Math.sin(state.time * 3.4) * 0.35;
  ctx.fillStyle = `rgba(168,255,228,${blink})`;
  ctx.fillText("Press Enter or click to roll out", VIEW_W / 2, y + 328);
}

function drawEndCard(ctx, state) {
  ctx.fillStyle = "rgba(5,8,28,0.5)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 700;
  const x = (VIEW_W - w) / 2;
  const y = 226;
  panel(ctx, x, y, w, 300, 0.92);
  ctx.textAlign = "center";
  const won = state.mode === "won";
  ctx.font = `800 46px ${FONT}`;
  ctx.fillStyle = won ? "#8ff5d2" : "#ff9a7a";
  ctx.fillText(won ? "SAMPLES DELIVERED!" : "ROVER SILENT", VIEW_W / 2, y + 78);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = "rgba(232,240,255,0.95)";
  const lines = won
    ? [
        `${state.samples} samples stowed, ${state.log.length} discoveries logged.`,
        `Battery ${Math.round(state.battery)} · Oxygen ${Math.round(state.oxygen)} · Time ${formatTime(state.elapsed)}`,
        "The Hollow Moon keeps its secrets a little longer.",
      ]
    : [
        state.loseReason || "The traverse ended out on the regolith.",
        `${state.samples} of ${SAMPLE_GOAL} samples gathered · ${state.log.length} discoveries logged.`,
        "Charge pylons refill battery and oxygen. Storms drain both.",
      ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 128 + i * 34));
  ctx.font = `800 22px ${FONT}`;
  const blink = 0.65 + Math.sin(state.time * 3.4) * 0.35;
  ctx.fillStyle = `rgba(255,217,138,${blink})`;
  ctx.fillText("Press R or click to roll out again", VIEW_W / 2, y + 262);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
