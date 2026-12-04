// rover.js — the little six-wheeled explorer: how it drives, hops and
// looks. It is the silhouette the whole game is remembered by, so it gets
// a mast camera, a dish, a drill arm and a warm headlight.

import { heightAt, slopeAt, WORLD_W } from "./terrain.js";

export function createRover(x) {
  return {
    x,
    y: heightAt(x) - 26,
    vx: 0,
    vy: 0,
    angle: 0,
    wheelSpin: 0,
    facing: 1,
    grounded: true,
    thrusting: false,
    drillArm: 0, // 0 tucked, 1 fully down at the rock
    bob: 0,
  };
}

export function updateRover(rover, input, dt, stormLevel) {
  const accel = 340;
  const maxSpeed = 265;
  let drive = 0;
  if (input.left) drive -= 1;
  if (input.right) drive += 1;
  if (drive !== 0) rover.facing = drive;

  // Storm headwind shoves the rover and makes every metre cost more.
  const wind = stormLevel * -46;
  if (rover.grounded) {
    rover.vx += (drive * accel + wind) * dt;
    rover.vx *= Math.pow(0.12, dt); // regolith drag
    if (drive === 0 && Math.abs(rover.vx) < 4) rover.vx = 0;
  } else {
    rover.vx += (drive * accel * 0.35 + wind * 0.6) * dt;
  }
  rover.vx = Math.max(-maxSpeed, Math.min(maxSpeed, rover.vx));

  rover.thrusting = false;
  if (input.thrust && rover.grounded) {
    rover.vy = -315;
    rover.grounded = false;
    rover.thrusting = true;
  } else if (input.thrust && !rover.grounded && rover.vy < 60) {
    rover.vy -= 520 * dt; // gentle hover thrust, not a rocket
    rover.thrusting = true;
  }

  rover.vy += 780 * dt;
  rover.x += rover.vx * dt;
  rover.y += rover.vy * dt;
  rover.x = Math.max(70, Math.min(WORLD_W - 70, rover.x));

  const groundY = heightAt(rover.x) - 26;
  if (rover.y >= groundY) {
    rover.y = groundY;
    rover.vy = 0;
    rover.grounded = true;
  } else if (rover.y < groundY - 4) {
    rover.grounded = false;
  }

  const targetAngle = rover.grounded ? slopeAt(rover.x) : rover.vx * 0.00045;
  rover.angle += (targetAngle - rover.angle) * Math.min(1, dt * 9);
  rover.wheelSpin += (rover.vx * dt) / 17;
  rover.bob = rover.grounded ? Math.sin(rover.x * 0.11) * Math.min(2.4, Math.abs(rover.vx) * 0.012) : 0;
  return drive;
}

function wheel(ctx, x, y, r, spin) {
  ctx.fillStyle = "#1b1e33";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#565e85";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#aab4dc";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Cleats around the tyre.
  ctx.fillStyle = "#39406a";
  for (let i = 0; i < 10; i++) {
    const a = spin * 0.9 + (i * Math.PI * 2) / 10;
    ctx.save();
    ctx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.rotate(a);
    ctx.fillRect(-2, -3.4, 4, 6.8);
    ctx.restore();
  }
}

export function drawRover(ctx, rover, camX, time, opts) {
  const sx = rover.x - camX;
  const sy = rover.y + rover.bob;
  const dark = opts.darkness; // 0 bright day, 1 deep night or storm

  // Contact shadow stays on the ground even mid-hop.
  const gy = heightAt(rover.x);
  const lift = Math.max(0, gy - 26 - rover.y);
  ctx.fillStyle = `rgba(8,6,26,${Math.max(0.1, 0.4 - lift * 0.0016)})`;
  ctx.beginPath();
  ctx.ellipse(sx, gy + 5, 74 - lift * 0.08, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight cone first, so it washes over the ground ahead.
  if (dark > 0.22) {
    const dir = rover.facing;
    const grad = ctx.createLinearGradient(sx, sy - 30, sx + dir * 330, sy + 26);
    grad.addColorStop(0, `rgba(255,232,170,${0.34 * dark})`);
    grad.addColorStop(1, "rgba(255,232,170,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx + dir * 44, sy - 38);
    ctx.lineTo(sx + dir * 340, sy - 26);
    ctx.lineTo(sx + dir * 340, sy + 58);
    ctx.closePath();
    ctx.fill();
  }

  // Thrust flame under the chassis while hopping.
  if (rover.thrusting || opts.flame) {
    const flick = 26 + Math.sin(time * 46) * 9;
    const flame = ctx.createLinearGradient(sx, sy + 8, sx, sy + 14 + flick);
    flame.addColorStop(0, "rgba(190,245,255,0.95)");
    flame.addColorStop(0.45, "rgba(90,190,255,0.75)");
    flame.addColorStop(1, "rgba(90,140,255,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(sx - 15, sy + 8);
    ctx.quadraticCurveTo(sx, sy + 22 + flick, sx + 15, sy + 8);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rover.angle);
  ctx.scale(rover.facing, 1);

  // Rocker arms to three visible wheels.
  ctx.strokeStyle = "#8d97c4";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(-46, 12);
  ctx.moveTo(2, -24);
  ctx.lineTo(2, 14);
  ctx.moveTo(16, -22);
  ctx.lineTo(48, 12);
  ctx.stroke();

  // Chassis deck and warm equipment box.
  const deck = ctx.createLinearGradient(0, -58, 0, -12);
  deck.addColorStop(0, "#f2f4ff");
  deck.addColorStop(0.55, "#c3cbf0");
  deck.addColorStop(1, "#7983b5");
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(-56, -18);
  ctx.lineTo(-48, -48);
  ctx.quadraticCurveTo(-46, -58, -34, -58);
  ctx.lineTo(38, -58);
  ctx.quadraticCurveTo(54, -58, 56, -42);
  ctx.lineTo(58, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff8a4c";
  ctx.fillRect(-56, -30, 114, 9);
  ctx.fillStyle = "#2a3468";
  ctx.fillRect(-44, -52, 34, 16);
  ctx.fillStyle = "#8ff5d2";
  for (let i = 0; i < 4; i++) ctx.fillRect(-40 + i * 8, -47, 5, 6);

  // Sample canisters racked on the back deck, filling as you collect.
  for (let i = 0; i < 5; i++) {
    const cx = -38 + i * 15;
    ctx.fillStyle = i < opts.samples ? "#37e0b0" : "rgba(70,80,130,0.55)";
    ctx.beginPath();
    ctx.roundRect(cx, -76, 11, 19, 4);
    ctx.fill();
    ctx.fillStyle = "#e8ecff";
    ctx.fillRect(cx + 1.5, -79, 8, 4);
  }

  // Mast with the camera head: two eyes that look toward travel.
  ctx.strokeStyle = "#dfe5ff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(30, -58);
  ctx.lineTo(34, -104);
  ctx.stroke();
  const head = ctx.createLinearGradient(0, -124, 0, -96);
  head.addColorStop(0, "#ffffff");
  head.addColorStop(1, "#aeb8e2");
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.roundRect(12, -126, 48, 30, 9);
  ctx.fill();
  ctx.fillStyle = "#141c44";
  ctx.beginPath();
  ctx.arc(30, -111, 8.5, 0, Math.PI * 2);
  ctx.arc(50, -111, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7df0dc";
  ctx.beginPath();
  ctx.arc(32.5, -111, 3.6, 0, Math.PI * 2);
  ctx.arc(52.5, -111, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Little dish on the mast, aimed up at the ringed giant.
  ctx.fillStyle = "#eef1ff";
  ctx.beginPath();
  ctx.ellipse(6, -118, 17, 7, -0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8d97c4";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14, -112);
  ctx.lineTo(24, -104);
  ctx.stroke();

  // Headlamp.
  ctx.fillStyle = dark > 0.22 ? "#ffe9a8" : "#cdd6f5";
  ctx.beginPath();
  ctx.arc(57, -40, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Drill arm: swings down and spins while sampling a site.
  const arm = rover.drillArm;
  const shoulderX = 42;
  const shoulderY = -20;
  const elbowX = shoulderX + 26 + arm * 14;
  const elbowY = shoulderY + 8 + arm * 16;
  const bitX = elbowX + 8 + arm * 12;
  const bitY = elbowY + 12 + arm * 20;
  ctx.strokeStyle = "#aab4dc";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(bitX, bitY);
  ctx.stroke();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(elbowX, elbowY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(bitX, bitY);
  ctx.rotate(0.5 + arm * 0.25);
  ctx.fillStyle = "#cfd6f2";
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#7983b5";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-5 + i, 5 + i * 6);
    ctx.lineTo(5 - i, 9 + i * 6);
    ctx.stroke();
  }
  ctx.restore();

  // Wheels last, over the rocker arms.
  wheel(ctx, -46, 16, 17, rover.wheelSpin);
  wheel(ctx, 2, 18, 18, rover.wheelSpin);
  wheel(ctx, 48, 16, 17, rover.wheelSpin);

  ctx.restore();
}
