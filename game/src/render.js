// render.js — draws the world in a storybook 2.5D style: flat painted
// terrain, extruded mesas and adobe roofs, long shadows, and every actor
// sorted by depth. The objective route is a dashed gold line with chevrons
// and a pillar of light, so the task reads at a glance in any screenshot.

import { LANDMARKS, BUILDINGS, MESAS, TABLETS } from './world-data.js';

const TAU = Math.PI * 2;

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(80,48,20,.28)';
  ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y + ry * 0.4, rx, ry, 0, 0, TAU); ctx.fill();
}

function label(ctx, text, x, y, size = 15, color = '#fff7e0') {
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(43,26,12,.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2 - 8, y - size - 6, w + 16, size + 12, 7); ctx.fill();
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

// ---------------------------------------------------------------- terrain
export function drawTerrainSlice(ctx, terrain, cam, W, H) {
  ctx.drawImage(terrain, cam.x, cam.y, W, H, 0, 0, W, H);
}

// The route to the current objective: dashed gold line, marching chevrons,
// a ring and a light pillar at the goal.
export function drawRoute(ctx, state, cam, now) {
  const o = state.objective;
  if (!o) return;
  const px = state.player.x - cam.x, py = state.player.y - cam.y;
  const ox = o.x - cam.x, oy = o.y - cam.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,196,64,.95)'; ctx.lineWidth = 5;
  ctx.setLineDash([16, 14]); ctx.lineDashOffset = -now * 60;
  ctx.shadowColor = 'rgba(120,70,0,.8)'; ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(ox, oy - 10); ctx.stroke();
  ctx.setLineDash([]); ctx.shadowBlur = 0;
  // Chevrons pointing the way.
  const dx = ox - px, dy = oy - py, dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist, uy = dy / dist;
  ctx.fillStyle = '#ffd34d';
  for (let d = 90; d < dist - 40; d += 130) {
    const cx = px + ux * d, cy = py - 10 + uy * d;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(uy, ux));
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Light pillar + pulsing ring at the goal.
  const pulse = 1 + Math.sin(now * 3.2) * 0.12;
  const grad = ctx.createLinearGradient(ox, oy - 340, ox, oy);
  grad.addColorStop(0, 'rgba(255,214,90,0)'); grad.addColorStop(1, 'rgba(255,214,90,.5)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(ox - 16, oy); ctx.lineTo(ox - 5, oy - 340);
  ctx.lineTo(ox + 5, oy - 340); ctx.lineTo(ox + 16, oy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(ox, oy, 54 * pulse, 24 * pulse, 0, 0, TAU); ctx.stroke();
  ctx.restore();
  if (ox > -80 && ox < 1360 && oy > -40 && oy < 760)
    label(ctx, o.label, ox, oy - 118, 17, '#ffe9a8');
}

// ---------------------------------------------------------------- scenery
function drawMesa(ctx, m, cam) {
  const x = m.x - cam.x, y = m.y - cam.y;
  shadow(ctx, x, y + m.ry * 0.5, m.rx, m.ry * 0.55);
  // Cliff face with strata bands.
  const bands = ['#8a4526', '#a55630', '#b96a3a', '#c97c46'];
  bands.forEach((c, i) => {
    const t = i / bands.length;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y - m.h * (1 - t) * 0.55, m.rx * (1 - t * 0.16), m.ry * (1 - t * 0.16), 0, 0, Math.PI);
    ctx.lineTo(x - m.rx * (1 - t * 0.16), y - m.h * (1 - t) * 0.55);
    ctx.fill();
  });
  // Flat top.
  ctx.fillStyle = '#d99a5c';
  ctx.beginPath(); ctx.ellipse(x, y - m.h * 0.55, m.rx * 0.86, m.ry * 0.86, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,180,.5)';
  ctx.beginPath(); ctx.ellipse(x - m.rx * 0.2, y - m.h * 0.55 - m.ry * 0.2, m.rx * 0.5, m.ry * 0.42, 0, 0, TAU); ctx.fill();
}

function drawBuilding(ctx, b, cam, now) {
  const x = b.x - cam.x, y = b.y - cam.y, w = b.w, h = b.h;
  shadow(ctx, x, y + h * 0.42, w * 0.62, h * 0.3);
  if (b.kind === 'tent') {
    ctx.fillStyle = b.roof;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y + h / 2); ctx.lineTo(x, y - h * 0.75);
    ctx.lineTo(x + w / 2, y + h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,84,40,.55)';
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.75); ctx.lineTo(x + w / 2, y + h / 2);
    ctx.lineTo(x + w * 0.16, y + h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a2f18';
    ctx.beginPath(); ctx.moveTo(x - 13, y + h / 2); ctx.lineTo(x, y - h * 0.1);
    ctx.lineTo(x + 13, y + h / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.75); ctx.lineTo(x, y - h * 0.95); ctx.stroke();
    ctx.fillStyle = '#c9452c';
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.95); ctx.lineTo(x + 22 + Math.sin(now * 4 + x) * 3, y - h * 0.86);
    ctx.lineTo(x, y - h * 0.76); ctx.closePath(); ctx.fill();
    return;
  }
  // Adobe walls.
  ctx.fillStyle = '#e9d3a8';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h * 0.28, w, h * 0.78, 8); ctx.fill();
  ctx.fillStyle = 'rgba(160,110,60,.35)';
  ctx.fillRect(x - w / 2, y + h * 0.3, w, h * 0.2);
  if (b.kind === 'stall') {
    // Striped market awning on poles.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f4e8ce' : b.roof;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 8 + i * (w + 16) / 6, y - h * 0.62);
      ctx.lineTo(x - w / 2 - 8 + (i + 1) * (w + 16) / 6, y - h * 0.62);
      ctx.lineTo(x - w / 2 + 4 + (i + 1) * (w - 8) / 6, y - h * 0.18);
      ctx.lineTo(x - w / 2 + 4 + i * (w - 8) / 6, y - h * 0.18);
      ctx.closePath(); ctx.fill();
    }
    // Crates of sunfruit and crystal.
    const goods = ['#e8912d', '#3fd2dd', '#c9452c', '#7a9e43'];
    goods.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x - w / 3 + i * w / 4.4, y + h * 0.18, 9, 0, TAU); ctx.fill();
    });
    return;
  }
  // Domed terracotta roof.
  const rg = ctx.createLinearGradient(x, y - h, x, y);
  rg.addColorStop(0, b.roof); rg.addColorStop(1, '#7c3a20');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.ellipse(x, y - h * 0.3, w * 0.56, h * 0.52, 0, Math.PI, TAU); ctx.fill();
  ctx.fillRect(x - w * 0.56, y - h * 0.32, w * 1.12, 7);
  ctx.fillStyle = 'rgba(255,220,170,.45)';
  ctx.beginPath(); ctx.ellipse(x - w * 0.18, y - h * 0.62, w * 0.24, h * 0.16, -0.4, 0, TAU); ctx.fill();
  // Door and glowing windows.
  ctx.fillStyle = '#4a2f18';
  ctx.beginPath(); ctx.roundRect(x - 11, y + h * 0.08, 22, h * 0.42, 9); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  [-w * 0.32, w * 0.32].forEach(dx => {
    ctx.beginPath(); ctx.roundRect(x + dx - 8, y - h * 0.02, 16, 20, 6); ctx.fill();
  });
  if (b.kind === 'forge') {
    // Chimney with drifting smoke, anvil sign, ember glow at the door.
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x + w * 0.3, y - h * 1.05, 20, h * 0.55);
    for (let i = 0; i < 4; i++) {
      const t = (now * 0.35 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(240,235,225,${0.5 * (1 - t)})`;
      ctx.beginPath(); ctx.arc(x + w * 0.3 + 10 + t * 34, y - h * 1.1 - t * 58, 9 + t * 17, 0, TAU); ctx.fill();
    }
    const glow = ctx.createRadialGradient(x, y + h * 0.3, 4, x, y + h * 0.3, 58);
    glow.addColorStop(0, 'rgba(255,150,50,.75)'); glow.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + h * 0.3, 58, 0, TAU); ctx.fill();
    label(ctx, 'THE FORGE', x, y - h * 1.12, 15, '#ffd9a0');
  }
}

function drawPalm(ctx, p, cam, now) {
  const x = p.x - cam.x, y = p.y - cam.y, s = p.s;
  shadow(ctx, x, y, 26 * s, 9 * s);
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + p.lean * 30 * s, y - 44 * s, x + p.lean * 52 * s, y - 78 * s); ctx.stroke();
  const tx = x + p.lean * 52 * s, ty = y - 78 * s;
  ctx.strokeStyle = '#4e8f3e'; ctx.lineWidth = 5 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + Math.sin(now * 1.3 + p.x) * 0.05;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 16 * s - 14 * s,
                         tx + Math.cos(a) * 52 * s, ty + Math.sin(a) * 26 * s + 8 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8912d';
  ctx.beginPath(); ctx.arc(tx - 6 * s, ty + 7 * s, 6 * s, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(tx + 7 * s, ty + 8 * s, 6 * s, 0, TAU); ctx.fill();
}

function drawCactus(ctx, c, cam) {
  const x = c.x - cam.x, y = c.y - cam.y, s = c.s;
  shadow(ctx, x, y, 16 * s, 6 * s);
  ctx.fillStyle = '#4e7d46';
  ctx.beginPath(); ctx.roundRect(x - 7 * s, y - 52 * s, 14 * s, 52 * s, 7 * s); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x - 22 * s, y - 40 * s, 10 * s, 24 * s, 5 * s); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 12 * s, y - 46 * s, 10 * s, 28 * s, 5 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(x - 3 * s, y - 50 * s, 3 * s, 46 * s);
  ctx.fillStyle = '#e86a8a';
  ctx.beginPath(); ctx.arc(x, y - 54 * s, 5 * s, 0, TAU); ctx.fill();
}

function drawCrystal(ctx, c, cam, now) {
  const x = c.x - cam.x, y = c.y - cam.y, s = c.s;
  shadow(ctx, x, y, 22 * s, 8 * s);
  const cols = c.hue < 0.5 ? ['#8a5fd6', '#b18cff', '#6a3fb8'] : ['#2fb8c9', '#6fe3ee', '#1a7d94'];
  const shards = [[0, 64, 15], [-20, 42, 11], [19, 48, 12], [-9, 30, 8], [10, 26, 7]];
  shards.forEach(([dx, h, w], i) => {
    ctx.fillStyle = cols[i % 3];
    ctx.beginPath();
    ctx.moveTo(x + (dx - w) * s, y); ctx.lineTo(x + dx * s, y - h * s);
    ctx.lineTo(x + (dx + w) * s, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - h * s); ctx.lineTo(x + (dx + w * 0.4) * s, y);
    ctx.lineTo(x + dx * s, y); ctx.closePath(); ctx.fill();
  });
  const tw = 0.5 + 0.5 * Math.sin(now * 2.4 + c.x * 0.1);
  ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.5})`;
  ctx.beginPath(); ctx.arc(x, y - 66 * s, 3.4, 0, TAU); ctx.fill();
}

function drawRock(ctx, r, cam) {
  const x = r.x - cam.x, y = r.y - cam.y, s = r.s;
  shadow(ctx, x, y, 20 * s, 7 * s);
  ctx.fillStyle = '#a8764e';
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y); ctx.lineTo(x - 12 * s, y - 20 * s); ctx.lineTo(x + 4 * s, y - 27 * s);
  ctx.lineTo(x + 19 * s, y - 12 * s); ctx.lineTo(x + 21 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c48f5c';
  ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 20 * s); ctx.lineTo(x + 4 * s, y - 27 * s);
  ctx.lineTo(x + 8 * s, y - 6 * s); ctx.lineTo(x - 4 * s, y - 4 * s); ctx.closePath(); ctx.fill();
}

function drawBones(ctx, b, cam) {
  const x = b.x - cam.x, y = b.y - cam.y, s = b.s;
  ctx.strokeStyle = 'rgba(238,226,200,.92)'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const rx = x + (i - 2) * 19 * s;
    ctx.beginPath(); ctx.arc(rx, y, (25 - Math.abs(i - 2) * 4.4) * s, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x - 54 * s, y - 4 * s); ctx.lineTo(x + 54 * s, y - 4 * s); ctx.stroke();
  ctx.fillStyle = 'rgba(238,226,200,.92)';
  ctx.beginPath(); ctx.ellipse(x + 66 * s, y - 6 * s, 13 * s, 9 * s, 0.4, 0, TAU); ctx.fill();
}

// ------------------------------------------------------------- landmarks
function drawShrine(ctx, lm, cam, now, hasCore) {
  const x = lm.x - cam.x, y = lm.y - cam.y;
  shadow(ctx, x, y + 16, 56, 18);
  // Stepped stone pedestal with a gold ring.
  ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.ellipse(x, y + 14, 58, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a8845c'; ctx.beginPath(); ctx.ellipse(x, y + 4, 44, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c4a06e'; ctx.beginPath(); ctx.roundRect(x - 17, y - 34, 34, 40, 6); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(x, y - 34, 30, 11, 0, 0, TAU); ctx.stroke();
  if (hasCore) {
    const bob = Math.sin(now * 2.2) * 5;
    const glow = ctx.createRadialGradient(x, y - 66 + bob, 4, x, y - 66 + bob, 64);
    glow.addColorStop(0, 'rgba(255,220,120,.95)'); glow.addColorStop(0.4, 'rgba(255,170,60,.45)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 66 + bob, 64, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y - 66 + bob); ctx.rotate(now * 0.9);
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, 0); ctx.lineTo(0, 24); ctx.lineTo(-15, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    label(ctx, 'SUN CORE', x, y - 116 + bob, 15, '#ffe9a8');
  }
}

function drawShipWreck(ctx, cam, now) {
  const x = 2780 - cam.x, y = 720 - cam.y;
  shadow(ctx, x, y + 60, 230, 46);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06);
  // Hull, half-buried, brass-banded.
  const hull = ctx.createLinearGradient(0, -40, 0, 90);
  hull.addColorStop(0, '#7a4a2a'); hull.addColorStop(1, '#4e2d18');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-215, -6); ctx.quadraticCurveTo(-160, 74, -40, 84);
  ctx.lineTo(150, 84); ctx.quadraticCurveTo(225, 60, 238, -28);
  ctx.lineTo(196, -44); ctx.lineTo(-168, -38); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-205, 22); ctx.quadraticCurveTo(0, 62, 228, 6); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-150 + i * 48, 8, 9, 0, TAU); ctx.fill(); }
  // Deck cabin and broken mast with a torn sail.
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(96, -96, 104, 58, 8); ctx.fill();
  ctx.fillStyle = '#5d3a20'; ctx.beginPath(); ctx.roundRect(112, -84, 30, 34, 5); ctx.fill();
  ctx.beginPath(); ctx.roundRect(154, -84, 30, 34, 5); ctx.fill();
  ctx.strokeStyle = '#4e2d18'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-40, -36); ctx.lineTo(-58, -248); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-148, -196); ctx.lineTo(38, -210); ctx.stroke();
  ctx.fillStyle = 'rgba(244,232,206,.94)';
  ctx.beginPath();
  ctx.moveTo(-142, -192); ctx.quadraticCurveTo(-60, -150 + Math.sin(now * 1.6) * 7, 30, -206);
  ctx.lineTo(6, -104); ctx.lineTo(-52, -142); ctx.lineTo(-96, -98); ctx.lineTo(-128, -150);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9452c';
  ctx.beginPath(); ctx.arc(-56, -168, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f4e8ce'; ctx.beginPath(); ctx.arc(-56, -168, 9, 0, TAU); ctx.fill();
  // Stern propeller, still as a monument.
  ctx.save(); ctx.translate(248, 6); ctx.rotate(now * 0.12);
  ctx.fillStyle = '#c9973f';
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU / 3);
    ctx.beginPath(); ctx.ellipse(0, -40, 15, 42, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#8a6a2a'; ctx.beginPath(); ctx.arc(248, 6, 13, 0, TAU); ctx.fill();
  // Spilled crates and barrels.
  [[-190, 92], [-140, 104], [170, 98]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#9c6c3c'; ctx.fillRect(cx - 21, cy - 21, 42, 42);
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 3; ctx.strokeRect(cx - 21, cy - 21, 42, 42);
    ctx.beginPath(); ctx.moveTo(cx - 21, cy - 21); ctx.lineTo(cx + 21, cy + 21);
    ctx.moveTo(cx + 21, cy - 21); ctx.lineTo(cx - 21, cy + 21); ctx.stroke();
  });
  ctx.restore();
}

function drawDome(ctx, cam, now) {
  const x = 3020 - cam.x, y = 1820 - cam.y;
  // Brass dome sunk in black brine, ribs and portholes above the waterline.
  const g = ctx.createLinearGradient(x - 170, y - 190, x + 170, y + 40);
  g.addColorStop(0, '#d9a94e'); g.addColorStop(0.5, '#a87c34'); g.addColorStop(1, '#6e4f20');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y + 26, 178, 196, 0, Math.PI, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(80,56,18,.65)'; ctx.lineWidth = 5;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 26, Math.abs(i) * 48 + 8, 196, 0, Math.PI, TAU);
    if (i !== 0) ctx.stroke();
  }
  [-120, -40, 40, 120].forEach(dy => {
    ctx.beginPath(); ctx.ellipse(x, y + 26, 178, 196, 0, Math.PI, TAU);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 190, y + dy - 8, 380, 5); ctx.clip();
    ctx.strokeStyle = 'rgba(80,56,18,.5)'; ctx.stroke(); ctx.restore();
  });
  ctx.fillStyle = '#ffe9a8';
  [[-96, -58], [-34, -108], [38, -104], [98, -52]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6e4f20'; ctx.lineWidth = 4; ctx.stroke();
  });
  // A crack with light leaking out, and the finial.
  ctx.strokeStyle = 'rgba(255,240,190,.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 20, y - 168); ctx.lineTo(x + 44, y - 116);
  ctx.lineTo(x + 28, y - 76); ctx.lineTo(x + 56, y - 30); ctx.stroke();
  ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(x, y - 182, 13, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + 30, 196, 34, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  void now;
}

function drawArch(ctx, cam) {
  const x = 1520 - cam.x, y = 1080 - cam.y;
  shadow(ctx, x, y + 26, 150, 26);
  const stone = (px, flip) => {
    ctx.fillStyle = '#b96a3a';
    ctx.beginPath();
    ctx.moveTo(px - 34, y + 30); ctx.lineTo(px - 26, y - 148); ctx.lineTo(px + 30, y - 148);
    ctx.lineTo(px + 36, y + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = flip ? 'rgba(255,220,170,.4)' : 'rgba(90,45,20,.35)';
    ctx.fillRect(px - 4, y - 148, 34, 178);
    ctx.strokeStyle = 'rgba(90,45,20,.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(px - 30, y - 108 + i * 42); ctx.lineTo(px + 34, y - 108 + i * 42); ctx.stroke();
    }
  };
  stone(x - 108, false); stone(x + 108, true);
  ctx.fillStyle = '#c97c46';
  ctx.beginPath(); ctx.roundRect(x - 168, y - 196, 336, 56, 14); ctx.fill();
  ctx.fillStyle = '#a55630'; ctx.fillRect(x - 168, y - 152, 336, 12);
  // Carved sun disc on the lintel.
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y - 168, 21, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 27, y - 168 + Math.sin(a) * 27);
    ctx.lineTo(x + Math.cos(a) * 38, y - 168 + Math.sin(a) * 38); ctx.stroke();
  }
}

// ---------------------------------------------------------------- actors
export function drawSkiff(ctx, s, cam, now, occupied) {
  const x = s.x - cam.x, y = s.y - cam.y;
  shadow(ctx, x, y + 16, 62, 16);
  ctx.save(); ctx.translate(x, y); ctx.rotate(s.angle);
  // Runners and hull.
  ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-52, 20); ctx.lineTo(58, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-52, -20); ctx.lineTo(58, -20); ctx.stroke();
  const hull = ctx.createLinearGradient(0, -26, 0, 26);
  hull.addColorStop(0, '#a56a38'); hull.addColorStop(1, '#6e4222');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-56, -22); ctx.lineTo(34, -22); ctx.quadraticCurveTo(72, 0, 34, 22);
  ctx.lineTo(-56, 22); ctx.quadraticCurveTo(-68, 0, -56, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98d4e'; ctx.beginPath(); ctx.roundRect(-44, -15, 66, 30, 8); ctx.fill();
  // Mast and the great striped sail.
  ctx.strokeStyle = '#4e2d18'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -118); ctx.stroke();
  const billow = Math.sin(now * 2.2 + s.x) * 6 + (occupied ? 12 : 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#f4e8ce' : '#c9452c';
    const t0 = i / 4, t1 = (i + 1) / 4;
    ctx.beginPath();
    ctx.moveTo(8, -116 + t0 * 104);
    ctx.quadraticCurveTo(8 - 58 - billow, -116 + (t0 + t1) / 2 * 104, 8, -116 + t1 * 104);
    ctx.lineTo(8, -116 + t1 * 104); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(-22, -64, 11, 0, TAU); ctx.fill();
  // Pennant.
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath(); ctx.moveTo(6, -118); ctx.lineTo(38 + Math.sin(now * 6) * 4, -110);
  ctx.lineTo(6, -102); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (!occupied) label(ctx, 'SAND-SAIL — E to board', x, y - 138, 14, '#ffe9a8');
}

function drawPerson(ctx, x, y, color, face, walkPhase, moving, scale = 1) {
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(walkPhase * 0.3) * 1.2;
  shadow(ctx, x, y + 4, 17 * scale, 6 * scale);
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  // Legs.
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const step = moving ? Math.sin(walkPhase) * 10 : 4;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(-step, 0); ctx.stroke();
  // Cloak body.
  const g = ctx.createLinearGradient(0, -52, 0, -10);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,.35)');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-13, -12); ctx.quadraticCurveTo(-16, -44, 0, -50);
  ctx.quadraticCurveTo(16, -44, 13, -12); ctx.quadraticCurveTo(0, -6, -13, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = g; ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5d3d1e'; ctx.fillRect(-12, -24, 24, 6);
  ctx.fillStyle = '#c9973f'; ctx.fillRect(-3, -24, 7, 6);
  // Head, hood and scarf.
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(face * 2, -58, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(face * 2, -60, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(face * 2 - 12, -60); ctx.lineTo(face * 2 - 4, -44);
  ctx.lineTo(face * 2 + 4, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.roundRect(face * 2 - 9, -50, 18, 6, 3); ctx.fill();
  // Eyes toward facing.
  ctx.fillStyle = '#2b1a0c';
  ctx.beginPath(); ctx.arc(face * 2 + face * 4, -58, 1.8, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawPlayer(ctx, state, cam, now) {
  const p = state.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  if (p.sailing) {
    // Rider at the skiff's tiller, scarf streaming.
    drawPerson(ctx, x - Math.cos(p.sailing.angle) * 26, y - Math.sin(p.sailing.angle) * 26 - 8,
               '#1f7a7d', Math.cos(p.sailing.angle) >= 0 ? 1 : -1, now * 6, false, 0.95);
    return;
  }
  const face = Math.cos(p.angle) >= 0 ? 1 : -1;
  if (p.hurtT > 0 && Math.floor(now * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  drawPerson(ctx, x, y, '#1f7a7d', face, p.walkPhase, p.moving);
  ctx.globalAlpha = 1;
  // Backpack with a rolled atlas.
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(x - face * 16 - 7, y - 46, 14, 20, 5); ctx.fill();
  ctx.fillStyle = '#f4e8ce'; ctx.beginPath(); ctx.roundRect(x - face * 16 - 4, y - 56, 8, 14, 4); ctx.fill();
  // Sword arm toward the aim; swing arc when attacking.
  const ax = x + Math.cos(p.angle) * 18, ay = y - 34 + Math.sin(p.angle) * 10;
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 38); ctx.lineTo(ax, ay); ctx.stroke();
  if (p.swingT > 0) {
    const t = 1 - p.swingT / 0.22;
    const a0 = p.swingAngle - 1.15 + t * 2.3;
    ctx.strokeStyle = 'rgba(255,240,200,.85)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(x, y - 30, 52, a0 - 0.7, a0 + 0.25); ctx.stroke();
    ctx.strokeStyle = '#e8f2f8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.lineTo(x + Math.cos(a0) * 58, y - 30 + Math.sin(a0) * 58); ctx.stroke();
  } else {
    ctx.strokeStyle = '#dfe9f0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(p.angle + 0.5) * 30, ay + Math.sin(p.angle + 0.5) * 30); ctx.stroke();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax - Math.cos(p.angle + 0.5) * 5, ay - Math.sin(p.angle + 0.5) * 5);
    ctx.lineTo(ax + Math.cos(p.angle + 0.5) * 5, ay + Math.sin(p.angle + 0.5) * 5); ctx.stroke();
  }
}

function drawNpc(ctx, npc, cam, now, state) {
  const x = npc.x - cam.x, y = npc.y - cam.y;
  drawPerson(ctx, x, y, npc.color, npc.face || 1, now * 2 + npc.x, false, 0.98);
  label(ctx, npc.name, x, y - 86, 14);
  const near = Math.hypot(state.player.x - npc.x, state.player.y - npc.y) < 95;
  if (near && !state.dialog) label(ctx, 'E — talk', x, y - 112, 14, '#ffe9a8');
  else if (npc.role === 'forge' && state.cores.size < 5) {
    ctx.fillStyle = '#ffd34d'; ctx.font = '900 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 104 + Math.sin(now * 3) * 3);
  }
}

function drawEnemy(ctx, e, cam, now) {
  const x = e.x - cam.x, y = e.y - cam.y;
  const flash = e.flashT > 0;
  if (e.kind === 'scorpion') {
    shadow(ctx, x, y + 8, 34, 11);
    ctx.save(); ctx.translate(x, y); ctx.rotate(e.angle);
    ctx.strokeStyle = flash ? '#fff' : '#7a3a1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const lx = -12 + i * 13, wig = Math.sin(now * 14 + i * 2 + e.x) * 5;
      ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx - 8, 24 + wig); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx, -8); ctx.lineTo(lx - 8, -24 - wig); ctx.stroke();
    }
    // Segmented tail arched overhead, stinger glowing.
    ctx.strokeStyle = flash ? '#fff' : '#9c4f24'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-58, -6, -52, -44); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.moveTo(-52, -44); ctx.lineTo(-42, -62); ctx.lineTo(-60, -58);
    ctx.closePath(); ctx.fill();
    // Body and claws.
    ctx.fillStyle = flash ? '#ffffff' : '#b45a28';
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 19, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#8a4520';
    ctx.beginPath(); ctx.ellipse(16, 0, 18, 14, 0, 0, TAU); ctx.fill();
    [[30, -24], [30, 24]].forEach(([cx, cy]) => {
      ctx.fillStyle = flash ? '#fff' : '#9c4f24';
      ctx.beginPath(); ctx.ellipse(cx, cy, 15, 10, cy > 0 ? 0.6 : -0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8d9b0';
      ctx.beginPath(); ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 24, cy + (cy > 0 ? 6 : -6));
      ctx.lineTo(cx + 8, cy + (cy > 0 ? -4 : 4)); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = '#2b1a0c';
    ctx.beginPath(); ctx.arc(28, -6, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(28, 6, 3, 0, TAU); ctx.fill();
    ctx.restore();
  } else if (e.kind === 'wraith') {
    const hover = Math.sin(now * 2.6 + e.x) * 7;
    shadow(ctx, x, y + 10, 24, 8);
    ctx.save(); ctx.translate(x, y - 26 + hover);
    ctx.globalAlpha = 0.88;
    const g = ctx.createLinearGradient(0, -52, 0, 34);
    g.addColorStop(0, flash ? '#ffffff' : '#4a3a6e'); g.addColorStop(1, 'rgba(58,44,94,.15)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-22, 34);
    for (let i = 0; i <= 4; i++) ctx.lineTo(-22 + i * 11, 34 - (i % 2) * 13);
    ctx.quadraticCurveTo(26, -18, 0, -54);
    ctx.quadraticCurveTo(-26, -18, -22, 34);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#191024';
    ctx.beginPath(); ctx.ellipse(0, -34, 14, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7df0d4';
    ctx.beginPath(); ctx.arc(-5, -36, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -36, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : '#5b4a8a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const reach = e.windup > 0 ? 26 : 14;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(14 + reach, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-14 - reach * 0.6, -4); ctx.stroke();
    ctx.restore();
  } else { // golem
    shadow(ctx, x, y + 14, 52, 16);
    const stomp = e.moving ? Math.sin(now * 7 + e.x) * 4 : 0;
    ctx.save(); ctx.translate(x, y + stomp * 0.3);
    const rock = flash ? '#ffffff' : '#8a6a52', dark = flash ? '#eee' : '#6e5240';
    // Legs and massive torso of stacked stone.
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.roundRect(-34, -34, 26, 40, 9); ctx.fill();
    ctx.beginPath(); ctx.roundRect(10, -34, 26, 40, 9); ctx.fill();
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(-44, -30); ctx.lineTo(-38, -104); ctx.lineTo(0, -122);
    ctx.lineTo(40, -104); ctx.lineTo(46, -30); ctx.quadraticCurveTo(0, -14, -44, -30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,225,180,.35)';
    ctx.beginPath(); ctx.moveTo(-38, -104); ctx.lineTo(0, -122); ctx.lineTo(6, -60);
    ctx.lineTo(-24, -44); ctx.closePath(); ctx.fill();
    // Arms; raised high while winding up a slam.
    const raise = e.windup > 0 ? -58 : 0;
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.roundRect(-70, -102 + raise, 28, 76, 13); ctx.fill();
    ctx.beginPath(); ctx.roundRect(44, -102 + raise, 28, 76, 13); ctx.fill();
    ctx.fillStyle = rock;
    ctx.beginPath(); ctx.arc(-56, -22 + raise, 19, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(58, -22 + raise, 19, 0, TAU); ctx.fill();
    // Head with ember eyes and a crystal crown.
    ctx.fillStyle = rock; ctx.beginPath(); ctx.roundRect(-19, -152, 38, 36, 10); ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.arc(-8, -136, 4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -136, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5fd6';
    [[-14, 26], [0, 38], [14, 24]].forEach(([dx, h]) => {
      ctx.beginPath(); ctx.moveTo(dx - 7, -150); ctx.lineTo(dx, -150 - h);
      ctx.lineTo(dx + 7, -150); ctx.closePath(); ctx.fill();
    });
    // Glowing heart-crystal.
    const pulse = 0.7 + Math.sin(now * 4) * 0.3;
    ctx.fillStyle = `rgba(255,176,58,${pulse})`;
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(13, -72); ctx.lineTo(0, -50); ctx.lineTo(-13, -72);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (e.windup > 0) { // slam telegraph ring
      ctx.strokeStyle = 'rgba(255,90,50,.85)'; ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(x, y + 8, 118, 52, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (e.hp < e.maxHp) {
    const w = e.kind === 'golem' ? 84 : 52, yy = y - (e.kind === 'golem' ? 196 : 74);
    ctx.fillStyle = 'rgba(30,18,8,.75)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, yy, w, 9, 4); ctx.fill();
    ctx.fillStyle = e.kind === 'golem' ? '#ffb03a' : '#e85a4a';
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 1.5, yy + 1.5, (w - 3) * Math.max(0, e.hp / e.maxHp), 6, 3); ctx.fill();
  }
}

// ------------------------------------------------------------ pickups etc
function drawPickup(ctx, kind, x, y, now) {
  const bob = Math.sin(now * 3 + x * 0.05) * 4;
  shadow(ctx, x, y + 8, 13, 5);
  if (kind === 'shard') {
    ctx.save(); ctx.translate(x, y - 12 + bob); ctx.rotate(now * 1.8 + x);
    ctx.fillStyle = '#c9973f';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 13); ctx.lineTo(-9, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (kind === 'fruit') {
    ctx.fillStyle = '#e8912d'; ctx.beginPath(); ctx.arc(x, y - 10 + bob, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.arc(x - 3, y - 14 + bob, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4e8f3e';
    ctx.beginPath(); ctx.ellipse(x + 5, y - 22 + bob, 8, 4, -0.6, 0, TAU); ctx.fill();
  } else { // tablet
    ctx.fillStyle = '#9c8464'; ctx.beginPath(); ctx.roundRect(x - 15, y - 44, 30, 46, 5); ctx.fill();
    ctx.fillStyle = '#b89a72'; ctx.beginPath(); ctx.roundRect(x - 15, y - 44, 30, 12, 5); ctx.fill();
    ctx.strokeStyle = '#6e5a3e'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - 9, y - 24 + i * 9); ctx.lineTo(x + 9 - i * 3, y - 24 + i * 9); ctx.stroke();
    }
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y - 52 + bob, 4, 0, TAU); ctx.fill();
  }
}

// --------------------------------------------------------------- the scene
export function drawScene(ctx, state, terrain, cam, W, H, now) {
  drawTerrainSlice(ctx, terrain, cam, W, H);
  drawRoute(ctx, state, cam, now);
  const inView = (x, y, m = 240) =>
    x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;
  const drawables = [];
  const add = (y, fn) => drawables.push({ y, fn });

  for (const m of MESAS) if (inView(m.x, m.y, 460)) add(m.y + m.ry * 0.4, () => drawMesa(ctx, m, cam));
  for (const b of BUILDINGS) if (inView(b.x, b.y)) add(b.y + b.h * 0.4, () => drawBuilding(ctx, b, cam, now));
  const w = state.world;
  for (const p of w.palms) if (inView(p.x, p.y)) add(p.y, () => drawPalm(ctx, p, cam, now));
  for (const c of w.cacti) if (inView(c.x, c.y)) add(c.y, () => drawCactus(ctx, c, cam));
  for (const c of w.crystals) if (inView(c.x, c.y)) add(c.y, () => drawCrystal(ctx, c, cam, now));
  for (const r of w.rocks) if (inView(r.x, r.y)) add(r.y, () => drawRock(ctx, r, cam));
  for (const b of w.bones) if (inView(b.x, b.y)) add(b.y, () => drawBones(ctx, b, cam));
  for (const t of w.tufts) if (inView(t.x, t.y, 60)) add(t.y, () => {
    const x = t.x - cam.x, y = t.y - cam.y;
    ctx.strokeStyle = 'rgba(122,142,66,.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + i * 4, y - 12 * t.s, x + i * 7, y - 19 * t.s); ctx.stroke();
    }
  });
  for (const s of w.shards) if (!s.taken && inView(s.x, s.y, 60))
    add(s.y, () => drawPickup(ctx, 'shard', s.x - cam.x, s.y - cam.y, now));
  for (const f of w.fruit) if (!f.taken && inView(f.x, f.y, 60))
    add(f.y, () => drawPickup(ctx, 'fruit', f.x - cam.x, f.y - cam.y, now));
  TABLETS.forEach((t, i) => {
    if (inView(t.x, t.y, 80)) add(t.y, () => {
      drawPickup(ctx, 'tablet', t.x - cam.x, t.y - cam.y, now);
      if (!state.tablets.has(i)) label(ctx, 'LORE TABLET', t.x - cam.x, t.y - cam.y - 66, 12, '#ffe9a8');
    });
  });
  // Landmark set pieces.
  if (inView(2780, 720, 420)) add(800, () => drawShipWreck(ctx, cam, now));
  if (inView(3020, 1820, 420)) add(1880, () => drawDome(ctx, cam, now));
  if (inView(1520, 1080, 340)) add(1110, () => drawArch(ctx, cam));
  for (const lm of LANDMARKS) {
    if (!lm.core || !inView(lm.x, lm.y, 300)) continue;
    add(lm.y + 20, () => drawShrine(ctx, lm, cam, now, !state.cores.has(lm.id)));
  }
  for (const s of state.skiffs) if (inView(s.x, s.y, 260))
    add(s.y + 14, () => drawSkiff(ctx, s, cam, now, state.player.sailing === s));
  for (const npc of state.npcs) if (inView(npc.x, npc.y, 160))
    add(npc.y, () => drawNpc(ctx, npc, cam, now, state));
  for (const e of state.enemies) if (e.hp > 0 && inView(e.x, e.y, 280))
    add(e.y, () => drawEnemy(ctx, e, cam, now));
  add(state.player.y + (state.player.sailing ? 16 : 0), () => drawPlayer(ctx, state, cam, now));

  drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());

  // Projectiles, particles, floating text.
  for (const pr of state.projectiles) {
    const x = pr.x - cam.x, y = pr.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 1, x, y, 15);
    g.addColorStop(0, '#d8ffe9'); g.addColorStop(0.5, '#4ad8a8'); g.addColorStop(1, 'rgba(74,216,168,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fill();
  }
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.font = `800 ${f.size || 19}px Georgia, serif`;
    ctx.fillStyle = 'rgba(43,26,12,.8)';
    ctx.fillText(f.text, f.x - cam.x + 2, f.y - cam.y + 2);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
  drawDayTint(ctx, state, W, H, now);
}

// Golden mornings, orange evenings, blue nights with stars.
function drawDayTint(ctx, state, W, H, now) {
  const t = state.timeOfDay; // 0 dawn, 0.5 noon, 1 midnight-ish wrap
  const sun = Math.sin(t * TAU); // -1..1
  if (sun < 0.25) {
    const night = Math.min(0.52, (0.25 - sun) * 0.55);
    ctx.fillStyle = `rgba(18,24,66,${night})`; ctx.fillRect(0, 0, W, H);
    if (night > 0.18) {
      ctx.fillStyle = `rgba(255,255,240,${(night - 0.18) * 1.6})`;
      for (let i = 0; i < 90; i++) {
        const sx = (i * 173) % W, sy = (i * 97) % (H * 0.6);
        ctx.fillRect(sx, sy, 2.4, 2.4);
      }
    }
  }
  if (sun >= -0.1 && sun < 0.45) { // dawn / dusk warmth
    const warm = 0.16 * (1 - Math.abs(sun - 0.17) / 0.3);
    if (warm > 0) { ctx.fillStyle = `rgba(255,130,50,${warm})`; ctx.fillRect(0, 0, W, H); }
  }
  // Drifting sand motes, always: the desert is never still.
  ctx.fillStyle = 'rgba(255,240,210,.5)';
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 211 + now * (46 + (i % 5) * 14)) % (W + 60)) - 30;
    const sy = (i * 131 + Math.sin(now * 1.4 + i) * 16) % H;
    ctx.fillRect(sx, sy, 3.4, 1.8);
  }
  // Soft vignette to frame the distance.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,8,.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
