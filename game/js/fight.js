// fight.js — the duel after the hook sets. Hold to reel and tension
// climbs; release and it falls. Keep the needle inside the green band
// and the fish tires; pin it in the red and the line parts; let it go
// slack too long and the fish shakes free. A/D leans against its runs.

import { gearTier } from './state.js';

export function startFight(g, sp, kg, bobberX) {
  const size = 0.55 + (kg / sp.kg[1]) * 0.75;
  return {
    species: sp,
    kg,
    x: bobberX,
    y: 392,
    dir: -1,
    tension: 0.42,
    stamina: 1,
    progress: 0.12, // 0 = far out, 1 = at the pier
    surge: 0,
    surgeAt: 1.1,
    slackTime: 0,
    redTime: 0,
    time: 0,
    size,
    wag: 0,
    result: null, // 'landed' | 'snapped' | 'escaped'
  };
}

export function safeBand(g) {
  const safe = gearTier(g, 'line').safe;
  const centre = 0.56;
  return { lo: centre - safe / 2, hi: centre + safe / 2 };
}

// input: {reeling, lean} — lean is -1, 0 or 1 from A/D or arrow keys.
// Returns an event string when something the player should hear happens.
export function updateFight(g, f, dt, input) {
  if (f.result) return null;
  f.time += dt;
  f.wag += dt * (7 + f.stamina * 6);
  const strength = f.species.fight * f.size;

  // The fish surges on its own rhythm; a fresh fish surges hardest.
  f.surgeAt -= dt;
  if (f.surgeAt <= 0) {
    f.surge = 0.55 + g.rng() * 0.75;
    f.surgeAt = 1.5 + g.rng() * 1.9 - f.stamina * 0.5;
    f.dir = g.rng() < 0.62 ? 1 : -1;
  }
  f.surge = Math.max(0, f.surge - dt * 0.85);

  // Tension physics: reeling loads the line, the fish loads it more,
  // leaning away from its run unloads it a little.
  let load = -0.34; // line relaxes when you give
  if (input.reeling) load += 0.62;
  load += f.surge * 0.5 * strength;
  load += input.lean * f.dir * 0.16;
  f.tension = clamp(f.tension + load * dt, 0, 1.12);

  const band = safeBand(g);
  const inBand = f.tension >= band.lo && f.tension <= band.hi;
  if (inBand) {
    // Good pressure tires the fish and walks it toward the pier.
    f.stamina -= dt * (0.085 + (input.reeling ? 0.05 : 0)) / (0.6 + strength * 0.55);
    f.progress += dt * (input.reeling ? 0.075 : 0.028);
    f.slackTime = 0;
    f.redTime = Math.max(0, f.redTime - dt * 2);
  } else if (f.tension > band.hi) {
    f.redTime += dt;
    f.progress += dt * 0.03;
    if (f.tension >= 1.05 || f.redTime > 1.15) {
      f.result = 'snapped';
      return 'snapped';
    }
  } else {
    f.slackTime += dt;
    f.stamina = Math.min(1, f.stamina + dt * 0.03);
    f.progress -= dt * 0.035;
    if (f.slackTime > 2.6) {
      f.result = 'escaped';
      return 'escaped';
    }
  }

  // Position: progress pulls the fish left toward the pier; surges
  // throw it sideways and toward the surface where it can be seen.
  const homeX = 880 - f.progress * 470;
  f.x += (homeX - f.x) * Math.min(1, dt * 1.6) + f.dir * f.surge * 130 * dt;
  f.x = clamp(f.x, 360, 1130);
  const surfaceY = 356 + (1 - f.stamina) * 60;
  f.y += (surfaceY + Math.sin(f.time * 2.6) * 26 - f.y) * Math.min(1, dt * 2.2);

  if (f.stamina <= 0 || f.progress >= 1) {
    f.stamina = Math.max(0, f.stamina);
    f.result = 'landed';
    return 'landed';
  }
  return inBand ? null : (f.tension > band.hi ? 'danger' : 'slack');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
