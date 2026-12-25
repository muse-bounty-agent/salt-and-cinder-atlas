// save.js — progress persists in localStorage: where you stand, the cores
// you carry, scrap, upgrades, tablets read and shards gathered. A fresh
// browser simply starts a fresh atlas; nothing leaves the machine.

const KEY = 'salt-and-cinder-atlas-v1';

export function saveGame(state) {
  try {
    const data = {
      x: state.player.x, y: state.player.y, hp: state.player.hp,
      cores: [...state.cores], scrap: state.scrap, fruit: state.fruit,
      upgrades: state.upgrades, tablets: [...state.tablets],
      shardsTaken: state.world.shards.map(s => s.taken ? 1 : 0).join(''),
      won: state.won, timeOfDay: state.timeOfDay, kills: state.kills,
    };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* storage unavailable: the run simply is not kept */ }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
