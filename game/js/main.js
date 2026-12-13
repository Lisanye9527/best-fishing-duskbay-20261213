// main.js — the evening's flow: charge and cast, read the bobber,
// strike on the splash, fight the fish home, then sell, upgrade and
// cast again as the light fades. Keyboard and mouse both play.

import { VIEW, SPOTS, PHASES, speciesById } from './data.js';
import { drawBackdrop, drawAngler } from './scene.js';
import { drawFish, makeSchool, updateSchool, drawSchool } from './fish.js';
import {
  createGame, gearTier, pickSpecies, rollWeight, recordCatch,
  sellBasket, buyGear, setSpot, advanceClock, say, dayValue,
} from './state.js';
import { startFight, updateFight } from './fight.js';
import {
  drawHud, drawHintBar, drawPowerMeter, drawFightBars,
  drawCatchCard, drawShopAndLog, drawSpotTabs,
} from './panels.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const demoScene = params.get('scene');
const seed = Number(params.get('seed')) || (demoScene ? 20261213 : (Date.now() % 100000000));
const g = createGame(seed);
const school = makeSchool(g.rng, ['darter', 'perch', 'bream', 'pike'].map(speciesById));

let now = 0;
let lastFrame = performance.now();
const keys = { lean: 0, held: false };
let chargeDir = 1;
let fly = null;
let waitTimer = 0;
let nextNibble = 0;
let biteWindow = 0;
let statusEl = document.getElementById('status');

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function splash(x, y, n, colour = 'rgba(225,248,255,0.95)', power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (g.rng() - 0.5) * 1.7;
    const v = (90 + g.rng() * 210) * power;
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.55 + g.rng() * 0.5, age: 0, r: 2 + g.rng() * 3.4, colour,
    });
  }
  g.ripples.push({ x, y: y + 4, r: 8, max: 64 * power + 30, age: 0 });
}

function updateParticles(dt) {
  for (const p of g.particles) {
    p.age += dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const r of g.ripples) {
    r.age += dt;
    r.r += dt * 74;
  }
  g.ripples = g.ripples.filter((r) => r.r < r.max);
}

function beginCharge() {
  if (g.mode !== 'idle') return;
  g.mode = 'charging';
  g.power = 0;
  chargeDir = 1;
}

function releaseCast() {
  if (g.mode !== 'charging') return;
  const cast = gearTier(g, 'rod').cast;
  const targetX = Math.min(1145, 445 + g.power * cast * 600);
  fly = { t: 0, dur: 0.72 + g.power * 0.3, fromX: 520, fromY: 150, toX: targetX, toY: VIEW.waterY + 8, distance: g.power * cast };
  g.mode = 'flying';
  g.bobber = { x: fly.fromX, y: fly.fromY, dip: 0 };
}

function landBobber() {
  const distance = Math.min(1, fly.distance);
  g.mode = 'waiting';
  g.bobber = { x: fly.toX, y: VIEW.waterY + 8, dip: 0 };
  const sp = pickSpecies(g, distance);
  const bait = gearTier(g, 'bait');
  g.visitor = {
    species: sp,
    x: Math.min(1210, fly.toX + 330),
    y: 470 + g.rng() * 90,
    distance,
    kg: rollWeight(g, sp, distance),
  };
  waitTimer = 0;
  g.nibbles = 0;
  nextNibble = 0.9 + g.rng() * 1.4;
  g.biteAt = (3.4 + g.rng() * 3.6) / bait.bite;
  splash(fly.toX, VIEW.waterY + 4, 16, 'rgba(225,248,255,0.9)', 0.7);
  fly = null;
}

function startBite() {
  g.mode = 'bite';
  biteWindow = Math.max(0.62, 1.0 - g.visitor.species.fight * 0.22);
  g.bobber.dip = 16;
  splash(g.bobber.x, VIEW.waterY + 2, 30, 'rgba(255,240,210,0.95)', 1.15);
  say(g, 'It took the bait — STRIKE!', now, 1.2);
  announce('A fish took the bait. Strike now.');
}

function strike() {
  if (g.mode === 'bite') {
    const v = g.visitor;
    g.fight = startFight(g, v.species, v.kg, g.bobber.x);
    g.mode = 'fight';
    splash(g.bobber.x, VIEW.waterY + 2, 36, 'rgba(225,248,255,0.95)', 1.3);
    say(g, `${v.species.name} on the line! Keep tension in the green.`, now, 2.6);
    announce(`${v.species.name} hooked. Hold to reel, release to ease.`);
  } else if (g.mode === 'waiting') {
    // Striking at a nibble spooks the fish — reading the bobber matters.
    say(g, 'Too soon — that was only a nibble. It spooked.', now);
    endCast();
  }
}

function endCast() {
  g.mode = 'idle';
  g.bobber = null;
  g.visitor = null;
  g.fight = null;
  const phaseName = advanceClock(g);
  if (phaseName) say(g, `${phaseName} settles over the bay. New fish are waking.`, now, 3.6);
}

function finishFight(result) {
  const f = g.fight;
  if (result === 'landed') {
    recordCatch(g, f.species, f.kg);
    g.mode = 'caught';
    g.bobber = null;
    g.visitor = null;
    splash(360, VIEW.waterY + 2, 42, 'rgba(255,240,210,0.95)', 1.4);
    announce(`Landed a ${f.species.name}, ${f.kg.toFixed(2)} kilograms.`);
    const phaseName = advanceClock(g);
    if (phaseName) setTimeout(() => say(g, `${phaseName} — the bay changes its mood.`, now, 3.4), 400);
  } else if (result === 'snapped') {
    say(g, 'The line snapped! Ease off when the needle hits red.', now, 3.6);
    announce('The line snapped.');
    endCast();
  } else {
    say(g, 'It shook free in the slack. Keep steady pressure.', now, 3.6);
    announce('The fish escaped.');
    endCast();
  }
}

function press() {
  keys.held = true;
  if (g.mode === 'idle') beginCharge();
  else if (g.mode === 'waiting' || g.mode === 'bite') strike();
  else if (g.mode === 'caught') { g.mode = 'idle'; g.fight = null; }
}

function release() {
  keys.held = false;
  if (g.mode === 'charging') releaseCast();
}

function togglePanel(mode) {
  if (g.mode === mode) {
    g.mode = g.returnMode || 'idle';
  } else if (['idle', 'caught'].includes(g.mode)) {
    g.returnMode = g.mode;
    g.mode = mode;
  }
}

function doSell() {
  if (!g.basket.length) { say(g, 'The creel is empty — catch something first.', now); return; }
  const { value, count } = sellBasket(g);
  say(g, `Sold ${count} fish for ${value} coins.`, now);
  announce(`Sold ${count} fish for ${value} coins.`);
}

function doBuy(trackId) {
  const res = buyGear(g, trackId);
  if (res.ok) say(g, `${res.tier.name} is yours. ${res.tier.blurb}`, now, 3.4);
  else say(g, `Cannot buy that yet — ${res.why}.`, now);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); }
  else if (e.key === '1' || e.key === '2' || e.key === '3') {
    if (g.mode === 'idle') {
      setSpot(g, SPOTS[Number(e.key) - 1].id);
      say(g, `${g.spot.name}: ${g.spot.blurb}`, now, 3.4);
    }
  } else if (e.key === 'b' || e.key === 'B') togglePanel('shop');
  else if (e.key === 'l' || e.key === 'L') togglePanel('log');
  else if (e.key === 'Escape') { if (g.mode === 'shop' || g.mode === 'log') g.mode = g.returnMode || 'idle'; }
  else if (e.key === 'Enter' && g.mode === 'caught') { g.mode = 'idle'; g.fight = null; }
  else if ((e.key === 's' || e.key === 'S') && g.mode === 'shop') doSell();
  else if (g.mode === 'shop' && (e.key === 'r' || e.key === 'R')) doBuy('rod');
  else if (g.mode === 'shop' && (e.key === 'n' || e.key === 'N')) doBuy('line');
  else if (g.mode === 'shop' && (e.key === 't' || e.key === 'T')) doBuy('bait');
  else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.lean = -1;
  else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.lean = 1;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
  if (['a', 'A', 'd', 'D', 'ArrowLeft', 'ArrowRight'].includes(e.key)) keys.lean = 0;
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((e.clientY - rect.top) / rect.height) * VIEW.h,
  };
}
const inRect = (p, r) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('mousedown', (e) => {
  const p = canvasPoint(e);
  if (g.mode === 'shop' || g.mode === 'log') {
    if (inRect(p, g.shopSellRect)) { doSell(); return; }
    for (const card of g.shopCardRects || []) {
      if (inRect(p, card)) { doBuy(card.trackId); return; }
    }
    return;
  }
  if (g.mode === 'idle' && p.y >= 88 && p.y <= 124) {
    for (let i = 0; i < 3; i++) {
      if (p.x >= 356 + i * 196 && p.x <= 356 + i * 196 + 182) {
        setSpot(g, SPOTS[i].id);
        say(g, `${g.spot.name}: ${g.spot.blurb}`, now, 3.4);
        return;
      }
    }
  }
  press();
});
window.addEventListener('mouseup', release);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); press(); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); release(); }, { passive: false });

function update(dt) {
  now += dt;
  updateSchool(school, dt, now);
  updateParticles(dt);
  if (demoScene) return; // demo scenes hold their pose; water still moves

  if (g.mode === 'charging') {
    g.power += chargeDir * dt * 0.85;
    if (g.power >= 1) { g.power = 1; chargeDir = -1; }
    if (g.power <= 0) { g.power = 0; chargeDir = 1; }
  } else if (g.mode === 'flying' && fly) {
    fly.t += dt;
    const k = Math.min(1, fly.t / fly.dur);
    g.bobber.x = fly.fromX + (fly.toX - fly.fromX) * k;
    g.bobber.y = fly.fromY + (fly.toY - fly.fromY) * k - Math.sin(k * Math.PI) * (150 + g.power * 90);
    if (k >= 1) landBobber();
  } else if (g.mode === 'waiting') {
    waitTimer += dt;
    const v = g.visitor;
    // The visitor cruises in and circles under the bobber.
    const tx = g.bobber.x + Math.sin(waitTimer * 0.9) * 66;
    const ty = VIEW.waterY + 74 + Math.sin(waitTimer * 1.7) * 16;
    v.x += (tx - v.x) * Math.min(1, dt * 0.85);
    v.y += (ty - v.y) * Math.min(1, dt * 1.4);
    g.bobber.dip = Math.max(0, g.bobber.dip - dt * 26);
    if (waitTimer >= nextNibble && waitTimer < g.biteAt - 0.35) {
      g.nibbles += 1;
      g.bobber.dip = 7;
      g.ripples.push({ x: g.bobber.x, y: VIEW.waterY + 12, r: 6, max: 52, age: 0 });
      nextNibble = waitTimer + 0.8 + g.rng() * 1.5;
    }
    if (waitTimer >= g.biteAt) startBite();
  } else if (g.mode === 'bite') {
    biteWindow -= dt;
    if (biteWindow <= 0) {
      say(g, 'It felt the hook and spat the bait. Watch for the splash.', now);
      endCast();
    }
  } else if (g.mode === 'fight' && g.fight) {
    const event = updateFight(g, g.fight, dt, { reeling: keys.held, lean: keys.lean });
    if (g.fight.surge > 0.75 && g.rng() < dt * 7) {
      splash(g.fight.x, VIEW.waterY + 2, 10, 'rgba(225,248,255,0.9)', 0.9);
    }
    if (event === 'landed' || event === 'snapped' || event === 'escaped') finishFight(event);
  }
}

function rodPose() {
  if (g.mode === 'charging') return { bend: 0.12 + g.power * 0.3, aim: 0.25 + g.power * 0.65 };
  if (g.mode === 'flying') return { bend: 0.1, aim: 0.75 };
  if (g.mode === 'fight' || g.mode === 'cover') return { bend: 0.38 + (g.fight?.tension || 0.5) * 0.58, aim: 0.05 };
  if (g.mode === 'bite') return { bend: 0.42, aim: 0.1 };
  return { bend: 0.08, aim: 0.18 };
}

function drawLineAndBobber(tip) {
  const wy = VIEW.waterY;
  ctx.save();
  ctx.strokeStyle = 'rgba(238,246,255,0.92)';
  ctx.lineWidth = 2;
  if (g.mode === 'fight' || g.mode === 'cover') {
    const f = g.fight;
    const vib = (f.tension - 0.55) * 7;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo(
      (tip.tipX + f.x) / 2, (tip.tipY + f.y) / 2 + vib * Math.sin(now * 34),
      f.x + f.species.len * f.size * 0.42, f.y - 6,
    );
    ctx.stroke();
  } else if (g.bobber) {
    const b = g.bobber;
    const sag = g.mode === 'flying' ? 26 : 58;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + b.x) / 2, Math.max(tip.tipY, b.y) + sag, b.x, b.y);
    ctx.stroke();
    if (g.mode !== 'flying') {
      // Leader down to the hook, where the visitor is reading the bait.
      ctx.strokeStyle = 'rgba(238,246,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y + 6);
      ctx.lineTo(b.x + Math.sin(now * 1.8) * 7, b.y + 58);
      ctx.stroke();
    }
    // The bobber: red top, white belly, tilting with the dip.
    const bobY = b.y + Math.sin(now * 2.6) * 2.4 + (b.dip || 0);
    ctx.save();
    ctx.translate(b.x, bobY);
    ctx.rotate(Math.sin(now * 2.2) * 0.14 + (b.dip || 0) * 0.02);
    ctx.fillStyle = '#f2f4f6';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -22, 4, 13);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -24, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (g.mode === 'bite') {
      ctx.font = '800 54px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#7a2c14';
      ctx.lineWidth = 6;
      const pulse = 1 + Math.sin(now * 16) * 0.12;
      ctx.save();
      ctx.translate(b.x, wy - 64);
      ctx.scale(pulse, pulse);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  } else {
    // Idle: bobber dangling from the rod tip over the pier water.
    const bx = tip.tipX + Math.sin(now * 1.6) * 5;
    const by = tip.tipY + 92;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(bx, by + 8, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f4f6';
    ctx.beginPath();
    ctx.arc(bx, by + 8, 9, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function draw() {
  drawBackdrop(ctx, g, now);
  drawSchool(ctx, school, now);
  // The visitor circling the bait, readable under the surface.
  if ((g.mode === 'waiting' || g.mode === 'bite') && g.visitor) {
    const v = g.visitor;
    const dir = v.x < g.bobber.x ? 1 : -1;
    drawFish(ctx, v.species, v.x, v.y, dir, {
      scale: 0.55 + (v.kg / v.species.kg[1]) * 0.55,
      wag: now * 5,
      alpha: 0.92,
    });
  }
  // The hooked fish, thrashing near the surface.
  if ((g.mode === 'fight' || g.mode === 'cover') && g.fight) {
    const f = g.fight;
    drawFish(ctx, f.species, f.x, f.y, f.dir, {
      scale: f.size * 1.12,
      wag: now * 9,
      angle: Math.sin(now * 5.2) * 0.16,
    });
    if (Math.sin(now * 3.1) > 0.55) splash(f.x + 40, VIEW.waterY + 2, 2, 'rgba(225,248,255,0.85)', 0.8);
  }
  // Ripples and spray.
  ctx.save();
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(220,245,255,${0.55 * (1 - r.r / r.max)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const pose = rodPose();
  const tip = drawAngler(ctx, now, pose.bend, pose.aim);
  drawLineAndBobber(tip);

  drawHud(ctx, g);
  if (g.mode === 'idle') drawSpotTabs(ctx, g);
  if (g.mode === 'charging') drawPowerMeter(ctx, g);
  if (g.mode === 'fight') drawFightBars(ctx, g);
  if (g.mode === 'caught') drawCatchCard(ctx, g, now);
  if (g.mode === 'shop' || g.mode === 'log') drawShopAndLog(ctx, g, now);
  drawHintBar(ctx, g, now);
}

function frame(tms) {
  const dt = Math.min(0.05, (tms - lastFrame) / 1000);
  lastFrame = tms;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- Demo scenes -------------------------------------------------------
// Real game states, entered with ?scene=cover|fight|catch|shop, so the
// screenshots are honest renders and players can peek at each moment.
// The evening is pre-filled the way a good session would leave it.
function demoEvening() {
  g.phaseIndex = 1;
  g.phase = PHASES[1];
  g.coins = 124;
  g.soldToday = 86;
  g.gear = { rod: 1, line: 1, bait: 1 };
  const catches = [
    ['darter', 0.62], ['perch', 1.24], ['bream', 1.86], ['darter', 0.48],
    ['pike', 2.41], ['perch', 0.97], ['bream', 2.18],
  ];
  for (const [id, kg] of catches) recordCatch(g, speciesById(id), kg);
  g.log.eel = { count: 1, bestKg: 1.12 };
  g.casts = 6;
}

function setupDemo() {
  if (!demoScene) return;
  demoEvening();
  if (demoScene === 'cover' || demoScene === 'fight') {
    setSpot(g, 'reef');
    const sp = speciesById('moon');
    g.fight = startFight(g, sp, 6.84, 905);
    Object.assign(g.fight, {
      x: demoScene === 'cover' ? 905 : 812,
      y: demoScene === 'cover' ? 372 : 402,
      dir: 1, tension: demoScene === 'cover' ? 0.66 : 0.58,
      stamina: demoScene === 'cover' ? 0.62 : 0.44,
      progress: 0.34, size: 1.18, surge: 0.7,
    });
    g.mode = demoScene === 'cover' ? 'cover' : 'fight';
    say(g, demoScene === 'cover'
      ? `Moonwhisker on the line — creel of ${g.basket.length}, day worth ${dayValue(g)}c and counting!`
      : 'Keep the needle in the green — ease off on its runs!', 0, 9999);
    splash(g.fight.x + 60, VIEW.waterY + 2, 26, 'rgba(255,240,210,0.95)', 1.2);
    splash(g.fight.x - 70, VIEW.waterY + 2, 16, 'rgba(225,248,255,0.9)', 0.9);
  } else if (demoScene === 'catch') {
    setSpot(g, 'reef');
    const sp = speciesById('pike');
    recordCatch(g, sp, 3.84);
    g.mode = 'caught';
    say(g, 'A copperfin heavy enough to bend the cedar rod double.', 0, 9999);
  } else if (demoScene === 'shop') {
    g.mode = 'shop';
    g.returnMode = 'idle';
    say(g, 'Sell the creel, upgrade the gear, chase the night fish.', 0, 9999);
  }
  // Freeze the demo clock at a photogenic moment.
  now = 7.35;
}

setupDemo();
requestAnimationFrame(frame);
