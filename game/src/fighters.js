// fighters.js — the Ember Clash roster and fighter state factory.
// Three original kiln-yard duelists with distinct silhouettes and stats.

export const ROSTER = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Kiln Dancer',
    blurb: 'Fast feet, faster scarf. Wins by tempo.',
    archetype: 'dancer',
    colors: { main: '#ff7a2f', dark: '#c2410c', accent: '#ffd166', skin: '#f2c094', cloth: '#7c2d12' },
    maxHp: 100,
    walkSpeed: 4.6,
    reachScale: 1.0,
    damageScale: 0.95,
    recoveryScale: 0.85,
    projectileName: 'Ember Bolt',
    height: 292,
    width: 64
  },
  {
    id: 'boru',
    name: 'BORU',
    title: 'the Iron Tortoise',
    blurb: 'Slow as a kiln door. Hits like one too.',
    archetype: 'tortoise',
    colors: { main: '#2dd4bf', dark: '#0f766e', accent: '#fef08a', skin: '#d9a066', cloth: '#134e4a' },
    maxHp: 118,
    walkSpeed: 3.2,
    reachScale: 1.12,
    damageScale: 1.25,
    recoveryScale: 1.25,
    projectileName: 'Kiln Shard',
    height: 262,
    width: 98
  },
  {
    id: 'sable',
    name: 'SABLE',
    title: 'the Night Heron',
    blurb: 'Long reach, patient pokes, lethal anti-air.',
    archetype: 'heron',
    colors: { main: '#c084fc', dark: '#7e22ce', accent: '#f0abfc', skin: '#e8b4a0', cloth: '#3b0764' },
    maxHp: 92,
    walkSpeed: 4.0,
    reachScale: 1.22,
    damageScale: 0.85,
    recoveryScale: 1.0,
    projectileName: 'Dusk Feather',
    height: 308,
    width: 58
  }
];

export function rosterEntry(index) {
  return ROSTER[((index % ROSTER.length) + ROSTER.length) % ROSTER.length];
}

export function createFighter(rosterIndex, side, startX, groundY) {
  const entry = rosterEntry(rosterIndex);
  return {
    entry,
    side,
    x: startX,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: entry.maxHp,
    ghostHp: entry.maxHp,
    state: 'idle',
    stateT: 0,
    moveId: null,
    moveT: 0,
    hasHit: false,
    airborne: false,
    blocking: false,
    dashT: 0,
    dashDir: 0,
    hitstop: 0,
    flashT: 0,
    walkPhase: 0,
    roundsWon: 0,
    koT: 0
  };
}

export function resetFighterForRound(fighter, startX, groundY) {
  fighter.x = startX;
  fighter.y = groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = fighter.side === 0 ? 1 : -1;
  fighter.hp = fighter.entry.maxHp;
  fighter.ghostHp = fighter.entry.maxHp;
  fighter.state = 'idle';
  fighter.stateT = 0;
  fighter.moveId = null;
  fighter.moveT = 0;
  fighter.hasHit = false;
  fighter.airborne = false;
  fighter.blocking = false;
  fighter.dashT = 0;
  fighter.hitstop = 0;
  fighter.flashT = 0;
  fighter.koT = 0;
}

export function fighterBodyBox(fighter) {
  const half = fighter.entry.width / 2;
  return {
    left: fighter.x - half,
    right: fighter.x + half,
    top: fighter.y - fighter.entry.height,
    bottom: fighter.y
  };
}
