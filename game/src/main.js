// main.js — Salt & Cinder Atlas: game state, input, movement on foot and
// by sand-sail, sword combat, enemy behaviour, the five-core quest chain,
// talking, trading, saving, and the main loop. Rendering lives in
// render.js, reading in hud.js, the land itself in terrain.js.

import { WORLD, LANDMARKS, BUILDINGS, MESAS, NPCS, ENEMY_SPAWNS, SKIFFS, TABLETS, scatterWorld } from './world-data.js';
import { paintTerrain, inPool } from './terrain.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawWin, UPGRADE_INFO, upgradeCost } from './hud.js';
import { initAudio, toggleMute, sfx, updateMusic } from './audio.js';
import { saveGame, loadGame, clearSave } from './save.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const terrain = paintTerrain();
const params = new URLSearchParams(location.search);

const state = {
  mode: 'title', // title | play | map | shop | help | win | dead
  world: scatterWorld(),
  player: {
    x: 700, y: 1930, vx: 0, vy: 0, angle: -0.6, hp: 20, maxHp: 20, stam: 100,
    swingT: 0, swingAngle: 0, swingCd: 0, hurtT: 0, walkPhase: 0, moving: false, sailing: null,
  },
  enemies: ENEMY_SPAWNS.map(s => ({
    kind: s.kind, x: s.x, y: s.y, homeX: s.x, homeY: s.y, vx: 0, vy: 0,
    hp: s.kind === 'golem' ? 34 : s.kind === 'wraith' ? 12 : 10,
    maxHp: s.kind === 'golem' ? 34 : s.kind === 'wraith' ? 12 : 10,
    angle: 0, atkCd: 0, windup: 0, flashT: 0, moving: false, aggro: false,
    guardianFor: s.kind === 'golem'
      ? LANDMARKS.filter(l => l.core).sort((a, b) =>
          Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0].id
      : null,
  })),
  npcs: NPCS.map(n => ({ ...n, lineIdx: 0, face: 1 })),
  skiffs: SKIFFS.map(s => ({ ...s, vx: 0, vy: 0, speed: 0 })),
  cores: new Set(), scrap: 12, fruit: 1, tablets: new Set(), visited: new Set(['brinehaven']),
  upgrades: { sword: 0, armor: 0, sail: 0 }, kills: 0, won: false,
  objective: null, questText: '', dialog: null,
  banner: { text: '', t: 0 }, toast: { text: '', t: 0 },
  particles: [], floaters: [], projectiles: [],
  timeOfDay: 0.1, shake: 0, hurtFlash: 0, saveTimer: 0, hasSave: false, muted: false,
};
const cam = { x: 0, y: 0 };
let camOverride = null;

function toast(text, secs = 3.6) { state.toast = { text, t: secs }; }
function banner(text) { state.banner = { text, t: 3.2 }; }
function floater(x, y, text, color = '#ffe9a8', size = 19) {
  state.floaters.push({ x, y, text, color, size, life: 1.15 });
}
function burst(x, y, color, n = 16, speed = 190, size = 4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.55 + Math.random() * 0.5, maxLife: 1, color, size: size * (0.6 + Math.random()) });
  }
}

// ------------------------------------------------------------- quest logic
function updateObjective() {
  const p = state.player;
  if (state.cores.size < 5) {
    const left = LANDMARKS.filter(l => l.core && !state.cores.has(l.id))
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const next = left[0];
    state.objective = { x: next.x, y: next.y, label: next.name, id: next.id };
    state.questText = state.cores.size === 0
      ? 'Recover the Sun Cores from the five shrines. Defeat each guardian, then take its core with E.'
      : `Recover the remaining Sun Cores (${state.cores.size}/5 carried). Nearest shrine: ${next.name}.`;
  } else if (!state.won) {
    state.objective = { x: 640, y: 1840, label: 'Brinehaven Forge', id: 'forge' };
    state.questText = 'All five Sun Cores! Bring them home to Mira at the Brinehaven forge.';
  } else {
    state.objective = null;
    state.questText = 'Summer is home. Roam the atlas: tablets, loot and every last shore.';
  }
  statusEl.textContent = state.questText;
}

// ------------------------------------------------------------------- input
const keys = new Set();
const mouse = { x: W / 2, y: H / 2, down: false, seen: false };
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * W;
  mouse.y = (e.clientY - r.top) / r.height * H;
  mouse.seen = true;
});
canvas.addEventListener('pointerdown', e => {
  initAudio();
  if (state.mode === 'title') { startGame(); return; }
  if (state.dialog) { state.dialog = null; return; }
  if (state.mode === 'play') swing();
  void e;
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  initAudio();
  if (state.mode === 'title') {
    if (k === 'enter' || k === ' ') startGame();
    if (k === 'r' && state.hasSave) { clearSave(); location.reload(); }
    return;
  }
  if (state.mode === 'dead' && k === 'enter') { respawn(); return; }
  if (state.mode === 'win' && (k === 'enter' || k === 'escape')) { state.mode = 'play'; updateObjective(); return; }
  if (k === 'm') state.mode = state.mode === 'map' ? 'play' : 'map';
  else if (k === 'h') state.mode = state.mode === 'help' ? 'play' : 'help';
  else if (k === 'escape') { state.mode = 'play'; state.dialog = null; }
  else if (k === 'n') { state.muted = toggleMute(); toast(state.muted ? 'Sound off — just the wind in your head.' : 'Sound on.'); }
  else if (state.mode === 'shop' && ['1', '2', '3'].includes(k)) buyUpgrade(UPGRADE_INFO[+k - 1].id);
  else if (state.mode === 'play') {
    if (k === 'e') interact();
    if (k === 'j' || k === ' ') swing();
    if (k === 'q') eatFruit();
  }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

function startGame() {
  state.mode = 'play';
  banner('Brinehaven');
  toast('Follow the gold route. Talk to Mira at the forge, or set out for the nearest shrine.', 5);
  updateObjective();
}

function respawn() {
  const p = state.player;
  p.x = 700; p.y = 1930; p.vx = p.vy = 0; p.hp = p.maxHp; p.sailing = null;
  state.scrap = Math.max(0, state.scrap - Math.ceil(state.scrap * 0.2));
  state.mode = 'play'; banner('Brinehaven'); updateObjective(); saveGame(state);
}

function eatFruit() {
  const p = state.player;
  if (state.fruit <= 0) { toast('No sunfruit. They grow by the pools — look for orange glints.'); return; }
  if (p.hp >= p.maxHp) { toast('Already hale. Save the sunfruit for a worse moment.'); return; }
  state.fruit--; p.hp = Math.min(p.maxHp, p.hp + 7);
  sfx.fruit(); floater(p.x, p.y - 84, '+7 ♥', '#a8e6cf', 21);
  burst(p.x, p.y - 40, '#ffb03a', 10, 120, 3.4);
}

function buyUpgrade(id) {
  const cost = upgradeCost(state, id);
  if (state.scrap < cost) { toast(`Mira shakes her head: “${cost} scrap, runner. The shards are out there.”`); return; }
  state.scrap -= cost; state.upgrades[id]++;
  if (id === 'armor') { state.player.maxHp += 4; state.player.hp = state.player.maxHp; }
  sfx.upgrade(); burst(state.player.x, state.player.y - 50, '#ffd34d', 22, 220, 4);
  toast(`${UPGRADE_INFO.find(u => u.id === id).name} forged to level ${state.upgrades[id]}.`);
  saveGame(state);
}

// ------------------------------------------------------------------ combat
function swing() {
  const p = state.player;
  if (p.sailing || p.swingCd > 0 || state.dialog) return;
  p.swingCd = 0.38; p.swingT = 0.22; p.swingAngle = p.angle;
  sfx.swing();
  const dmg = 2 + state.upgrades.sword * 2;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - p.x, dy = e.y - p.y, dist = Math.hypot(dx, dy);
    const reach = e.kind === 'golem' ? 128 : 96;
    if (dist > reach) continue;
    let diff = Math.abs(Math.atan2(dy, dx) - p.angle) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.25 && dist > 44) continue;
    e.hp -= dmg; e.flashT = 0.14; e.aggro = true;
    const kb = e.kind === 'golem' ? 26 : 210;
    e.vx += dx / (dist || 1) * kb; e.vy += dy / (dist || 1) * kb;
    sfx.hit(); floater(e.x, e.y - (e.kind === 'golem' ? 176 : 66), `-${dmg}`, '#ffd9a0', 20);
    burst(e.x, e.y - 30, e.kind === 'wraith' ? '#8a5fd6' : '#e8912d', 10, 180, 3.6);
    if (e.hp <= 0) killEnemy(e);
  }
}

function killEnemy(e) {
  state.kills++;
  const loot = e.kind === 'golem' ? 40 : e.kind === 'wraith' ? 14 : 9;
  state.scrap += loot;
  floater(e.x, e.y - 96, `+◆ ${loot} scrap`, '#ffe9a8', 21);
  burst(e.x, e.y - 34, '#ffd34d', 30, 280, 4.6);
  burst(e.x, e.y - 34, e.kind === 'wraith' ? '#8a5fd6' : '#c9452c', 20, 220, 4);
  if (e.kind === 'golem') {
    state.shake = Math.max(state.shake, 9); sfx.slam();
    const lm = LANDMARKS.find(l => l.id === e.guardianFor);
    toast(`The guardian of ${lm.name} crumbles. The Sun Core is yours to take — press E at the shrine.`, 5);
    banner('Guardian Felled');
  }
  if (Math.random() < 0.35) { state.fruit++; floater(e.x, e.y - 122, '+🍊 sunfruit', '#ffb03a', 18); }
  updateObjective(); saveGame(state);
}

function hurtPlayer(dmg, fromX, fromY) {
  const p = state.player;
  if (p.hurtT > 0 || state.mode !== 'play') return;
  p.hp -= dmg; p.hurtT = 0.75; state.hurtFlash = 0.35; state.shake = Math.max(state.shake, 6);
  const dx = p.x - fromX, dy = p.y - fromY, d = Math.hypot(dx, dy) || 1;
  if (!p.sailing) { p.vx += dx / d * 260; p.vy += dy / d * 260; }
  sfx.hurt(); floater(p.x, p.y - 92, `-${dmg} ♥`, '#ff9a8a', 20);
  if (p.hp <= 0) { p.hp = 0; state.mode = 'dead'; sfx.die(); }
}

// -------------------------------------------------------------- interaction
function interact() {
  const p = state.player;
  if (state.dialog) { state.dialog = null; return; }
  if (p.sailing) {
    p.sailing = null; p.x += 46; p.y += 30;
    toast('Ashore. The skiff waits where you left it.'); sfx.board(); return;
  }
  // Sun Core shrines first: they are the point of everything.
  for (const lm of LANDMARKS) {
    if (!lm.core || state.cores.has(lm.id)) continue;
    if (Math.hypot(p.x - lm.x, p.y - lm.y) < 92) {
      const guardian = state.enemies.find(e => e.guardianFor === lm.id && e.hp > 0);
      if (guardian) { toast('The stone guardian still stands over this core. Fell it first.'); return; }
      state.cores.add(lm.id); sfx.core();
      burst(lm.x, lm.y - 70, '#ffd34d', 46, 320, 5);
      banner('Sun Core Recovered');
      toast(state.cores.size === 5
        ? 'That is all five! Sail or run home to Mira at the Brinehaven forge.'
        : `${state.cores.size} of 5 Sun Cores carried. The gold route points to the next shrine.`, 5);
      updateObjective(); saveGame(state); return;
    }
  }
  // The forge: victory, or Mira's shop.
  if (Math.hypot(p.x - 700, p.y - 1875) < 110) {
    if (state.cores.size === 5 && !state.won) {
      state.won = true; state.mode = 'win'; sfx.win();
      burst(620, 1760, '#ffd34d', 70, 380, 5); burst(620, 1760, '#ff8a3c', 50, 300, 4.4);
      saveGame(state); return;
    }
    state.mode = 'shop'; sfx.talk(); return;
  }
  for (const npc of state.npcs) {
    if (npc.role === 'forge') continue;
    if (Math.hypot(p.x - npc.x, p.y - npc.y) < 95) {
      let text = npc.lines[npc.lineIdx++ % npc.lines.length];
      if (npc.role === 'elder' && state.objective)
        text = `Nearest shrine is ${state.objective.label}. Follow the gold route, runner — and sail the flats.`;
      if (npc.role === 'trader' && state.cores.size >= 3)
        text = `${state.cores.size} cores already? The whole market is betting on you now.`;
      state.dialog = { name: npc.name, text }; sfx.talk(); return;
    }
  }
  for (const s of state.skiffs) {
    if (Math.hypot(p.x - s.x, p.y - s.y) < 104) {
      p.sailing = s; p.x = s.x; p.y = s.y; sfx.board();
      toast('Aboard the sand-sail. WASD to steer her, Shift for a gust, E to step ashore.', 4.4);
      return;
    }
  }
  toast('Nothing to do here but admire the salt. (E talks, boards and takes cores.)', 2.6);
}

// ---------------------------------------------------------------- movement
const SOLIDS = [
  ...BUILDINGS.map(b => ({ x: b.x, y: b.y + 8, r: Math.max(b.w, b.h) * 0.4 })),
  ...MESAS.map(m => ({ x: m.x, y: m.y - 10, r: m.rx * 0.52 })),
  { x: 2780, y: 730, r: 150 }, { x: 3020, y: 1840, r: 150 },
  { x: 1412, y: 1080, r: 46 }, { x: 1628, y: 1080, r: 46 },
];
function collide(o, radius) {
  for (const s of SOLIDS) {
    const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy), min = s.r + radius;
    if (d > 0.01 && d < min) { o.x = s.x + dx / d * min; o.y = s.y + dy / d * min; }
  }
  o.x = Math.max(76, Math.min(WORLD.w - 76, o.x));
  o.y = Math.max(86, Math.min(WORLD.h - 66, o.y));
}

function inputVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const d = Math.hypot(x, y);
  return d ? { x: x / d, y: y / d } : { x: 0, y: 0 };
}

function updatePlayer(dt) {
  const p = state.player;
  const iv = inputVector();
  p.swingT = Math.max(0, p.swingT - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (p.sailing) {
    const s = p.sailing;
    const gust = keys.has('shift') && p.stam > 2;
    const top = (gust ? 780 : 560) + state.upgrades.sail * 70;
    if (iv.x || iv.y) {
      const want = Math.atan2(iv.y, iv.x);
      let diff = want - s.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
      s.speed = Math.min(top, s.speed + 420 * dt);
    } else s.speed = Math.max(0, s.speed - 190 * dt);
    if (gust && s.speed > 60) p.stam = Math.max(0, p.stam - 15 * dt);
    else p.stam = Math.min(100, p.stam + 13 * dt);
    const nx = s.x + Math.cos(s.angle) * s.speed * dt;
    const ny = s.y + Math.sin(s.angle) * s.speed * dt;
    if (inPool(nx, ny)) { s.speed *= 0.32; toast('Brine! A sand-sail is no boat — steer around the pools.', 2.4); }
    else { s.x = nx; s.y = ny; }
    collide(s, 34);
    p.x = s.x; p.y = s.y; p.angle = s.angle; p.moving = s.speed > 30;
    if (s.speed > 190 && Math.random() < 0.75)
      state.particles.push({ x: s.x - Math.cos(s.angle) * 52, y: s.y - Math.sin(s.angle) * 52 + 14,
        vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 50,
        life: 0.7, maxLife: 0.7, color: 'rgba(240,220,175,.9)', size: 4.6 });
    return;
  }
  const sprinting = keys.has('shift') && p.stam > 1 && (iv.x || iv.y);
  const poolSlow = inPool(p.x, p.y) ? 0.55 : 1;
  const speed = (sprinting ? 392 + state.upgrades.sail * 16 : 268) * poolSlow;
  if (sprinting) p.stam = Math.max(0, p.stam - 24 * dt);
  else p.stam = Math.min(100, p.stam + (16 + state.upgrades.sail * 3) * dt);
  p.vx += (iv.x * speed - p.vx) * Math.min(1, dt * 11);
  p.vy += (iv.y * speed - p.vy) * Math.min(1, dt * 11);
  p.x += p.vx * dt; p.y += p.vy * dt;
  collide(p, 17);
  p.moving = Math.hypot(p.vx, p.vy) > 34;
  if (p.moving) p.walkPhase += dt * (sprinting ? 13.5 : 10);
  else p.walkPhase += dt * 2;
  if (mouse.seen) p.angle = Math.atan2(cam.y + mouse.y - (p.y - 30), cam.x + mouse.x - p.x);
  else if (p.moving) p.angle = Math.atan2(p.vy, p.vx);
  if (sprinting && Math.random() < 0.5)
    state.particles.push({ x: p.x, y: p.y + 4, vx: -p.vx * 0.24, vy: -p.vy * 0.24 - 14,
      life: 0.5, maxLife: 0.5, color: 'rgba(240,220,175,.85)', size: 3.6 });
}

// ------------------------------------------------------------------ enemies
function updateEnemies(dt) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    e.flashT = Math.max(0, e.flashT - dt);
    e.atkCd = Math.max(0, e.atkCd - dt);
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
    const aggroRange = e.kind === 'golem' ? 400 : e.kind === 'wraith' ? 460 : 350;
    if (dist < aggroRange && state.mode === 'play') e.aggro = true;
    if (dist > 780) e.aggro = false;
    let tx = 0, ty = 0, speed = 0;
    e.moving = false;
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) {
        if (e.kind === 'golem') {
          sfx.slam(); state.shake = Math.max(state.shake, 10);
          burst(e.x, e.y + 10, '#c48f5c', 34, 330, 5);
          if (dist < 138) hurtPlayer(4, e.x, e.y);
          e.atkCd = 1.5;
        } else if (e.kind === 'wraith') {
          sfx.spit();
          const a = Math.atan2(dy, dx);
          state.projectiles.push({ x: e.x, y: e.y - 44, vx: Math.cos(a) * 345, vy: Math.sin(a) * 345, life: 2.4 });
          e.atkCd = 2.15;
        }
      }
    } else if (e.aggro && state.mode === 'play') {
      e.angle = Math.atan2(dy, dx);
      if (e.kind === 'scorpion') {
        if (dist > 54) { tx = dx / dist; ty = dy / dist; speed = 168; }
        else if (e.atkCd <= 0) { hurtPlayer(2, e.x, e.y); e.atkCd = 0.95; }
      } else if (e.kind === 'wraith') {
        if (dist > 330) { tx = dx / dist; ty = dy / dist; speed = 128; }
        else if (dist < 215) { tx = -dx / dist; ty = -dy / dist; speed = 108; }
        else { tx = -dy / dist * 0.55; ty = dx / dist * 0.55; speed = 74; }
        if (dist < 470 && e.atkCd <= 0) e.windup = 0.52;
      } else { // golem
        if (dist > 118) { tx = dx / dist; ty = dy / dist; speed = 88; }
        else if (e.atkCd <= 0) e.windup = 0.68;
      }
    } else {
      // Drift home and patrol a little.
      const hx = e.homeX - e.x, hy = e.homeY - e.y, hd = Math.hypot(hx, hy);
      if (hd > 26) { tx = hx / hd; ty = hy / hd; speed = 52; e.angle = Math.atan2(hy, hx); }
    }
    // Separation so packs do not stack into one sprite.
    for (const o of state.enemies) {
      if (o === e || o.hp <= 0) continue;
      const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy);
      if (sd > 0.1 && sd < 58) { tx += sx / sd * 0.7; ty += sy / sd * 0.7; }
    }
    const td = Math.hypot(tx, ty);
    if (td > 0.1 && speed > 0) {
      e.vx += (tx / td * speed - e.vx) * Math.min(1, dt * 5);
      e.vy += (ty / td * speed - e.vy) * Math.min(1, dt * 5);
      e.moving = true;
    } else { e.vx *= Math.max(0, 1 - dt * 6); e.vy *= Math.max(0, 1 - dt * 6); }
    e.x += e.vx * dt; e.y += e.vy * dt;
    collide(e, e.kind === 'golem' ? 40 : 22);
  }
  // Projectiles.
  for (const pr of state.projectiles) {
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if (Math.hypot(pr.x - p.x, pr.y - (p.y - 34)) < 30) {
      pr.life = 0; hurtPlayer(2, pr.x - pr.vx * 0.1, pr.y - pr.vy * 0.1);
      burst(pr.x, pr.y, '#4ad8a8', 12, 170, 3.6);
    }
  }
  state.projectiles = state.projectiles.filter(pr => pr.life > 0);
}

// --------------------------------------------------------------- pickups etc
function updateWorld(dt) {
  const p = state.player;
  for (const s of state.world.shards) {
    if (!s.taken && Math.hypot(p.x - s.x, p.y - s.y) < 46) {
      s.taken = true; state.scrap += 6; sfx.pickup();
      floater(s.x, s.y - 44, '+◆ 6', '#ffe9a8', 17);
      burst(s.x, s.y - 14, '#ffd34d', 8, 130, 3);
    }
  }
  for (const f of state.world.fruit) {
    if (!f.taken && Math.hypot(p.x - f.x, p.y - f.y) < 46) {
      f.taken = true; state.fruit++; sfx.fruit();
      floater(f.x, f.y - 44, '+🍊 sunfruit (Q)', '#ffb03a', 17);
    }
  }
  TABLETS.forEach((t, i) => {
    if (!state.tablets.has(i) && Math.hypot(p.x - t.x, p.y - t.y) < 62) {
      state.tablets.add(i); state.scrap += 10; sfx.pickup();
      toast(`${t.text}  (+◆ 10 scrap · ${state.tablets.size}/8 tablets)`, 5.2);
      saveGame(state);
    }
  });
  for (const lm of LANDMARKS) {
    if (!state.visited.has(lm.id) && Math.hypot(p.x - lm.x, p.y - lm.y) < 285) {
      state.visited.add(lm.id); banner(lm.name);
      toast(lm.blurb, 4.2); saveGame(state);
    }
  }
  for (const npc of state.npcs)
    npc.face = p.x >= npc.x ? 1 : -1;
  state.banner.t = Math.max(0, state.banner.t - dt);
  state.toast.t = Math.max(0, state.toast.t - dt);
  state.hurtFlash = Math.max(0, state.hurtFlash - dt);
  state.shake = Math.max(0, state.shake - dt * 26);
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter(pt => pt.life > 0);
  for (const f of state.floaters) { f.y -= 44 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter(f => f.life > 0);
  state.timeOfDay = (state.timeOfDay + dt / 260) % 1;
  state.saveTimer -= dt;
  if (state.saveTimer <= 0 && state.mode === 'play') { state.saveTimer = 6; saveGame(state); }
}

// -------------------------------------------------------------------- save
function applySave() {
  const data = loadGame();
  if (!data) return;
  state.hasSave = true;
  const p = state.player;
  p.x = data.x ?? p.x; p.y = data.y ?? p.y;
  state.upgrades = { ...state.upgrades, ...data.upgrades };
  p.maxHp = 20 + state.upgrades.armor * 4;
  p.hp = Math.min(p.maxHp, data.hp ?? p.maxHp);
  state.cores = new Set(data.cores || []);
  state.scrap = data.scrap ?? state.scrap;
  state.fruit = data.fruit ?? state.fruit;
  state.tablets = new Set(data.tablets || []);
  state.won = !!data.won; state.kills = data.kills || 0;
  state.timeOfDay = data.timeOfDay ?? state.timeOfDay;
  if (data.shardsTaken) state.world.shards.forEach((s, i) => { s.taken = data.shardsTaken[i] === '1'; });
  // Guardians of cores already carried stay felled.
  for (const e of state.enemies)
    if (e.guardianFor && state.cores.has(e.guardianFor)) e.hp = 0;
}

// ------------------------------------------------------- screenshot staging
// ?shot=cover|map|combat|skiff poses a real moment of play for the entry's
// screenshots: same code, same world, just a chosen place and hour.
function stageShot(name) {
  const p = state.player;
  state.mode = 'play'; state.hasSave = false;
  if (name === 'cover') {
    state.cores = new Set(['crater']); state.scrap = 64; state.fruit = 3;
    state.tablets = new Set([0, 3]); state.timeOfDay = 0.085;
    p.x = 1085; p.y = 1905; p.angle = -2.3; p.hp = 20;
    state.visited = new Set(['brinehaven', 'pools']);
    camOverride = { x: 435, y: 1425 };
    banner('Brinehaven');
    toast('Recover the Sun Cores from the five shrines — the gold route leads the way.', 99);
  } else if (name === 'map') {
    state.cores = new Set(['dunes', 'spires']); state.scrap = 118; state.fruit = 4;
    state.tablets = new Set([0, 1, 3, 5]); state.timeOfDay = 0.16;
    p.x = 2380; p.y = 1320; p.angle = -0.7;
    state.mode = 'map';
  } else if (name === 'combat') {
    state.cores = new Set(['dunes']); state.scrap = 87; state.fruit = 2;
    state.tablets = new Set([0, 3, 5]); state.timeOfDay = 0.2;
    p.x = 1828; p.y = 742; p.angle = -0.55; p.hp = 15; p.swingT = 0.16; p.swingAngle = -0.55;
    state.visited = new Set(['brinehaven', 'pools', 'mesagate', 'spires']);
    const golem = state.enemies.find(e => e.guardianFor === 'spires');
    golem.x = 1968; golem.y = 648; golem.hp = 21; golem.aggro = true; golem.windup = 0.55;
    const sc = state.enemies.find(e => e.kind === 'scorpion');
    sc.x = 1712; sc.y = 852; sc.hp = 6; sc.aggro = true; sc.angle = -0.5;
    const wr = state.enemies.find(e => e.kind === 'wraith');
    wr.x = 2112; wr.y = 782; wr.hp = 9; wr.aggro = true; wr.windup = 0.4;
    camOverride = { x: 1420, y: 322 };
    banner('Crystal Spires');
    floater(1968, 472, '-6', '#ffd9a0', 22);
    floater(1712, 788, '-4', '#ffd9a0', 19);
    toast('The Spires guardian winds up a slam — dodge the red ring!', 99);
  } else if (name === 'skiff') {
    state.cores = new Set(['dunes', 'spires', 'crater']); state.scrap = 142; state.fruit = 5;
    state.tablets = new Set([0, 1, 3, 5, 6]); state.timeOfDay = 0.465;
    const s = state.skiffs[1];
    s.x = 2525; s.y = 1185; s.angle = -0.92; s.speed = 640;
    p.sailing = s; p.x = s.x; p.y = s.y; p.angle = s.angle; p.stam = 72;
    state.visited = new Set(['brinehaven', 'pools', 'mesagate', 'spires', 'dunes', 'oasis']);
    camOverride = { x: 1935, y: 745 };
    banner('The Open Salt');
    toast('Full sail for the Wreck of the Auric — her Sun Core still waits in the hold.', 99);
    for (let i = 0; i < 26; i++)
      state.particles.push({ x: s.x - Math.cos(s.angle) * (50 + i * 9), y: s.y - Math.sin(s.angle) * (50 + i * 9) + 14 + (Math.random() - 0.5) * 26,
        vx: -Math.cos(s.angle) * 80, vy: (Math.random() - 0.5) * 40,
        life: 0.8, maxLife: 0.8, color: 'rgba(240,220,175,.9)', size: 4.4 });
  }
  updateObjective();
  if (state.banner.text) state.banner.t = 2.3; // hold the banner at full strength
  if (name === 'cover') state.objective = { x: 860, y: 640, label: 'Glass Dunes', id: 'dunes' };
}

// --------------------------------------------------------------------- loop
applySave();
updateObjective();
const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(nowMs) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (nowMs - last) / 1000 || 0.016);
  last = nowMs;
  const now = nowMs / 1000;
  if (state.mode === 'play') {
    const step = shot ? dt * 0.12 : dt; // staged screenshots hold their pose
    updatePlayer(step); updateEnemies(step); updateWorld(step);
    updateMusic(dt, true);
  } else if (state.mode === 'title') {
    state.timeOfDay = 0.09 + Math.sin(now * 0.05) * 0.012;
    updateWorld(dt * 0.4);
  }
  // Camera: follow the runner, or drift over Brinehaven behind the title.
  if (camOverride) { cam.x = camOverride.x; cam.y = camOverride.y; }
  else if (state.mode === 'title') {
    cam.x = 330 + Math.sin(now * 0.07) * 130;
    cam.y = 1330 + Math.cos(now * 0.05) * 70;
  } else {
    const tx = Math.max(0, Math.min(WORLD.w - W, state.player.x - W / 2));
    const ty = Math.max(0, Math.min(WORLD.h - H, state.player.y - H / 2));
    cam.x += (tx - cam.x) * Math.min(1, dt * 6);
    cam.y += (ty - cam.y) * Math.min(1, dt * 6);
  }
  const shx = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shy = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  ctx.save(); ctx.translate(shx, shy);
  drawScene(ctx, state, terrain, cam, W, H, now);
  ctx.restore();
  if (state.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,40,30,${state.hurtFlash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (state.mode === 'title') drawTitle(ctx, state, W, H, now);
  else {
    drawHud(ctx, state, terrain, W, H, now);
    if (state.mode === 'win') drawWin(ctx, state, W, H, now);
  }
}
requestAnimationFrame(frame);
