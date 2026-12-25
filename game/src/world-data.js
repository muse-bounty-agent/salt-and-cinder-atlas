// world-data.js — the atlas itself: every landmark, road, pool, mesa, town
// building, person, guardian and hidden thing in the Salt & Cinder world.
// Pure data plus a seeded scatter, so the world is identical on every visit.

export const WORLD = { w: 3600, h: 2600 };

// Deterministic random source: the same desert grows from the same seed.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Named places. `core` marks the five Sun Core shrines; `icon` is drawn on
// the minimap and the full atlas.
export const LANDMARKS = [
  { id: 'brinehaven', name: 'Brinehaven', x: 640, y: 1780, icon: 'town',
    blurb: 'Adobe roofs, market awnings and the cold forge.' },
  { id: 'pools', name: 'Turquoise Pools', x: 1180, y: 1520, icon: 'pool',
    blurb: 'Brine so blue it looks poured from the sky.' },
  { id: 'dunes', name: 'Glass Dunes', x: 860, y: 640, icon: 'dune', core: true,
    blurb: 'Sand fused to green glass by an old, hot wind.' },
  { id: 'mesagate', name: 'Red Mesa Gate', x: 1520, y: 1080, icon: 'arch',
    blurb: 'A stone arch the caravans swear hums at noon.' },
  { id: 'spires', name: 'Crystal Spires', x: 1850, y: 600, icon: 'crystal', core: true,
    blurb: 'Violet crystals singing faintly in the heat.' },
  { id: 'oasis', name: 'Palm Oasis', x: 2380, y: 1320, icon: 'palm',
    blurb: 'Shade, sweet water and a spare sand-sail.' },
  { id: 'wreck', name: 'Wreck of the Auric', x: 2780, y: 720, icon: 'ship', core: true,
    blurb: 'A sky-ship that fell out of the clouds a century ago.' },
  { id: 'dome', name: 'The Drowned Dome', x: 3020, y: 1820, icon: 'dome', core: true,
    blurb: 'Half a brass dome, sunk in a black brine lake.' },
  { id: 'crater', name: 'Emberforge Crater', x: 1850, y: 2120, icon: 'crater', core: true,
    blurb: 'Cracked earth with embers breathing underneath.' },
];

// Caravan roads, as polylines the terrain painter strokes onto the salt.
export const ROADS = [
  [[640, 1780], [920, 1660], [1180, 1520], [1360, 1300], [1520, 1080], [1700, 820], [1850, 600]],
  [[640, 1780], [1050, 1720], [1500, 1600], [1980, 1460], [2380, 1320], [2720, 1560], [3020, 1820]],
  [[2380, 1320], [2560, 1020], [2780, 720]],
  [[640, 1780], [980, 1980], [1420, 2080], [1850, 2120]],
  [[1180, 1520], [1020, 1080], [860, 640]],
  [[1520, 1080], [1980, 1120], [2380, 1320]],
];

// Brine pools and lakes: centre, radii, and how deep the blue runs.
export const POOLS = [
  { x: 1180, y: 1520, rx: 300, ry: 150, deep: '#0e7d8c' },
  { x: 980, y: 1420, rx: 130, ry: 70, deep: '#14a3b4' },
  { x: 1400, y: 1620, rx: 150, ry: 78, deep: '#0e8a9c' },
  { x: 3020, y: 1820, rx: 330, ry: 190, deep: '#123a4a' },
  { x: 2380, y: 1320, rx: 210, ry: 110, deep: '#12919e' },
  { x: 420, y: 980, rx: 170, ry: 90, deep: '#17a8b8' },
  { x: 3250, y: 420, rx: 200, ry: 100, deep: '#0e7d8c' },
  { x: 700, y: 2260, rx: 240, ry: 110, deep: '#128a9c' },
];

// Mesas and buttes: flat-topped red rock with strata, drawn extruded.
export const MESAS = [
  { x: 1520, y: 1080, rx: 260, ry: 120, h: 74 },
  { x: 420, y: 420, rx: 300, ry: 150, h: 90 },
  { x: 2500, y: 380, rx: 340, ry: 140, h: 84 },
  { x: 3300, y: 1180, rx: 260, ry: 170, h: 96 },
  { x: 1150, y: 2320, rx: 320, ry: 130, h: 70 },
  { x: 2750, y: 2320, rx: 380, ry: 150, h: 88 },
  { x: 1850, y: 2120, rx: 330, ry: 170, h: 40 },
];

// Brinehaven's buildings: adobe houses, the forge, market stalls, tents.
export const BUILDINGS = [
  { x: 520, y: 1700, w: 118, h: 84, roof: '#b4552d', kind: 'house' },
  { x: 690, y: 1680, w: 104, h: 78, roof: '#c96a35', kind: 'house' },
  { x: 820, y: 1760, w: 96, h: 72, roof: '#a84a28', kind: 'house' },
  { x: 470, y: 1860, w: 108, h: 80, roof: '#c05a30', kind: 'house' },
  { x: 760, y: 1900, w: 124, h: 88, roof: '#b4552d', kind: 'house' },
  { x: 620, y: 1810, w: 150, h: 104, roof: '#8a3b22', kind: 'forge' },
  { x: 905, y: 1880, w: 84, h: 60, roof: '#2e8b8b', kind: 'stall' },
  { x: 395, y: 1760, w: 84, h: 60, roof: '#d9a441', kind: 'stall' },
  { x: 980, y: 1700, w: 76, h: 76, roof: '#e4d6b8', kind: 'tent' },
  { x: 330, y: 1920, w: 76, h: 76, roof: '#d8c9a4', kind: 'tent' },
  { x: 560, y: 1990, w: 92, h: 68, roof: '#c96a35', kind: 'house' },
];

// People of the salt. `lines` rotate; quest-aware lines live in main.js.
export const NPCS = [
  { id: 'mira', name: 'Mira the Smith', x: 700, y: 1875, color: '#c9452c', role: 'forge',
    lines: ['The forge is cold, runner. Five Sun Cores would wake it.',
            'Bring scrap and I will sharpen whatever you carry.',
            'Mind the scorpions near the pools. They mind you.'] },
  { id: 'oldtam', name: 'Old Tam', x: 560, y: 1760, color: '#2e7d8b', role: 'elder',
    lines: ['I charted this atlas when my beard was black.',
            'The Auric fell with a core in her hold. Still there, I reckon.',
            'Sail the flats, walk the rocks. That is the whole secret.'] },
  { id: 'sella', name: 'Sella', x: 880, y: 1930, color: '#d9a441', role: 'trader',
    lines: ['Sunfruit! Sweet as a rumour, twice as healing.',
            'Caravans pay good scrap for crystal from the Spires.',
            'You look like weather, friend. Good weather.'] },
  { id: 'pip', name: 'Pip', x: 470, y: 1810, color: '#7a9e43', role: 'kid',
    lines: ['I hid scrap shards all over. Finders keepers!',
            'The golems only wake when you touch their core. Probably.',
            'When I grow up I am sailing clean off the edge of the map.'] },
  { id: 'warden', name: 'Warden Ash', x: 2380, y: 1240, color: '#5b4a8a', role: 'warden',
    lines: ['The oasis skiff is yours while the cores are missing.',
            'Wraiths gather where the salt is black. Keep moving.',
            'Drink. Then go. The desert keeps the thirsty.'] },
];

// Guardians and wanderers. Kinds: scorpion (chaser), wraith (spitter),
// golem (core guardian, slam attack).
export const ENEMY_SPAWNS = [
  { kind: 'golem', x: 1850, y: 520 }, { kind: 'golem', x: 2780, y: 640 },
  { kind: 'golem', x: 3020, y: 1730 }, { kind: 'golem', x: 1850, y: 2030 },
  { kind: 'golem', x: 860, y: 560 },
  { kind: 'scorpion', x: 1080, y: 1400 }, { kind: 'scorpion', x: 1300, y: 1620 },
  { kind: 'scorpion', x: 1600, y: 950 }, { kind: 'scorpion', x: 2100, y: 900 },
  { kind: 'scorpion', x: 2600, y: 1100 }, { kind: 'scorpion', x: 1500, y: 1950 },
  { kind: 'scorpion', x: 900, y: 900 }, { kind: 'scorpion', x: 3200, y: 1500 },
  { kind: 'scorpion', x: 2200, y: 1900 }, { kind: 'scorpion', x: 500, y: 1200 },
  { kind: 'wraith', x: 2000, y: 700 }, { kind: 'wraith', x: 2900, y: 900 },
  { kind: 'wraith', x: 1700, y: 2250 }, { kind: 'wraith', x: 1000, y: 500 },
  { kind: 'wraith', x: 3150, y: 2000 }, { kind: 'wraith', x: 1350, y: 1200 },
];

// Sand-sail skiffs the player can board: the fast way across the flats.
export const SKIFFS = [
  { x: 860, y: 1980, angle: -0.5 },
  { x: 2290, y: 1400, angle: 0.8 },
];

// Lore tablets: eight fragments of the atlas's history, for explorers.
export const TABLETS = [
  { x: 1180, y: 1390, text: 'Tablet I — “We named the pools for the sky they stole.”' },
  { x: 1520, y: 990, text: 'Tablet II — “The Gate hums when the wind reads it.”' },
  { x: 2780, y: 860, text: 'Tablet III — “The Auric carried summer in her hold.”' },
  { x: 640, y: 1620, text: 'Tablet IV — “Brinehaven: where every road apologises.”' },
  { x: 3020, y: 2000, text: 'Tablet V — “The dome drowned politely, brass first.”' },
  { x: 860, y: 780, text: 'Tablet VI — “Glass remembers being sand, and resents it.”' },
  { x: 1850, y: 2280, text: 'Tablet VII — “Embers below, stars above, us between.”' },
  { x: 2380, y: 1180, text: 'Tablet VIII — “Drink, then go. The desert keeps the thirsty.”' },
];

// Scattered dressing, generated once from the seed: palms near water, cacti
// and crystal clusters on the dry ground, rocks and bones everywhere.
export function scatterWorld() {
  const rng = makeRng(20261225);
  const palms = [], cacti = [], crystals = [], rocks = [], bones = [], tufts = [];
  for (const p of POOLS) {
    const n = 5 + Math.floor(rng() * 5);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      palms.push({ x: p.x + Math.cos(a) * (p.rx + 26 + rng() * 60),
                   y: p.y + Math.sin(a) * (p.ry + 20 + rng() * 44),
                   s: 0.8 + rng() * 0.5, lean: rng() * 0.5 - 0.25 });
    }
  }
  for (let i = 0; i < 90; i++)
    cacti.push({ x: 120 + rng() * (WORLD.w - 240), y: 120 + rng() * (WORLD.h - 240), s: 0.7 + rng() * 0.8 });
  for (let i = 0; i < 46; i++) {
    const nearSpires = i < 30;
    crystals.push({
      x: nearSpires ? 1850 + (rng() - 0.5) * 760 : 120 + rng() * (WORLD.w - 240),
      y: nearSpires ? 600 + (rng() - 0.5) * 520 : 120 + rng() * (WORLD.h - 240),
      s: 0.6 + rng() * 1.3, hue: rng() });
  }
  for (let i = 0; i < 130; i++)
    rocks.push({ x: 80 + rng() * (WORLD.w - 160), y: 80 + rng() * (WORLD.h - 160), s: 0.5 + rng() * 1.4, r: rng() * 6.28 });
  for (let i = 0; i < 14; i++)
    bones.push({ x: 200 + rng() * (WORLD.w - 400), y: 200 + rng() * (WORLD.h - 400), s: 0.8 + rng() * 0.9, r: rng() * 6.28 });
  for (let i = 0; i < 220; i++)
    tufts.push({ x: 60 + rng() * (WORLD.w - 120), y: 60 + rng() * (WORLD.h - 120), s: 0.6 + rng() * 0.9 });
  // Scrap shards and sunfruit: the small rewards for leaving the road.
  const shards = [], fruit = [];
  for (let i = 0; i < 44; i++)
    shards.push({ x: 160 + rng() * (WORLD.w - 320), y: 160 + rng() * (WORLD.h - 320), taken: false });
  for (let i = 0; i < 14; i++) {
    const p = POOLS[i % POOLS.length], a = rng() * 6.28;
    fruit.push({ x: p.x + Math.cos(a) * (p.rx + 70), y: p.y + Math.sin(a) * (p.ry + 54), taken: false });
  }
  return { palms, cacti, crystals, rocks, bones, tufts, shards, fruit };
}
