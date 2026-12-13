// state.js — one evening at Dusk Bay: the clock, the creel, the coins,
// the log book and the gear. All rules about what a fish is worth and
// what is likely to bite live here; drawing lives elsewhere.

import { SPECIES, SPOTS, PHASES, GEAR, speciesById, spotById } from './data.js';

// Small seeded RNG so demo scenes and screenshots are reproducible,
// while a normal evening still feels unscripted.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed) {
  const g = {
    rng: makeRng(seed),
    mode: 'idle', // idle | charging | flying | waiting | bite | fight | caught | shop | log
    returnMode: 'idle',
    spot: SPOTS[1],
    phaseIndex: 0,
    phase: PHASES[0],
    casts: 0,
    coins: 30,
    soldToday: 0,
    basket: [], // {speciesId, kg, price}
    log: {}, // speciesId -> {count, bestKg}
    gear: { rod: 0, line: 0, bait: 0 },
    message: 'Hold SPACE to charge your cast — release to throw.',
    messageUntil: 0,
    power: 0,
    bobber: null,
    visitor: null, // the fish nosing around the bobber
    biteAt: 0,
    nibbles: 0,
    fight: null,
    lastCatch: null,
    particles: [],
    ripples: [],
    shake: 0,
  };
  return g;
}

export function gearTier(g, trackId) {
  const track = GEAR.find((t) => t.id === trackId);
  return track.tiers[g.gear[trackId]];
}

export function basketValue(g) {
  return g.basket.reduce((sum, f) => sum + f.price, 0);
}

// What the day was worth so far: fish still in the creel plus fish sold.
export function dayValue(g) {
  return basketValue(g) + g.soldToday;
}

export function say(g, text, t, seconds = 3.2) {
  g.message = text;
  g.messageUntil = t + seconds;
}

// Advance the evening. Fishing is what moves the clock: every few casts
// the light drops a phase, and the night fish wake up.
export function advanceClock(g) {
  g.casts += 1;
  const next = Math.min(PHASES.length - 1, Math.floor(g.casts / 4));
  if (next !== g.phaseIndex) {
    g.phaseIndex = next;
    g.phase = PHASES[next];
    return PHASES[next].name;
  }
  return null;
}

// Which species is nosing at the bobber? Spot affinity, phase affinity,
// bait quality and cast distance all pull on the weights. A long cast
// into deep water is how the heavy, valuable fish are reached.
export function pickSpecies(g, castDistance) {
  const bait = gearTier(g, 'bait');
  const weights = SPECIES.map((sp) => {
    let w = (sp.spots[g.spot.id] || 0) * (sp.phases[g.phase.id] || 0);
    if (w <= 0) return 0;
    const rarity = sp.pricePerKg / 58; // 0.24 .. 1
    w *= 0.55 + castDistance * (0.35 + rarity * 0.9);
    w *= 1 + bait.rare * rarity;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return SPECIES[0];
  let roll = g.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[SPECIES.length - 1];
}

export function rollWeight(g, sp, castDistance) {
  const [lo, hi] = sp.kg;
  // Deeper casts skew heavy; the top of the range stays rare.
  const skew = Math.pow(g.rng(), 1.35 - castDistance * 0.45);
  return Math.round((lo + (hi - lo) * skew) * 100) / 100;
}

export function priceOf(sp, kg) {
  return Math.max(1, Math.round(sp.pricePerKg * kg));
}

export function recordCatch(g, sp, kg) {
  const entry = { speciesId: sp.id, kg, price: priceOf(sp, kg) };
  g.basket.push(entry);
  const row = g.log[sp.id] || { count: 0, bestKg: 0 };
  row.count += 1;
  row.bestKg = Math.max(row.bestKg, kg);
  g.log[sp.id] = row;
  g.lastCatch = { ...entry, species: sp, isBest: kg >= row.bestKg };
  return entry;
}

export function sellBasket(g) {
  const value = basketValue(g);
  g.coins += value;
  g.soldToday += value;
  const count = g.basket.length;
  g.basket = [];
  return { value, count };
}

// Buy the next tier of a gear track if the coins cover it.
export function buyGear(g, trackId) {
  const track = GEAR.find((t) => t.id === trackId);
  const level = g.gear[trackId];
  if (level >= track.tiers.length - 1) return { ok: false, why: 'already the best' };
  const next = track.tiers[level + 1];
  if (g.coins < next.cost) return { ok: false, why: `needs ${next.cost} coins` };
  g.coins -= next.cost;
  g.gear[trackId] = level + 1;
  return { ok: true, tier: next };
}

export function setSpot(g, spotId) {
  g.spot = spotById(spotId);
}

export function logRows(g) {
  return SPECIES.map((sp) => ({
    species: sp,
    count: g.log[sp.id]?.count || 0,
    bestKg: g.log[sp.id]?.bestKg || 0,
  }));
}

export { speciesById };
