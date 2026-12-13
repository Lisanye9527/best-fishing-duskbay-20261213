// panels.js — everything the player reads: the top HUD (creel count,
// day value, coins, phase, spot), the tension and stamina bars during
// a fight, the catch card, and the shop + log book overlay.

import { GEAR, VIEW } from './data.js';
import { drawFish } from './fish.js';
import { basketValue, dayValue, logRows } from './state.js';
import { safeBand } from './fight.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function panel(ctx, x, y, w, h, fill = 'rgba(16,20,40,0.88)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,205,150,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function creelIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#c98a4a';
  ctx.beginPath();
  ctx.moveTo(-15, -9);
  ctx.lineTo(15, -9);
  ctx.lineTo(11, 13);
  ctx.lineTo(-11, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,42,18,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(14, -2);
  ctx.moveTo(-12.5, 6);
  ctx.lineTo(12.5, 6);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -9, 13, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  // A tail poking out of the creel.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(2, -10);
  ctx.lineTo(13, -21);
  ctx.lineTo(15, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function coinIcon(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#b9822e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'c', x, y + 1, 14, '#8a5a14', 'center', 800);
  ctx.restore();
}

export function drawHud(ctx, g) {
  panel(ctx, 16, 14, VIEW.w - 32, 62, 'rgba(14,18,38,0.82)');
  text(ctx, 'DUSK BAY FISHING', 36, 46, 27, '#ffe3ae', 'left', 800);
  creelIcon(ctx, 352, 46);
  text(ctx, `CREEL ${g.basket.length}`, 376, 46, 25, '#ffffff');
  coinIcon(ctx, 560, 46);
  text(ctx, `DAY VALUE ${dayValue(g)}c`, 582, 46, 25, '#ffd166');
  text(ctx, `COINS ${g.coins}`, 850, 46, 25, '#bfe8ff');
  text(ctx, `${g.phase.clock} · ${g.phase.name}`, VIEW.w - 36, 34, 21, '#ffb37a', 'right');
  text(ctx, g.spot.name, VIEW.w - 36, 60, 21, '#ffffff', 'right');
}

export function drawHintBar(ctx, g, t) {
  panel(ctx, 16, VIEW.h - 58, VIEW.w - 32, 44, 'rgba(14,18,38,0.78)');
  const hints = {
    idle: 'HOLD Space / mouse: charge cast · release: throw    1/2/3: spot    B: shop    L: log',
    charging: 'Release to cast — farther casts reach deeper, heavier fish!',
    flying: 'Watch the bobber…',
    waiting: 'Read the bobber: small dips are nibbles. Strike only on the big splash!',
    bite: 'NOW! Press Space / click to strike!',
    fight: 'HOLD Space / mouse to reel · release to ease · A/D lean against its runs · keep tension in the green',
    caught: 'Enter / click: back to the pier    B: shop    L: log',
    shop: 'Click a card or press R / N / T to buy · S: sell the creel · B or Esc: close',
    log: 'L or Esc: close the log book',
  };
  text(ctx, hints[g.mode] || hints.idle, VIEW.w / 2, VIEW.h - 36, 20, '#e8ecff', 'center', 600);
  if (g.message && t < g.messageUntil && !['fight', 'shop', 'log'].includes(g.mode)) {
    const w = Math.min(880, 30 + g.message.length * 11.5);
    panel(ctx, (VIEW.w - w) / 2, 92, w, 46, 'rgba(20,26,52,0.9)');
    text(ctx, g.message, VIEW.w / 2, 116, 22, '#ffe3ae', 'center');
  }
}

export function drawPowerMeter(ctx, g) {
  const x = 430;
  const y = 150;
  const w = 420;
  panel(ctx, x - 18, y - 34, w + 36, 84);
  text(ctx, 'CAST POWER', x + w / 2, y - 14, 19, '#ffe3ae', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y + 4, w, 24, 12);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c8dc');
  grad.addColorStop(0.65, '#ffd166');
  grad.addColorStop(1, '#f2762e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y + 4, Math.max(24, w * g.power), 24, 12);
  ctx.fill();
  text(ctx, g.power > 0.82 ? 'DEEP WATER!' : g.power > 0.5 ? 'good water' : 'the shallows', x + w / 2, y + 44, 17, '#bfe8ff', 'center', 600);
}

export function drawFightBars(ctx, g) {
  const f = g.fight;
  if (!f) return;
  const x = 340;
  const w = 600;
  const y = 108;
  panel(ctx, x - 20, y - 36, w + 40, 122);
  text(ctx, `${f.species.name} · ${f.kg.toFixed(2)} kg`, x + w / 2, y - 16, 23, '#ffffff', 'center', 800);
  // Tension bar with the safe green band from the equipped line.
  const band = safeBand(g);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y + 2, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(80,220,130,0.85)';
  ctx.fillRect(x + w * band.lo, y + 2, w * (band.hi - band.lo), 26);
  ctx.fillStyle = 'rgba(242,90,70,0.8)';
  ctx.fillRect(x + w * 0.9, y + 2, w * 0.1, 26);
  const nx = x + w * Math.min(1, f.tension);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#14203a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(nx, y - 4);
  ctx.lineTo(nx - 10, y - 20);
  ctx.lineTo(nx + 10, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(nx - 2.4, y, 4.8, 30);
  text(ctx, 'LINE TENSION', x, y + 44, 16, '#bfe8ff', 'left', 700);
  const mood = f.tension > band.hi ? 'TOO TIGHT — EASE OFF!' : f.tension < band.lo ? 'SLACK — REEL!' : 'PERFECT PRESSURE';
  text(ctx, mood, x + w, y + 44, 17, f.tension > band.hi ? '#ff9a8a' : f.tension < band.lo ? '#ffd166' : '#8affb0', 'right', 800);
  // Fish stamina.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y + 56, w, 18, 9);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#f2762e');
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y + 56, Math.max(18, w * f.stamina), 18, 9);
  ctx.fill();
  text(ctx, 'FISH STAMINA', x + w / 2, y + 66, 14, '#241a10', 'center', 800);
}

export function drawCatchCard(ctx, g, t) {
  const c = g.lastCatch;
  if (!c) return;
  const w = 620;
  const h = 372;
  const x = (VIEW.w - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h, 'rgba(16,22,46,0.94)');
  text(ctx, 'LANDED!', VIEW.w / 2, y + 36, 40, '#ffd166', 'center', 800);
  // The fish itself, large, still flapping.
  drawFish(ctx, c.species, VIEW.w / 2, y + 152, 1, {
    scale: 1.9,
    wag: t * 6,
  });
  text(ctx, c.species.name, VIEW.w / 2, y + 216, 34, '#ffffff', 'center', 800);
  text(ctx, c.species.note, VIEW.w / 2, y + 248, 18, '#bfe8ff', 'center', 600);
  const stats = [
    [`${c.kg.toFixed(2)} kg`, 'weight'],
    [`${c.price} coins`, 'market price'],
    [`${g.basket.length} fish · ${basketValue(g)}c`, 'in the creel'],
  ];
  stats.forEach(([big, small], i) => {
    const cx = x + 118 + i * 192;
    panel(ctx, cx - 88, y + 272, 176, 72, 'rgba(255,255,255,0.07)');
    text(ctx, big, cx, y + 298, 24, '#ffe3ae', 'center', 800);
    text(ctx, small, cx, y + 326, 15, '#9fb4d8', 'center', 600);
  });
  if (c.isBest && g.log[c.species.id].count > 1) {
    text(ctx, 'New personal best!', VIEW.w / 2, y + h - 14, 18, '#8affb0', 'center', 800);
  }
}

const BUY_KEYS = { rod: 'R', line: 'N', bait: 'T' };

export function drawShopAndLog(ctx, g, t) {
  panel(ctx, 56, 96, VIEW.w - 112, 512, 'rgba(14,19,42,0.95)');
  text(ctx, 'BAY SHOP', 96, 140, 34, '#ffe3ae', 'left', 800);
  coinIcon(ctx, 330, 140);
  text(ctx, `${g.coins} coins`, 352, 140, 24, '#ffd166');
  text(ctx, `Creel: ${g.basket.length} fish worth ${basketValue(g)}c`, 560, 140, 22, '#ffffff');
  text(ctx, `DAY VALUE ${dayValue(g)}c`, VIEW.w - 96, 140, 26, '#8affb0', 'right', 800);

  // Sell button.
  const sell = { x: 96, y: 166, w: 330, h: 52 };
  ctx.fillStyle = g.basket.length ? '#2e7a4e' : 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(sell.x, sell.y, sell.w, sell.h, 12);
  ctx.fill();
  text(ctx, g.basket.length ? `SELL CREEL  +${basketValue(g)}c   [S]` : 'CREEL EMPTY — GO FISH', sell.x + sell.w / 2, sell.y + 27, 21, '#ffffff', 'center', 800);
  g.shopSellRect = sell;

  // Gear cards: current tier, next tier, what changes, price.
  g.shopCardRects = [];
  GEAR.forEach((track, i) => {
    const level = g.gear[track.id];
    const cur = track.tiers[level];
    const next = track.tiers[level + 1];
    const cx = 96 + i * 252;
    const cy = 238;
    const cw = 236;
    const ch = 336;
    panel(ctx, cx, cy, cw, ch, 'rgba(255,255,255,0.06)');
    text(ctx, track.name.toUpperCase(), cx + cw / 2, cy + 30, 21, '#bfe8ff', 'center', 800);
    drawGearIcon(ctx, track.id, cx + cw / 2, cy + 80, level);
    text(ctx, cur.name, cx + cw / 2, cy + 130, 22, '#ffffff', 'center', 800);
    text(ctx, `tier ${level + 1} of 3`, cx + cw / 2, cy + 154, 15, '#9fb4d8', 'center', 600);
    wrapText(ctx, cur.blurb, cx + cw / 2, cy + 180, cw - 28, 16, '#d8e2f5');
    if (next) {
      ctx.strokeStyle = 'rgba(255,205,150,0.4)';
      ctx.beginPath();
      ctx.moveTo(cx + 18, cy + 222);
      ctx.lineTo(cx + cw - 18, cy + 222);
      ctx.stroke();
      text(ctx, `Next: ${next.name}`, cx + cw / 2, cy + 242, 18, '#ffe3ae', 'center', 800);
      wrapText(ctx, next.blurb, cx + cw / 2, cy + 264, cw - 28, 15, '#bfe8ff');
      const afford = g.coins >= next.cost;
      ctx.fillStyle = afford ? '#c96f2e' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.roundRect(cx + 26, cy + ch - 46, cw - 52, 38, 10);
      ctx.fill();
      text(ctx, `BUY ${next.cost}c  [${BUY_KEYS[track.id]}]`, cx + cw / 2, cy + ch - 26, 19, '#ffffff', 'center', 800);
      g.shopCardRects.push({ trackId: track.id, x: cx + 26, y: cy + ch - 46, w: cw - 52, h: 38 });
    } else {
      text(ctx, 'BEST IN THE BAY', cx + cw / 2, cy + 272, 19, '#8affb0', 'center', 800);
    }
  });

  // Log book on the right: every species, caught count, best weight.
  const lx = 876;
  text(ctx, 'LOG BOOK', lx, 196, 24, '#ffe3ae', 'left', 800);
  logRows(g).forEach((row, i) => {
    const ry = 238 + i * 58;
    const caught = row.count > 0;
    drawFish(ctx, row.species, lx + 52, ry, 1, {
      scale: 0.52,
      wag: t * 3 + i,
      alpha: caught ? 1 : 0.35,
      silhouette: !caught,
    });
    text(ctx, caught ? row.species.name : '??? not yet caught', lx + 116, ry - 10, 18, caught ? '#ffffff' : '#7d8db0', 'left', 700);
    text(ctx, caught ? `caught ${row.count} · best ${row.bestKg.toFixed(2)} kg` : 'hint: ' + row.species.latin + ', out after dark', lx + 116, ry + 14, 14.5, '#9fb4d8', 'left', 600);
  });
}

function drawGearIcon(ctx, id, x, y, level) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (id === 'rod') {
    ctx.strokeStyle = ['#a8763e', '#7a4a2a', '#3a4a6b'][level];
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-52, 30);
    ctx.quadraticCurveTo(6, -34, 58, -40);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,240,255,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(58, -40);
    ctx.lineTo(58, 6);
    ctx.stroke();
    ctx.fillStyle = '#f2762e';
    ctx.beginPath();
    ctx.arc(58, 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath();
    ctx.arc(-38, 26, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'line') {
    ctx.strokeStyle = '#c9a24a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ['#d8c8a8', '#bfe8ff', '#e6eaff'][level];
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 26 - i * 6, 0.4, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(30, 18);
    ctx.quadraticCurveTo(58, 30, 62, 48);
    ctx.stroke();
  } else {
    // A little jar of bait / glowing lure.
    ctx.fillStyle = 'rgba(190,225,240,0.35)';
    ctx.strokeStyle = 'rgba(220,245,255,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-26, -22, 52, 58, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-28, -34, 56, 13);
    const colours = ['#e8d9a8', '#f2a0a0', '#8affd8'];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = colours[level];
      ctx.beginPath();
      ctx.arc(-15 + (i % 3) * 15, 2 + Math.floor(i / 3) * 15, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (level === 2) {
      const g = ctx.createRadialGradient(0, 12, 2, 0, 12, 52);
      g.addColorStop(0, 'rgba(140,255,216,0.55)');
      g.addColorStop(1, 'rgba(140,255,216,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 12, 52, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function wrapText(ctx, str, cx, y, maxW, size, colour) {
  ctx.save();
  ctx.font = `600 ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, cx, y + i * (size + 5), size, colour, 'center', 600));
  ctx.restore();
}

export function drawSpotTabs(ctx, g) {
  const labels = ['1 REEF ROCKS', '2 OLD PIER', '3 REED BAY'];
  labels.forEach((label, i) => {
    const x = 356 + i * 196;
    const active = g.spot.id === ['reef', 'pier', 'reeds'][i];
    ctx.fillStyle = active ? 'rgba(201,111,46,0.92)' : 'rgba(14,18,38,0.72)';
    ctx.strokeStyle = 'rgba(255,205,150,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x, 88, 182, 36, 18);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x + 91, 107, 17, '#ffffff', 'center', 800);
  });
}
