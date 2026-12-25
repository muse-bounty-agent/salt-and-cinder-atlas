// terrain.js — paints the whole desert once onto an offscreen canvas:
// salt flats with polygonal cracks, glass dunes, brine pools, caravan
// roads, the ember crater, and the names of places lettered on the land
// the way an atlas would. The game then blits the visible slice each frame.

import { WORLD, POOLS, ROADS, LANDMARKS, makeRng } from './world-data.js';

function blob(ctx, x, y, rx, ry, wobble, rng) {
  ctx.beginPath();
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const w = 1 + (rng() - 0.5) * wobble;
    const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function paintSaltBase(ctx, rng) {
  const g = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  g.addColorStop(0, '#e8d9b0'); g.addColorStop(0.45, '#efdfba');
  g.addColorStop(0.75, '#e3cd9c'); g.addColorStop(1, '#dcc08d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Broad tonal patches so no two crossings look alike.
  const tones = ['rgba(214,178,110,.35)', 'rgba(246,232,196,.4)', 'rgba(202,160,96,.3)',
                 'rgba(233,205,150,.45)', 'rgba(190,150,95,.25)'];
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = tones[i % tones.length];
    blob(ctx, rng() * WORLD.w, rng() * WORLD.h, 120 + rng() * 340, 70 + rng() * 190, 0.55, rng);
    ctx.fill();
  }
  // Polygonal salt cracks, the signature of a dried sea.
  ctx.strokeStyle = 'rgba(160,124,74,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 420; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, r = 26 + rng() * 66;
    ctx.beginPath();
    const n = 5 + Math.floor(rng() * 3);
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2 + rng() * 0.4;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.62;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Wind-blown speckle.
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(170,132,80,.35)' : 'rgba(255,246,220,.5)';
    ctx.fillRect(rng() * WORLD.w, rng() * WORLD.h, 3, 2);
  }
}

function paintDunes(ctx, rng) {
  // The Glass Dunes: orange sand combed into waves, green glass glints.
  ctx.save();
  blob(ctx, 860, 640, 620, 430, 0.3, rng); ctx.clip();
  const g = ctx.createLinearGradient(300, 200, 1450, 1100);
  g.addColorStop(0, '#e09a4e'); g.addColorStop(0.6, '#d9853c'); g.addColorStop(1, '#c9742f');
  ctx.fillStyle = g; ctx.fillRect(180, 160, 1400, 980);
  for (let row = 0; row < 26; row++) {
    ctx.beginPath();
    const y0 = 210 + row * 38;
    for (let x = 180; x <= 1580; x += 26)
      ctx.lineTo(x, y0 + Math.sin(x * 0.011 + row * 1.7) * 17);
    ctx.strokeStyle = row % 2 ? 'rgba(255,205,140,.55)' : 'rgba(150,84,34,.4)';
    ctx.lineWidth = row % 2 ? 7 : 10; ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rng() < 0.6 ? 'rgba(120,220,190,.75)' : 'rgba(255,255,230,.8)';
    const x = 300 + rng() * 1150, y = 240 + rng() * 820;
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x - 4, y + 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function paintCrater(ctx, rng) {
  ctx.save();
  blob(ctx, 1850, 2120, 470, 300, 0.35, rng); ctx.clip();
  const g = ctx.createRadialGradient(1850, 2120, 40, 1850, 2120, 480);
  g.addColorStop(0, '#4a2c20'); g.addColorStop(0.55, '#5d3626'); g.addColorStop(1, '#7a4a30');
  ctx.fillStyle = g; ctx.fillRect(1330, 1780, 1040, 700);
  // Ember cracks breathing under the crust.
  for (let i = 0; i < 90; i++) {
    let x = 1850 + (rng() - 0.5) * 760, y = 2120 + (rng() - 0.5) * 460;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 90; y += (rng() - 0.5) * 54; ctx.lineTo(x, y); }
    ctx.strokeStyle = 'rgba(255,110,40,.85)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,90,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}

function paintPools(ctx, rng) {
  // Oasis grass first, so the water paints over its heart.
  ctx.fillStyle = 'rgba(106,158,72,.5)';
  blob(ctx, 2380, 1320, 340, 198, 0.3, rng); ctx.fill();
  ctx.fillStyle = 'rgba(84,140,58,.45)';
  blob(ctx, 2380, 1320, 292, 162, 0.3, rng); ctx.fill();
  for (const p of POOLS) {
    // White salt rim, wet sand ring, then the blue itself.
    ctx.fillStyle = '#f7efda'; blob(ctx, p.x, p.y, p.rx + 34, p.ry + 26, 0.16, rng); ctx.fill();
    ctx.fillStyle = '#c9a86f'; blob(ctx, p.x, p.y, p.rx + 16, p.ry + 13, 0.14, rng); ctx.fill();
    const g = ctx.createRadialGradient(p.x - p.rx * 0.3, p.y - p.ry * 0.4, 20, p.x, p.y, p.rx);
    g.addColorStop(0, '#3fd2dd'); g.addColorStop(0.55, p.deep); g.addColorStop(1, '#0a5a6e');
    ctx.fillStyle = g; blob(ctx, p.x, p.y, p.rx, p.ry, 0.12, rng); ctx.fill();
    // Sun glitter arcs.
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const gx = p.x + (rng() - 0.5) * p.rx * 1.3, gy = p.y + (rng() - 0.5) * p.ry * 1.2;
      ctx.beginPath(); ctx.arc(gx, gy, 14 + rng() * 30, rng() * 3, rng() * 3 + 1.4); ctx.stroke();
    }
  }
}

function paintRoads(ctx) {
  for (const road of ROADS) {
    const stroke = (style, width, dash) => {
      ctx.beginPath();
      road.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = 'round';
      ctx.lineCap = 'round'; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    };
    stroke('rgba(146,104,58,.85)', 34);
    stroke('#c49a5e', 26);
    stroke('rgba(240,220,175,.8)', 4, [16, 22]);
  }
}

function paintLabels(ctx) {
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const label = lm.name.toUpperCase();
    ctx.font = '700 24px Georgia, serif';
    const w = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(250,240,214,.6)';
    ctx.beginPath(); ctx.roundRect(lm.x - w / 2 - 11, lm.y + 62, w + 22, 33, 8); ctx.fill();
    ctx.fillStyle = 'rgba(93,61,30,.92)';
    ctx.fillText(label, lm.x, lm.y + 86);
  }
  // Compass rose in the empty south-east salt.
  const cx = 3260, cy = 2380;
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(93,61,30,.75)';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(13, 0); ctx.lineTo(-13, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = '700 34px Georgia, serif'; ctx.fillText('N', 0, -78);
  ctx.restore();
}

function paintRim(ctx, rng) {
  // The world ends in a ring of red cliffs: a border you can read.
  const cliff = (x, y, s) => {
    ctx.fillStyle = '#9c4f2c';
    ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.5); ctx.lineTo(x, y - s);
    ctx.lineTo(x + s, y + s * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c06a3a';
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y + s * 0.5);
    ctx.lineTo(x + s * 0.2, y + s * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath(); ctx.moveTo(x - s * 0.24, y - s * 0.62); ctx.lineTo(x, y - s);
    ctx.lineTo(x + s * 0.24, y - s * 0.62); ctx.closePath(); ctx.fill();
  };
  for (let x = -40; x < WORLD.w + 60; x += 92) { cliff(x + rng() * 30, 26, 62 + rng() * 30); cliff(x + rng() * 30, WORLD.h - 16, 62 + rng() * 30); }
  for (let y = 40; y < WORLD.h; y += 92) { cliff(24, y + rng() * 30, 58 + rng() * 28); cliff(WORLD.w - 24, y + rng() * 30, 58 + rng() * 28); }
}

export function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const rng = makeRng(777001);
  paintSaltBase(ctx, rng);
  paintDunes(ctx, rng);
  paintCrater(ctx, rng);
  paintPools(ctx, rng);
  paintRoads(ctx);
  paintLabels(ctx);
  paintRim(ctx, rng);
  return c;
}

// Is this point in open brine? Pools slow a walker and stop a skiff dead.
export function inPool(x, y) {
  return POOLS.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 0.82);
}
