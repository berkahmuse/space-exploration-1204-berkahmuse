// main.js — Rover of the Hollow Moon: game state, the traverse loop, and
// the rules that turn driving east into a route-planning decision.
// Sample five strange sites, watch battery and oxygen, shelter the
// charge pylons from dust storms, then bring every sample home.

import { buildScatter, heightAt, makeRng, WORLD_W } from "./terrain.js";
import { SITES, STATIONS, LANDER_X, SAMPLE_GOAL, nearestSite, drawSite, drawStation, drawLander } from "./sites.js";
import { createRover, updateRover, drawRover } from "./rover.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { VIEW_W, drawSky, drawGround, drawStorm, drawParticles, drawScanBeam, buildStars } from "./render.js";
import { drawHud, formatTime } from "./hud.js";

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") || "1", 10) || 1;
const shot = params.get("shot") || "";
const input = createInput(canvas);
const audio = createAudio();
const rng = makeRng(seed * 104729 + 17);

const state = {
  mode: "title",
  time: 0,
  elapsed: 0,
  dayPhase: 0.16,
  stormLevel: 0,
  stormWarned: false,
  camX: 0,
  rover: createRover(LANDER_X + 210),
  battery: 100,
  oxygen: 100,
  samples: 0,
  found: new Set(),
  log: [],
  particles: [],
  beam: null,
  scanSite: null,
  scanProgress: 0,
  scanTickAt: 0,
  banner: null,
  prompt: "",
  missionText: "",
  missionSub: "",
  loseReason: "",
  stars: buildStars(seed),
  scatter: buildScatter(seed),
  charging: false,
};

function banner(text, danger, life) {
  state.banner = { text, danger: Boolean(danger), life: life || 3.2, maxLife: life || 3.2 };
}

function addLog(site) {
  state.log.push({ name: site.name, note: site.log });
}

function resetRun() {
  state.mode = "play";
  state.elapsed = 0;
  state.dayPhase = 0.16;
  state.stormLevel = 0;
  state.stormWarned = false;
  state.rover = createRover(LANDER_X + 210);
  state.battery = 100;
  state.oxygen = 100;
  state.samples = 0;
  state.found = new Set();
  state.log = [];
  state.particles = [];
  state.beam = null;
  state.scanSite = null;
  state.scanProgress = 0;
  state.banner = null;
  state.loseReason = "";
  banner("◆ Sample 5 sites, then return to the lander", false, 3.6);
}

function spawnParticle(x, y, vx, vy, life, r, colour, gravity) {
  state.particles.push({ x, y, vx, vy, life, maxLife: life, r, colour, gravity: gravity ?? 260 });
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

function burst(x, y, colours, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = (0.3 + rng() * 0.7) * speed;
    spawnParticle(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, 0.7 + rng() * 0.9, 1.8 + rng() * 3.2, colours[i % colours.length]);
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const gy = heightAt(p.x);
    if (p.y > gy) { p.y = gy; p.vy *= -0.35; p.vx *= 0.7; }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function stormSchedule() {
  // A storm front rolls through roughly every 70 seconds of traverse.
  const cycle = state.elapsed % 70;
  if (cycle > 48 && cycle <= 54) {
    if (!state.stormWarned) {
      state.stormWarned = true;
      banner("⚠ DUST STORM INCOMING — battery drain rising", true, 4);
      audio.alarm();
    }
    return Math.min(0.35, (cycle - 48) / 6 * 0.35);
  }
  if (cycle > 54 && cycle <= 67) {
    const ramp = Math.min(1, (cycle - 54) / 3, (67 - cycle) / 3 + 0.25);
    return Math.max(0, Math.min(1, ramp));
  }
  if (cycle <= 48) state.stormWarned = false;
  return 0;
}

function nearestStation(x) {
  let best = null;
  for (const st of STATIONS) {
    if (Math.abs(st.x - x) < 150) best = st;
  }
  if (Math.abs(LANDER_X - x) < 190) best = { x: LANDER_X, name: "Lander" };
  return best;
}

function completeSample(site) {
  state.found.add(site.id);
  state.samples += 1;
  addLog(site);
  state.scanProgress = 0;
  state.scanSite = null;
  banner(`✦ ${site.sample} collected — ${state.samples} / ${SAMPLE_GOAL}`, false, 3.4);
  burst(site.x, heightAt(site.x) - 90, ["#8ff5d2", "#ffd98a", "#ffffff", "#7df0dc"], 46, 210);
  audio.discovery();
  audio.drill(false);
  if (state.samples >= SAMPLE_GOAL) {
    setTimeout(() => banner("◆ All samples aboard — drive home to the lander!", false, 4), 600);
  }
}

function updatePlay(dt) {
  state.elapsed += dt;
  state.dayPhase = (state.dayPhase + dt / 210) % 1;
  state.stormLevel = stormSchedule();
  audio.setStorm(state.stormLevel);

  const drive = updateRover(state.rover, input, dt, state.stormLevel);
  const rover = state.rover;

  // Resource economy: distance, thrust, scanning and storms all cost.
  let drain = 0.1 + Math.abs(rover.vx) * 0.0016;
  if (drive !== 0) drain += 0.34;
  if (rover.thrusting) drain += 1.05;
  drain += state.stormLevel * 1.5;
  state.battery -= drain * dt;
  state.oxygen -= (0.24 + state.stormLevel * 0.42) * dt;

  // Wheel dust while driving, brighter in a storm.
  if (rover.grounded && Math.abs(rover.vx) > 55 && rng() < 0.75) {
    spawnParticle(
      rover.x - rover.facing * 44, heightAt(rover.x) - 4,
      -rover.vx * 0.32 + (rng() - 0.5) * 40, -24 - rng() * 46,
      0.55 + rng() * 0.6, 2.4 + rng() * 3.6,
      state.stormLevel > 0.3 ? "rgba(255,205,160,0.8)" : "rgba(216,208,240,0.75)", 60,
    );
  }
  if (rover.thrusting && rng() < 0.9) {
    spawnParticle(rover.x + (rng() - 0.5) * 18, rover.y + 22, (rng() - 0.5) * 50, 130 + rng() * 90, 0.4, 3, "rgba(160,225,255,0.85)", -40);
  }

  // Charging at a pylon or the lander refills both tanks, slowly enough
  // that detouring to one is a real route decision.
  const station = nearestStation(rover.x);
  state.charging = Boolean(station) && Math.abs(rover.vx) < 46;
  if (state.charging) {
    const wasLow = state.battery < 30;
    state.battery = Math.min(100, state.battery + 13 * dt);
    state.oxygen = Math.min(100, state.oxygen + 17 * dt);
    if (wasLow && state.battery >= 30) audio.charge();
    if (rng() < 0.4) {
      spawnParticle(station.x + (rng() - 0.5) * 60, heightAt(station.x) - 70 - rng() * 50, 0, -34, 0.8, 2.6, "rgba(140,255,210,0.9)", -30);
    }
  }

  updateScan(dt);
  updatePrompt(station);
  updateParticles(dt);

  if (state.banner) {
    state.banner.life -= dt;
    if (state.banner.life <= 0) state.banner = null;
  }

  if (state.battery <= 0 || state.oxygen <= 0) {
    state.battery = Math.max(0, state.battery);
    state.oxygen = Math.max(0, state.oxygen);
    state.mode = "lost";
    state.loseReason = state.battery <= 0
      ? "Battery flat, far from a charge pylon. The beacon still blinks."
      : "Oxygen spent. The rover parks itself and waits for rescue.";
    audio.drill(false);
    audio.lose();
  }
}

function updateScan(dt) {
  const rover = state.rover;
  const site = nearestSite(rover.x, 175);
  const wantScan = input.scanKey || input.mouseDown;
  state.beam = null;

  if (wantScan && site && !state.found.has(site.id) && rover.grounded) {
    if (state.scanSite !== site) {
      state.scanSite = site;
      state.scanProgress = 0;
    }
    state.scanProgress += dt / 1.7;
    state.battery -= 1.35 * dt;
    rover.drillArm = Math.min(1, rover.drillArm + dt * 3.2);
    rover.facing = site.x >= rover.x ? 1 : -1;
    const targetY = heightAt(site.x) - (site.kind === "cave" ? 92 : 84);
    state.beam = {
      x1: rover.x - state.camX + rover.facing * 40,
      y1: rover.y - 108,
      x2: site.x - state.camX,
      y2: targetY,
      progress: Math.min(1, state.scanProgress),
    };
    if (state.time - state.scanTickAt > 0.24) {
      state.scanTickAt = state.time;
      audio.scanTick(state.scanProgress);
    }
    audio.drill(true);
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        rover.x + rover.facing * 86, heightAt(rover.x) - 6,
        rover.facing * (40 + rng() * 130), -70 - rng() * 150,
        0.5 + rng() * 0.5, 1.8 + rng() * 2.6,
        ["#ffd98a", "#8ff5d2", "#ffffff"][i % 3],
      );
    }
    if (state.scanProgress >= 1) completeSample(site);
    return;
  }

  audio.drill(false);
  rover.drillArm = Math.max(0, rover.drillArm - dt * 2.6);
  if (!wantScan) {
    state.scanProgress = Math.max(0, state.scanProgress - dt * 0.8);
    if (state.scanProgress === 0) state.scanSite = null;
  }

  // Free-aim scan beam: the mouse paints a ping wherever it points.
  if (input.mouseDown && !site) {
    state.battery -= 0.55 * dt;
    state.beam = {
      x1: rover.x - state.camX + rover.facing * 40,
      y1: rover.y - 108,
      x2: input.mouseX,
      y2: input.mouseY,
      progress: (state.time % 1),
    };
    if (rng() < 0.5) {
      spawnParticle(state.camX + input.mouseX, input.mouseY, (rng() - 0.5) * 60, (rng() - 0.5) * 60, 0.45, 2.2, "rgba(125,240,220,0.9)", 0);
    }
  }
}

function updatePrompt(station) {
  const rover = state.rover;
  const site = nearestSite(rover.x, 175);
  const atLander = Math.abs(rover.x - LANDER_X) < 190;
  if (atLander && state.samples >= SAMPLE_GOAL) {
    state.prompt = "Press E — deliver the samples to the lander";
  } else if (site && !state.found.has(site.id)) {
    state.prompt = `Hold E / mouse — scan + drill: ${site.name}`;
  } else if (site && state.found.has(site.id)) {
    state.prompt = `✓ ${site.name} sampled`;
  } else if (state.charging && station) {
    state.prompt = `⚡ Charging at ${station.name} — battery + oxygen refilling`;
  } else if (station) {
    state.prompt = `⚡ ${station.name} — slow down to charge`;
  } else if (state.stormLevel > 0.55) {
    state.prompt = "⚠ Dust storm — battery draining fast, find a pylon";
  } else {
    state.prompt = "";
  }
}

function updateMission() {
  if (state.samples >= SAMPLE_GOAL) {
    state.missionText = "◆ RETURN TO THE LANDER";
    state.missionSub = `All ${SAMPLE_GOAL} samples aboard · press E at home to deliver`;
  } else {
    state.missionText = `◆ SAMPLE ${SAMPLE_GOAL} SITES — ${state.samples} / ${SAMPLE_GOAL} ABOARD`;
    const next = SITES.find((s) => !state.found.has(s.id) && s.x > state.rover.x - 175)
      || SITES.find((s) => !state.found.has(s.id));
    const dist = next ? Math.max(0, Math.round(Math.abs(next.x - state.rover.x) / 10)) : 0;
    const arrow = next && next.x < state.rover.x ? "←" : "→";
    state.missionSub = next
      ? `Next: ${next.name} ${arrow} ${dist} m · ${formatTime(state.elapsed)} · pylons refill battery + oxygen`
      : `${formatTime(state.elapsed)} · pylons refill battery + oxygen`;
  }
}

function handlePressed(codes) {
  for (const code of codes) {
    if (code === "KeyR" && state.mode !== "title") {
      resetRun();
      return;
    }
    if (state.mode === "title" && (code === "Enter" || code === "Mouse" || code === "Space")) {
      audio.unlock();
      resetRun();
      return;
    }
    if ((state.mode === "won" || state.mode === "lost") && (code === "Enter" || code === "Mouse")) {
      resetRun();
      return;
    }
    if (state.mode === "play" && code === "KeyE"
        && state.samples >= SAMPLE_GOAL
        && Math.abs(state.rover.x - LANDER_X) < 190) {
      state.mode = "won";
      banner("✦ Samples delivered — mission complete!", false, 4);
      burst(LANDER_X, heightAt(LANDER_X) - 190, ["#8ff5d2", "#ffd98a", "#ff9ad5", "#ffffff"], 70, 260);
      audio.win();
      return;
    }
  }
}

function render() {
  const targetCam = Math.max(0, Math.min(WORLD_W - VIEW_W, state.rover.x - VIEW_W * 0.46));
  if (shot) state.camX = targetCam;
  else state.camX += (targetCam - state.camX) * 0.08;

  const palette = drawSky(ctx, state);
  drawGround(ctx, state, palette);
  drawLander(ctx, state.camX, state.time, state.samples >= SAMPLE_GOAL);
  for (const st of STATIONS) {
    drawStation(ctx, st, state.camX, state.time, state.charging && Math.abs(st.x - state.rover.x) < 150);
  }
  const near = nearestSite(state.rover.x, 260);
  for (const site of SITES) {
    drawSite(ctx, site, state.camX, state.time, state.found.has(site.id), site === near);
  }
  drawParticles(ctx, state.particles, state.camX);
  drawRover(ctx, state.rover, state.camX, state.time, {
    darkness: Math.max(palette.darkness, state.stormLevel * 0.85),
    samples: state.samples,
    flame: Boolean(state.shotFlame),
  });
  drawScanBeam(ctx, state);
  drawStorm(ctx, state);
  updateMission();
  drawHud(ctx, state);
}

// Deterministic screenshot states: rich, honest frames of the real game,
// frozen at a chosen moment so the cover shows the whole traverse at once.
function applyShot(name) {
  state.mode = "play";
  const byId = (id) => SITES.find((s) => s.id === id);
  const foundUpTo = (ids) => {
    for (const id of ids) {
      state.found.add(id);
      addLog(byId(id));
    }
    state.samples = ids.length;
  };
  if (name === "cover") {
    state.time = 12.4;
    state.elapsed = 96;
    state.dayPhase = 0.43;
    state.rover = createRover(1295);
    state.rover.facing = 1;
    state.rover.wheelSpin = 2.2;
    state.battery = 72;
    state.oxygen = 84;
    foundUpTo(["crystal-a", "ruins-a", "geyser"]);
    const site = byId("ruins-a");
    state.beam = {
      x1: state.rover.x + 40, y1: state.rover.y - 108,
      x2: site.x, y2: heightAt(site.x) - 96, progress: 0.62,
    };
    state.prompt = "Hold E / mouse — scan + drill: Gate of the Hollow Kings";
    banner("✦ Crystal shard collected — 3 / 5", false, 3.2);
    state.banner.life = 2.4;
  } else if (name === "drill") {
    state.time = 7.8;
    state.elapsed = 176;
    state.dayPhase = 0.2;
    state.rover = createRover(3305);
    state.rover.facing = 1;
    state.rover.drillArm = 1;
    state.battery = 63;
    state.oxygen = 78;
    foundUpTo(["crystal-a", "ruins-a", "geyser", "probe"]);
    const site = byId("cave");
    state.beam = {
      x1: state.rover.x + 40, y1: state.rover.y - 108,
      x2: site.x, y2: heightAt(site.x) - 92, progress: 0.72,
    };
    state.prompt = "Hold E / mouse — scan + drill: Mouth of the Listening Cave";
    for (let i = 0; i < 42; i++) {
      spawnParticle(
        state.rover.x + 86 + rng() * 26, heightAt(state.rover.x) - 8 - rng() * 66,
        50 + rng() * 150, -60 - rng() * 170,
        0.9, 1.8 + rng() * 3, ["#ffd98a", "#8ff5d2", "#ffffff"][i % 3],
      );
    }
  } else if (name === "storm") {
    state.time = 25.7;
    state.elapsed = 152;
    state.dayPhase = 0.53;
    state.stormLevel = 0.92;
    state.rover = createRover(2525);
    state.rover.facing = 1;
    state.rover.vx = 120;
    state.rover.wheelSpin = 4.1;
    state.battery = 34;
    state.oxygen = 57;
    foundUpTo(["crystal-a", "ruins-a", "geyser"]);
    state.prompt = "⚠ Dust storm — battery draining fast, find a pylon";
    banner("⚠ DUST STORM — battery drain rising", true, 4);
    state.banner.life = 3.4;
    for (let i = 0; i < 30; i++) {
      spawnParticle(
        state.rover.x - 50 - rng() * 160, heightAt(state.rover.x) - rng() * 60,
        -160 - rng() * 160, -20 - rng() * 50,
        0.9, 2.4 + rng() * 3.6, "rgba(255,205,160,0.85)", 30,
      );
    }
  } else if (name === "return") {
    state.time = 16.2;
    state.elapsed = 238;
    state.dayPhase = 0.475;
    state.rover = createRover(655);
    state.rover.facing = -1;
    state.rover.wheelSpin = 1.4;
    state.battery = 46;
    state.oxygen = 63;
    foundUpTo(["crystal-a", "ruins-a", "geyser", "probe", "cave"]);
    state.prompt = "Press E — deliver the samples to the lander";
    banner("◆ All samples aboard — drive home to the lander!", false, 4);
    state.banner.life = 3.2;
  }
  // Beam endpoints were stored in world x for shot states; shift to screen.
  const targetCam = Math.max(0, Math.min(WORLD_W - VIEW_W, state.rover.x - VIEW_W * 0.46));
  state.camX = targetCam;
  if (state.beam) {
    state.beam.x1 -= targetCam;
    state.beam.x2 -= targetCam;
  }
  updateMission();
}

if (shot) applyShot(shot);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!shot) {
    state.time += dt;
    handlePressed(input.consumePressed());
    if (input.anyGesture) audio.unlock();
    if (state.mode === "play") updatePlay(dt);
    else {
      updateParticles(dt);
      if (state.banner) {
        state.banner.life -= dt;
        if (state.banner.life <= 0) state.banner = null;
      }
      // Title and end cards still show the living moon behind them.
      state.dayPhase = (state.dayPhase + dt / 420) % 1;
    }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
