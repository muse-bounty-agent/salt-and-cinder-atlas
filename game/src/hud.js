// hud.js — everything the player reads: the quest panel with its five core
// diamonds, health and stamina, a live minimap with the gold route, the
// full atlas map (M), dialog, the forge shop, banners, toasts, the title
// screen and the victory screen. Parchment-and-brass styling throughout.

import { WORLD, LANDMARKS } from './world-data.js';

const TAU = Math.PI * 2;
export const UPGRADE_INFO = [
  { id: 'sword', name: 'Ember Edge', desc: '+1 sword damage', base: 30 },
  { id: 'armor', name: 'Brineplate', desc: '+4 max health, mend now', base: 25 },
  { id: 'sail', name: 'Storm Sail', desc: 'Faster sand-sail, longer sprint', base: 20 },
];
export const upgradeCost = (state, id) => {
  const info = UPGRADE_INFO.find(u => u.id === id);
  return info.base + state.upgrades[id] * 25;
};

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(38,24,12,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,182,76,.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, back = 'rgba(0,0,0,.55)') {
  ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, Math.max(0, (w - 3) * Math.min(1, frac)), h - 3, h / 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 2.5, Math.max(0, (w - 6) * Math.min(1, frac)), h * 0.32, h / 4); ctx.fill();
}

function coreDiamond(ctx, x, y, filled, now) {
  ctx.save(); ctx.translate(x, y);
  if (filled) {
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 17);
    g.addColorStop(0, 'rgba(255,220,120,.9)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
  }
  ctx.rotate(filled ? Math.sin(now * 2 + x) * 0.16 : 0);
  ctx.fillStyle = filled ? '#ffcf5e' : 'rgba(255,240,210,.16)';
  ctx.strokeStyle = filled ? '#fff3cf' : 'rgba(255,240,210,.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8.5, 0); ctx.lineTo(0, 12); ctx.lineTo(-8.5, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawQuestPanel(ctx, state, now) {
  panel(ctx, 18, 16, 372, 148);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8b64c'; ctx.font = '800 14px Georgia, serif';
  ctx.fillText('✦ QUEST — THE FIVE SUN CORES', 36, 44);
  ctx.fillStyle = '#fff7e0'; ctx.font = '700 20px Georgia, serif';
  const lines = wrapText(ctx, state.questText, 336);
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 36, 72 + i * 24));
  if (state.objective) {
    const d = Math.round(Math.hypot(state.objective.x - state.player.x,
                                    state.objective.y - state.player.y) / 10);
    ctx.fillStyle = '#ffd98a'; ctx.font = '600 15px Georgia, serif';
    ctx.fillText(`➤ ${state.objective.label} · ${d} paces`, 36, 72 + lines.slice(0, 2).length * 24 + 2);
  }
  for (let i = 0; i < 5; i++) coreDiamond(ctx, 52 + i * 34, 140, i < state.cores.size, now);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`${state.cores.size}/5 cores`, 232, 146);
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' '), lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawVitals(ctx, state) {
  const p = state.player;
  panel(ctx, 18, 176, 300, 86, 0.72);
  ctx.textAlign = 'left'; ctx.font = '800 13px Georgia, serif'; ctx.fillStyle = '#ffb0a0';
  ctx.fillText('♥ HEALTH', 34, 198);
  bar(ctx, 118, 186, 182, 15, p.hp / p.maxHp, '#e85a4a');
  ctx.fillStyle = '#a8e6cf'; ctx.fillText('⚡ STAMINA', 34, 224);
  bar(ctx, 118, 212, 182, 12, p.stam / 100, '#4ad8a8');
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`◆ ${state.scrap} scrap   🍊 ${state.fruit} sunfruit   ▤ ${state.tablets.size}/8 tablets`, 34, 250);
}

const ICON_COLORS = { town: '#ffd34d', pool: '#3fd2dd', dune: '#e8912d', arch: '#e07a4a',
  crystal: '#b18cff', palm: '#7ac74f', ship: '#f4e8ce', dome: '#d9a94e', crater: '#ff7a3c' };

export function drawMinimap(ctx, state, terrain, W, now) {
  const mw = 262, mh = 190, mx = W - mw - 18, my = 16;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 12, 0.85);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 9); ctx.clip();
  ctx.drawImage(terrain, mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  // Gold route to the objective.
  if (state.objective) {
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]); ctx.lineDashOffset = -now * 26;
    ctx.beginPath();
    ctx.moveTo(mx + state.player.x * sx, my + state.player.y * sy);
    ctx.lineTo(mx + state.objective.x * sx, my + state.objective.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
    const ox = mx + state.objective.x * sx, oy = my + state.objective.y * sy;
    ctx.fillStyle = '#ffd34d'; ctx.font = '900 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('★', ox, oy - 6 + Math.sin(now * 3.4) * 2);
  }
  for (const lm of LANDMARKS) {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    ctx.fillStyle = ICON_COLORS[lm.icon] || '#fff';
    ctx.strokeStyle = 'rgba(43,26,12,.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, lm.core && !state.cores.has(lm.id) ? 5.4 : 4, 0, TAU);
    ctx.fill(); ctx.stroke();
  }
  for (const s of state.skiffs) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 1.4;
    const x = mx + s.x * sx, y = my + s.y * sy;
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y + 4); ctx.lineTo(x - 5, y + 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Player arrow.
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1f7a7d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-3.4, 0); ctx.lineTo(-7, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.fillStyle = 'rgba(38,24,12,.78)';
  ctx.beginPath(); ctx.roundRect(mx + 6, my + mh - 26, 196, 20, 6); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 12.5px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('SALT & CINDER ATLAS · M', mx + 13, my + mh - 12);
  ctx.fillStyle = 'rgba(38,24,12,.78)';
  ctx.beginPath(); ctx.roundRect(mx + mw - 44, my + 6, 38, 20, 6); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
  ctx.fillText('N ↑', mx + mw - 25, my + 20);
}

function drawBannerAndToast(ctx, state, W, H) {
  if (state.banner.t > 0) {
    const a = Math.min(1, state.banner.t, (3.2 - state.banner.t) * 2);
    ctx.globalAlpha = Math.max(0, a);
    ctx.textAlign = 'center';
    ctx.font = '800 15px Georgia, serif'; ctx.fillStyle = '#ffd98a';
    ctx.fillText('✦  YOU HAVE ENTERED  ✦', W / 2, 74);
    ctx.font = '900 44px Georgia, serif'; ctx.fillStyle = '#fff7e0';
    ctx.shadowColor = 'rgba(60,32,8,.85)'; ctx.shadowBlur = 10;
    ctx.fillText(state.banner.text.toUpperCase(), W / 2, 118);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 190, 134); ctx.lineTo(W / 2 + 190, 134); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (state.toast.t > 0) {
    ctx.font = '700 18px Georgia, serif';
    const w = Math.min(880, ctx.measureText(state.toast.text).width + 52);
    panel(ctx, W / 2 - w / 2, H - 118, w, 44, 0.88);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e0';
    ctx.fillText(state.toast.text, W / 2, H - 89);
  }
}

function drawDialog(ctx, state, W, H) {
  if (!state.dialog) return;
  panel(ctx, W / 2 - 420, H - 196, 840, 118, 0.92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8b64c'; ctx.font = '800 17px Georgia, serif';
  ctx.fillText(state.dialog.name.toUpperCase(), W / 2 - 388, H - 162);
  ctx.fillStyle = '#fff7e0'; ctx.font = '600 21px Georgia, serif';
  wrapText(ctx, state.dialog.text, 776).slice(0, 2)
    .forEach((ln, i) => ctx.fillText(ln, W / 2 - 388, H - 130 + i * 27));
  ctx.fillStyle = '#ffd98a'; ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('E / click ▸', W / 2 + 388, H - 92);
}

function drawControlsHint(ctx, state, H) {
  ctx.font = '600 14.5px Georgia, serif'; ctx.textAlign = 'left';
  const text = state.player.sailing
    ? 'W A S D sail · Shift catch the gust · E step ashore · M atlas · H help'
    : 'W A S D move · mouse aim · click / J swing · Shift sprint · E talk / board · Q eat sunfruit · M atlas';
  const w = ctx.measureText(text).width + 30;
  panel(ctx, 18, H - 52, w, 36, 0.66);
  ctx.fillStyle = 'rgba(255,247,224,.92)';
  ctx.fillText(text, 33, H - 29);
}

export function drawHud(ctx, state, terrain, W, H, now) {
  if (state.mode === 'map') { drawFullMap(ctx, state, terrain, W, H, now); return; }
  if (state.mode === 'shop') { drawShop(ctx, state, W, H); return; }
  if (state.mode === 'help') { drawHelp(ctx, W, H); return; }
  drawQuestPanel(ctx, state, now);
  drawVitals(ctx, state);
  drawMinimap(ctx, state, terrain, W, now);
  drawBannerAndToast(ctx, state, W, H);
  drawControlsHint(ctx, state, H);
  drawDialog(ctx, state, W, H);
  if (state.mode === 'dead') {
    ctx.fillStyle = 'rgba(40,8,8,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd9d0';
    ctx.font = '900 52px Georgia, serif';
    ctx.fillText('THE SALT KEEPS YOU… BRIEFLY', W / 2, H / 2 - 10);
    ctx.font = '600 21px Georgia, serif';
    ctx.fillText('You wake in Brinehaven, lighter by some scrap. Press Enter.', W / 2, H / 2 + 34);
  }
}

function drawFullMap(ctx, state, terrain, W, H, now) {
  ctx.fillStyle = 'rgba(24,14,6,.78)'; ctx.fillRect(0, 0, W, H);
  const mw = 1000, mh = 596, mx = (W - mw) / 2, my = 22;
  panel(ctx, mx - 10, my - 10, mw + 20, mh + 64, 0.95);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.clip();
  ctx.drawImage(terrain, mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  if (state.objective) {
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4;
    ctx.setLineDash([13, 10]); ctx.lineDashOffset = -now * 44;
    ctx.beginPath();
    ctx.moveTo(mx + state.player.x * sx, my + state.player.y * sy);
    ctx.lineTo(mx + state.objective.x * sx, my + state.objective.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    const taken = lm.core && state.cores.has(lm.id);
    ctx.fillStyle = ICON_COLORS[lm.icon];
    ctx.strokeStyle = 'rgba(43,26,12,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill(); ctx.stroke();
    if (lm.core) {
      ctx.fillStyle = taken ? 'rgba(255,247,224,.55)' : '#ffd34d';
      ctx.font = '900 21px Georgia, serif';
      ctx.fillText(taken ? '✓' : '★', x, y - 14);
    }
    ctx.font = '800 16.5px Georgia, serif';
    const w = ctx.measureText(lm.name).width;
    ctx.fillStyle = 'rgba(250,240,214,.88)';
    ctx.beginPath(); ctx.roundRect(x - w / 2 - 7, y + 12, w + 14, 24, 6); ctx.fill();
    ctx.fillStyle = '#5d3d1e'; ctx.fillText(lm.name, x, y + 29);
  }
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f7a7d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#fff7e0'; ctx.font = '800 15px Georgia, serif';
  ctx.fillText('YOU', px, py - 20);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 26px Georgia, serif';
  ctx.fillText('✦ THE SALT & CINDER ATLAS ✦', W / 2, my + mh + 38);
  ctx.font = '600 15.5px Georgia, serif'; ctx.fillStyle = 'rgba(255,247,224,.85)';
  ctx.fillText('★ Sun Core shrine   ● landmark   ➤ gold route to your objective   ·   M / Esc to close', W / 2, my + mh + 60);
}

function drawShop(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(24,14,6,.6)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, H / 2 - 218, 660, 436, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8b64c'; ctx.font = '900 31px Georgia, serif';
  ctx.fillText('MIRA’S FORGE', W / 2, H / 2 - 168);
  ctx.fillStyle = '#fff7e0'; ctx.font = '600 17px Georgia, serif';
  ctx.fillText(`“Scrap talks, runner.”   You carry ◆ ${state.scrap} scrap`, W / 2, H / 2 - 138);
  UPGRADE_INFO.forEach((u, i) => {
    const y = H / 2 - 104 + i * 92, lvl = state.upgrades[u.id], cost = upgradeCost(state, u.id);
    const afford = state.scrap >= cost;
    ctx.fillStyle = afford ? 'rgba(255,240,210,.1)' : 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 288, y, 576, 78, 12); ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(232,182,76,.8)' : 'rgba(255,240,210,.25)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(W / 2 - 288, y, 576, 78, 12); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd34d'; ctx.font = '900 24px Georgia, serif';
    ctx.fillText(`${i + 1}`, W / 2 - 262, y + 48);
    ctx.fillStyle = '#fff7e0'; ctx.font = '800 21px Georgia, serif';
    ctx.fillText(`${u.name}  ${'◆'.repeat(lvl)}${'◇'.repeat(Math.max(0, 3 - lvl))}`, W / 2 - 224, y + 34);
    ctx.font = '600 15.5px Georgia, serif'; ctx.fillStyle = 'rgba(255,247,224,.85)';
    ctx.fillText(u.desc, W / 2 - 224, y + 60);
    ctx.textAlign = 'right'; ctx.font = '800 19px Georgia, serif';
    ctx.fillStyle = afford ? '#ffe9a8' : '#e88a7a';
    ctx.fillText(`◆ ${cost}`, W / 2 + 262, y + 48);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,247,224,.85)';
  ctx.font = '600 15.5px Georgia, serif';
  ctx.fillText('Press 1 · 2 · 3 to forge   —   Esc to leave', W / 2, H / 2 + 196);
}

function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(24,14,6,.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, H / 2 - 252, 720, 504, 0.96);
  ctx.textAlign = 'center'; ctx.fillStyle = '#e8b64c';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText('HOW TO CROSS THE SALT', W / 2, H / 2 - 206);
  const rows = [
    ['W A S D / arrows', 'Walk (the world is yours to cross)'],
    ['Mouse + click, or J', 'Aim and swing your blade'],
    ['Shift', 'Sprint — watch the stamina bar'],
    ['E', 'Talk · board or leave a sand-sail · take a Sun Core'],
    ['Q', 'Eat a sunfruit and mend'],
    ['M', 'Open the full atlas map'],
    ['H', 'This help'],
    ['N', 'Mute / unmute the wind and strings'],
    ['Esc', 'Close panels'],
  ];
  ctx.font = '600 18px Georgia, serif';
  rows.forEach(([k, v], i) => {
    const y = H / 2 - 156 + i * 40;
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd34d'; ctx.font = '800 18px Georgia, serif';
    ctx.fillText(k, W / 2 - 26, y);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff7e0'; ctx.font = '600 18px Georgia, serif';
    ctx.fillText(v, W / 2 + 4, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,247,224,.85)';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('Recover the five Sun Cores, sail the flats, walk the rocks,', W / 2, H / 2 + 196);
  ctx.fillText('and bring summer home to Brinehaven. Progress saves itself.', W / 2, H / 2 + 220);
}

export function drawTitle(ctx, state, W, H, now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(43,20,8,.42)'); g.addColorStop(0.55, 'rgba(43,20,8,.18)');
  g.addColorStop(1, 'rgba(43,20,8,.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = '800 19px Georgia, serif';
  ctx.fillText('✦  AN OPEN-WORLD SALVAGE ADVENTURE  ✦', W / 2, 118);
  ctx.shadowColor = 'rgba(60,32,8,.9)'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff7e0'; ctx.font = '900 92px Georgia, serif';
  ctx.fillText('SALT & CINDER', W / 2, 206);
  ctx.font = '900 64px Georgia, serif'; ctx.fillStyle = '#ffd34d';
  ctx.fillText('A T L A S', W / 2, 276);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(W / 2 - 300, 302); ctx.lineTo(W / 2 - 34, 302);
  ctx.moveTo(W / 2 + 34, 302); ctx.lineTo(W / 2 + 300, 302); ctx.stroke();
  coreDiamond(ctx, W / 2, 302, true, now);
  ctx.fillStyle = '#fff7e0'; ctx.font = '600 22px Georgia, serif';
  ctx.fillText('The forge of Brinehaven is cold. Five Sun Cores sleep in the landmarks', W / 2, 348);
  ctx.fillText('of a dried-up sea — cross it on foot and by sand-sail, and bring summer home.', W / 2, 378);
  const pulse = 0.75 + Math.sin(now * 3) * 0.25;
  panel(ctx, W / 2 - 292, 424, 584, 62, 0.88);
  ctx.fillStyle = `rgba(255,233,168,${pulse})`; ctx.font = '900 24px Georgia, serif';
  ctx.fillText(state.hasSave ? '▶  CLICK OR PRESS ENTER TO CONTINUE' : '▶  CLICK OR PRESS ENTER TO SET OUT', W / 2, 464);
  ctx.fillStyle = 'rgba(255,247,224,.92)'; ctx.font = '600 16.5px Georgia, serif';
  ctx.fillText('WASD move · mouse aim · click swing · E talk & board · M atlas map · H help', W / 2, 530);
  ctx.fillText('A complete little world: 9 landmarks · 5 shrines · guardians, wraiths & scorpions · lore, loot & upgrades', W / 2, 558);
  if (state.hasSave) {
    ctx.fillStyle = 'rgba(255,217,138,.9)';
    ctx.fillText('Saved progress found — press R on this screen to start a fresh atlas.', W / 2, 592);
  }
}

export function drawWin(ctx, state, W, H, now) {
  ctx.fillStyle = 'rgba(43,20,8,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, H / 2 - 240, 800, 480, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = '800 18px Georgia, serif';
  ctx.fillText('✦  THE FORGE ROARS AGAIN  ✦', W / 2, H / 2 - 186);
  ctx.fillStyle = '#fff7e0'; ctx.font = '900 56px Georgia, serif';
  ctx.fillText('SUMMER, BROUGHT HOME', W / 2, H / 2 - 126);
  for (let i = 0; i < 5; i++) coreDiamond(ctx, W / 2 - 76 + i * 38, H / 2 - 78, true, now + i);
  ctx.font = '600 21px Georgia, serif'; ctx.fillStyle = '#fff7e0';
  ctx.fillText('Five Sun Cores ring the forge of Brinehaven, and the whole salt', W / 2, H / 2 - 28);
  ctx.fillText('glitters like the sea it used to be. Mira is already hammering.', W / 2, H / 2 + 4);
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Guardians & beasts felled: ${state.kills}    ·    Tablets read: ${state.tablets.size}/8    ·    Scrap in hand: ◆ ${state.scrap}`, W / 2, H / 2 + 58);
  ctx.fillText(`Landmarks discovered: ${state.visited.size}/9`, W / 2, H / 2 + 90);
  const pulse = 0.75 + Math.sin(now * 3) * 0.25;
  ctx.fillStyle = `rgba(255,233,168,${pulse})`; ctx.font = '900 24px Georgia, serif';
  ctx.fillText('▶  PRESS ENTER TO KEEP ROAMING THE ATLAS', W / 2, H / 2 + 158);
  ctx.fillStyle = 'rgba(255,247,224,.8)'; ctx.font = '600 15.5px Georgia, serif';
  ctx.fillText('The world stays open: finish the tablets, master the forge, sail to every shore.', W / 2, H / 2 + 194);
}
