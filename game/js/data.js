// data.js — species, spots, day phases and gear for Dusk Bay Fishing.
// Everything the balance of the game is built from lives here as plain tables,
// so the play logic never hard-codes a fish, a price or a spot.

export const VIEW = { w: 1280, h: 720, waterY: 302 };

// Six original species. body/belly/fin drive the procedural fish painter in
// fish.js; pattern picks the markings; spots/phases are affinity weights that
// decide what is likely to bite where, and when.
export const SPECIES = [
  {
    id: 'darter', name: 'Sunset Darter', latin: 'the quick one',
    kg: [0.2, 0.9], pricePerKg: 14, fight: 0.35, len: 74,
    body: '#f2a541', belly: '#ffe3ae', fin: '#d96f32', stripe: '#b84a2b',
    pattern: 'bands', spots: { reef: 3, pier: 2, reeds: 1 },
    phases: { golden: 4, dusk: 2, twilight: 1, night: 0 },
    note: 'Darts at the bobber, bites fast and early.',
  },
  {
    id: 'perch', name: 'Mossback Perch', latin: 'the patient one',
    kg: [0.5, 1.8], pricePerKg: 18, fight: 0.55, len: 96,
    body: '#5d8a4e', belly: '#d8e6b0', fin: '#3e6338', stripe: '#2f4d2a',
    pattern: 'bars', spots: { reef: 1, pier: 2, reeds: 4 },
    phases: { golden: 2, dusk: 3, twilight: 2, night: 1 },
    note: 'Holds in the reeds and nibbles twice before it commits.',
  },
  {
    id: 'bream', name: 'Pearlscale Bream', latin: 'the round one',
    kg: [0.8, 2.6], pricePerKg: 26, fight: 0.6, len: 108,
    body: '#c9d6dd', belly: '#ffffff', fin: '#8fb4c4', stripe: '#7d9fb0',
    pattern: 'scales', spots: { reef: 2, pier: 4, reeds: 1 },
    phases: { golden: 3, dusk: 3, twilight: 1, night: 0 },
    note: 'Deep-bodied and heavy for its length; sells well.',
  },
  {
    id: 'pike', name: 'Copperfin Pike', latin: 'the ambusher',
    kg: [1.2, 4.2], pricePerKg: 34, fight: 0.85, len: 138,
    body: '#7a6a3f', belly: '#e8d9a8', fin: '#c96f2e', stripe: '#574a28',
    pattern: 'spots', spots: { reef: 4, pier: 1, reeds: 2 },
    phases: { golden: 1, dusk: 3, twilight: 3, night: 1 },
    note: 'Lunges from the rocks; surges hard when first hooked.',
  },
  {
    id: 'eel', name: 'Lantern Eel', latin: 'the glowing one',
    kg: [0.6, 2.2], pricePerKg: 44, fight: 0.75, len: 132,
    body: '#2e4a6b', belly: '#9fd8e8', fin: '#57c8dc', stripe: '#bdf3ff',
    pattern: 'glow', spots: { reef: 2, pier: 3, reeds: 1 },
    phases: { golden: 0, dusk: 1, twilight: 3, night: 5 },
    note: 'Only rises after dark, lit by its own pale lamps.',
  },
  {
    id: 'moon', name: 'Moonwhisker', latin: 'the old one',
    kg: [3.5, 9.5], pricePerKg: 58, fight: 1.25, len: 176,
    body: '#4a4e7a', belly: '#cfd4f2', fin: '#8a90c8', stripe: '#2c2f52',
    pattern: 'whiskers', spots: { reef: 3, pier: 1, reeds: 2 },
    phases: { golden: 0, dusk: 1, twilight: 2, night: 4 },
    note: 'The bay elder. Long whiskers, longer memory, biggest price.',
  },
];

export const SPOTS = [
  {
    id: 'reef', name: 'Reef Rocks', key: '1',
    blurb: 'Deep water off the rocks — pike and elders, snaggy bottom.',
    depth: 1.15, snag: 0.10,
  },
  {
    id: 'pier', name: 'Old Pier', key: '2',
    blurb: 'Bream under the planks; steady bites all evening.',
    depth: 0.9, snag: 0.03,
  },
  {
    id: 'reeds', name: 'Reed Bay', key: '3',
    blurb: 'Shallow and quiet — perch country, gentle fights.',
    depth: 0.72, snag: 0.05,
  },
];

// The evening advances as you fish. Each phase re-lights the bay and
// re-weights which species are awake.
export const PHASES = [
  { id: 'golden', name: 'Golden Hour', clock: '18:10', skyTop: '#3d4a7a', skyMid: '#c96f4a', skyLow: '#ffb35c', sun: '#ffd98a', sunY: 238, water: '#2e6b7a', deep: '#123a4a', glow: 0.9 },
  { id: 'dusk', name: 'Dusk', clock: '19:05', skyTop: '#2c3464', skyMid: '#9a4f63', skyLow: '#f28c5a', sun: '#ffb37a', sunY: 282, water: '#255a6e', deep: '#0e2f42', glow: 0.75 },
  { id: 'twilight', name: 'Twilight', clock: '20:00', skyTop: '#1d2447', skyMid: '#5d4470', skyLow: '#c96a72', sun: '#f2a0a0', sunY: 312, water: '#1d4a63', deep: '#0a2638', glow: 0.55 },
  { id: 'night', name: 'First Night', clock: '21:15', skyTop: '#101631', skyMid: '#2c2f55', skyLow: '#5d4a72', sun: '#e8ecff', sunY: 120, water: '#163d55', deep: '#071c2c', glow: 0.35 },
];

// Three gear tracks, three tiers each. Every tier changes how the cast,
// the bite or the fight actually behaves — nothing is a pure number.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Pole', cost: 0, cast: 0.78, blurb: 'Short casts, honest bend.' },
      { name: 'Cedar Rod', cost: 60, cast: 0.95, blurb: 'Casts farther into deep water.' },
      { name: 'Carbon Bay Rod', cost: 160, cast: 1.12, blurb: 'Full-bay casts; big fish live out there.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine Line', cost: 0, safe: 0.30, blurb: 'A narrow safe band on the tension bar.' },
      { name: 'Braided Line', cost: 50, safe: 0.42, blurb: 'Wider safe band, fewer snaps.' },
      { name: 'Moon Silk Line', cost: 140, safe: 0.54, blurb: 'Forgiving line for elder fish.' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Bread Crumb', cost: 0, bite: 1.0, rare: 0, blurb: 'Slow bites, common fish.' },
      { name: 'Shrimp Paste', cost: 45, bite: 1.45, rare: 0.6, blurb: 'Faster bites, better fish notice.' },
      { name: 'Glow Lure', cost: 130, bite: 1.9, rare: 1.4, blurb: 'Draws lantern eels and elders up.' },
    ],
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[1];
}
