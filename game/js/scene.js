// scene.js — the dusk bay itself: sky, sun path on the water, the cutaway
// underwater world, pier, angler and the bending rod. Pure Canvas 2D,
// every shape procedural; the palette comes from the current day phase.

import { VIEW } from './data.js';

const W = VIEW.w;
const H = VIEW.h;
const WY = VIEW.waterY;

function hill(ctx, baseY, amp, colour, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= W; x += 40) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WY + 2);
  ctx.closePath();
  ctx.fill();
}

function clouds(ctx, t, phase) {
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 230 + t * (4 + i)) % (W + 320)) - 160;
    const cy = 34 + (i % 3) * 34 + Math.sin(i * 2.1) * 8;
    const w = 130 + (i % 4) * 46;
    ctx.fillStyle = i % 2 ? 'rgba(70,52,96,0.55)' : 'rgba(255,150,110,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 13 + (i % 3) * 4, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.4, cy + 7, w * 0.62, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (phase.id === 'night' || phase.id === 'twilight') {
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 61) % 190 + 8;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = tw * (phase.id === 'night' ? 0.95 : 0.5);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function lighthouse(ctx, phase) {
  const x = 1136;
  const base = WY - 66;
  ctx.fillStyle = 'rgba(26,24,48,0.92)';
  ctx.beginPath();
  ctx.moveTo(x - 13, base);
  ctx.lineTo(x - 8, base - 74);
  ctx.lineTo(x + 8, base - 74);
  ctx.lineTo(x + 13, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240,220,200,0.85)';
  ctx.fillRect(x - 10, base - 52, 20, 9);
  ctx.fillRect(x - 11, base - 30, 22, 9);
  ctx.fillStyle = '#1a1830';
  ctx.fillRect(x - 10, base - 86, 20, 12);
  // Lamp and its sweeping beam, stronger as the light fades.
  const lampY = base - 80;
  const g = ctx.createRadialGradient(x, lampY, 1, x, lampY, 60);
  g.addColorStop(0, 'rgba(255,240,190,0.95)');
  g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, lampY, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,236,180,${0.10 + (1 - phase.glow) * 0.16})`;
  ctx.beginPath();
  ctx.moveTo(x, lampY);
  ctx.lineTo(x - 330, lampY + 66);
  ctx.lineTo(x - 330, lampY + 118);
  ctx.closePath();
  ctx.fill();
}

function waterSurface(ctx, t, phase) {
  // Sun glitter: short bright dashes clustered under the sun, drifting.
  const sunX = 880;
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const row = i % 9;
    const y = WY + 6 + row * 11 + Math.sin(t * 1.6 + i) * 1.6;
    const spread = 60 + row * 46;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 0.9 + i * 1.7) * 9;
    const len = 14 + ((i * 29) % 34) + row * 3;
    ctx.strokeStyle = `rgba(255,${190 - row * 8},110,${0.5 - row * 0.045})`;
    ctx.lineWidth = 2.4 - row * 0.16;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
  // Gentle wave lines across the whole bay.
  ctx.strokeStyle = 'rgba(210,240,250,0.20)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 5; r++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = WY + 16 + r * 26 + Math.sin(x * 0.02 + t * 1.8 + r * 1.9) * 2.6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function kelp(ctx, x, h, t, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, H);
  ctx.bezierCurveTo(
    x + Math.sin(t + x) * 14, H - h * 0.4,
    x - Math.sin(t * 0.8 + x) * 18, H - h * 0.75,
    x + Math.sin(t * 1.2 + x) * 22, H - h,
  );
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = H - (h * i) / 3.4;
    const sway = Math.sin(t + x + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.4, y);
    ctx.quadraticCurveTo(x + 26 + sway, y - 12, x + 40 + sway, y - 30);
    ctx.stroke();
  }
}

function rocks(ctx, t) {
  const rock = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w * 0.28, y - h);
    ctx.lineTo(x + w * 0.12, y - h * 1.18);
    ctx.lineTo(x + w * 0.44, y - h * 0.55);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  };
  rock(1010, H + 6, 430, 150, '#17384a');
  rock(1150, H + 6, 340, 215, '#122e40');
  rock(880, H + 6, 260, 96, '#1b4256');
  rock(1120, WY + 26, 190, 74, '#2a2c4c'); // breaking the surface
  rock(1230, WY + 18, 150, 52, '#33355c');
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 2;
  for (const rx of [1052, 1120, 1196]) {
    ctx.beginPath();
    ctx.ellipse(rx, WY + 8 + Math.sin(t * 2 + rx) * 2, 44, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function reeds(ctx, t) {
  for (let i = 0; i < 26; i++) {
    const x = 940 + i * 13 + Math.sin(i * 7.3) * 6;
    const h = 120 + ((i * 41) % 90);
    const sway = Math.sin(t * 1.3 + i * 0.8) * 9;
    ctx.strokeStyle = i % 3 ? '#2e5d43' : '#3d7a52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, WY + 66);
    ctx.quadraticCurveTo(x + sway * 0.4, WY + 66 - h * 0.6, x + sway, WY + 66 - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x + sway, WY + 58 - h, 5, 17, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function underwater(ctx, t, phase, spotId) {
  const g = ctx.createLinearGradient(0, WY, 0, H);
  g.addColorStop(0, phase.water);
  g.addColorStop(0.45, phase.deep);
  g.addColorStop(1, '#05141f');
  ctx.fillStyle = g;
  ctx.fillRect(0, WY, W, H - WY);
  // Light rays slanting down from the sun side.
  ctx.save();
  ctx.globalAlpha = 0.10 * phase.glow + 0.03;
  ctx.fillStyle = '#ffe0ae';
  for (let i = 0; i < 5; i++) {
    const x = 560 + i * 150 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WY);
    ctx.lineTo(x + 66, WY);
    ctx.lineTo(x - 90, H);
    ctx.lineTo(x - 190, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Sandy floor with pebbles and shells.
  ctx.fillStyle = '#274b52';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 34 - Math.sin(x * 0.008 + 2) * 14);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 40; i++) {
    const x = (i * 97) % W;
    const y = H - 16 - ((i * 53) % 34);
    ctx.fillStyle = i % 5 ? 'rgba(190,210,200,0.35)' : 'rgba(255,205,170,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + (i % 4) * 2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) kelp(ctx, 70 + i * 138 + Math.sin(i * 5) * 24, 130 + (i % 4) * 46, t + i, 'rgba(38,110,84,0.75)');
  if (spotId === 'reef') rocks(ctx, t);
  if (spotId === 'reeds') reeds(ctx, t);
  if (spotId === 'pier') {
    // Extra pier piles marching into the bay, bream shade beneath.
    for (let i = 0; i < 4; i++) {
      const x = 430 + i * 150;
      ctx.fillStyle = 'rgba(30,34,52,0.85)';
      ctx.fillRect(x, WY - 6, 17, 250 - i * 26);
      ctx.fillStyle = 'rgba(90,140,130,0.5)';
      ctx.fillRect(x, WY + 120, 17, 26);
    }
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,250,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = (i * 211 + Math.sin(t + i) * 8) % W;
    const by = H - ((t * (16 + (i % 5) * 7) + i * 97) % (H - WY - 30));
    ctx.beginPath();
    ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function pierAndAngler(ctx, t) {
  // Pier deck and piles on the left; the angler stands at its end.
  ctx.fillStyle = '#3a2c33';
  ctx.fillRect(0, WY - 14, 330, 16);
  ctx.fillStyle = '#57404a';
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, WY - 14, 36, 5);
  ctx.fillStyle = '#241c2c';
  for (const x of [36, 150, 292]) ctx.fillRect(x, WY, 18, 190);
  ctx.strokeStyle = 'rgba(220,245,255,0.35)';
  ctx.lineWidth = 2;
  for (const x of [45, 159, 301]) {
    ctx.beginPath();
    ctx.ellipse(x, WY + 7 + Math.sin(t * 2.2 + x) * 2, 30, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lantern post: warm point of light at the pier end.
  ctx.fillStyle = '#241c2c';
  ctx.fillRect(64, WY - 118, 7, 106);
  const lg = ctx.createRadialGradient(68, WY - 126, 2, 68, WY - 126, 74);
  lg.addColorStop(0, 'rgba(255,214,140,0.95)');
  lg.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(68, WY - 126, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(60, WY - 136, 16, 20);
  ctx.strokeStyle = '#241c2c';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(60, WY - 136, 16, 20);
}

export function drawBackdrop(ctx, g, t) {
  const phase = g.phase;
  const sky = ctx.createLinearGradient(0, 0, 0, WY);
  sky.addColorStop(0, phase.skyTop);
  sky.addColorStop(0.55, phase.skyMid);
  sky.addColorStop(1, phase.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WY);
  // Sun (or moon at night) low over the bay.
  const sunX = 880;
  const sunY = phase.id === 'night' ? 104 : phase.sunY;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 210);
  halo.addColorStop(0, phase.id === 'night' ? 'rgba(220,230,255,0.5)' : 'rgba(255,190,110,0.75)');
  halo.addColorStop(1, 'rgba(255,170,100,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = phase.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, phase.id === 'night' ? 30 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (phase.id === 'night') {
    ctx.fillStyle = phase.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  clouds(ctx, t, phase);
  hill(ctx, WY - 66, 74, 'rgba(52,44,84,0.75)', 1.7);
  hill(ctx, WY - 26, 46, 'rgba(34,30,60,0.92)', 4.2);
  lighthouse(ctx, phase);
  // Birds heading home.
  ctx.strokeStyle = 'rgba(30,26,52,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = 300 + i * 66 + Math.sin(t * 0.5 + i) * 12;
    const by = 92 + (i % 3) * 26 + Math.sin(t * 2 + i * 2) * 4;
    const flap = Math.sin(t * 7 + i * 1.8) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  underwater(ctx, t, phase, g.spot.id);
  waterSurface(ctx, t, phase);
  // Waterline sheen.
  ctx.fillStyle = 'rgba(255,220,170,0.65)';
  ctx.fillRect(0, WY - 1.5, W, 3);
  pierAndAngler(ctx, t);
}

// The angler and rod. bend 0..1 pulls the tip toward the fish; aim lifts
// the rod for the cast. Returns the rod tip so the line can be drawn to it.
export function drawAngler(ctx, t, bend, aim) {
  const hipX = 252;
  const hipY = WY - 66;
  const lean = bend * 16 - aim * 8;
  const shoulderX = hipX + 6 + lean;
  const shoulderY = hipY - 52;
  const ink = '#1d1830';
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX - 17, WY - 16);
  ctx.moveTo(hipX + 4, hipY);
  ctx.lineTo(hipX + 24, WY - 16);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.fillRect(hipX - 30, WY - 20, 26, 8);
  ctx.fillRect(hipX + 14, WY - 20, 28, 8);
  // Coat body with a warm rim of sunset.
  ctx.beginPath();
  ctx.moveTo(hipX - 17, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - 18, shoulderY + 16, shoulderX - 10, shoulderY - 6);
  ctx.lineTo(shoulderX + 15, shoulderY - 4);
  ctx.quadraticCurveTo(hipX + 22, hipY - 6, hipX + 18, hipY + 10);
  ctx.closePath();
  ctx.fillStyle = '#27304f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,110,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 15, shoulderY - 4);
  ctx.quadraticCurveTo(hipX + 22, hipY - 6, hipX + 18, hipY + 10);
  ctx.stroke();
  // Head and wide fishing hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(shoulderX + 3, shoulderY - 22, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c96f3a';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 3, shoulderY - 31, 27, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(shoulderX + 3, shoulderY - 37, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Arms to the rod grip.
  const handX = shoulderX + 44;
  const handY = shoulderY + 22 - aim * 26 + bend * 10;
  ctx.strokeStyle = '#27304f';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 26, handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(handX, handY, 7, 0, Math.PI * 2);
  ctx.fill();
  // Rod: a tapered curve from grip to tip, flexed by bend.
  const rodLen = 252;
  const baseAng = -0.72 - aim * 0.55 + bend * 0.34;
  const tipX = handX + Math.cos(baseAng) * rodLen - bend * 54;
  const tipY = handY + Math.sin(baseAng) * rodLen + bend * 96;
  const ctrlX = handX + Math.cos(baseAng - 0.1) * rodLen * 0.58;
  const ctrlY = handY + Math.sin(baseAng - 0.1) * rodLen * 0.58 + bend * 22;
  ctx.strokeStyle = '#4a2f22';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX - 16, handY + 10);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a1f';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  // The creel basket at his feet, fish tails poking out as it fills.
  drawCreel(ctx, 168, WY - 14, t);
  return { tipX, tipY, handX, handY };
}

export function drawCreel(ctx, x, baseY, t) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(-34, -44);
  ctx.lineTo(34, -44);
  ctx.lineTo(26, 0);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,18,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-33 + i * 2, -36 + i * 11);
    ctx.lineTo(33 - i * 2, -36 + i * 11);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -44, 30, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
  void t;
}
