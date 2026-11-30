// fighters.js — the Kilnclash roster and fighter state factory.
// Three original kiln-yard duelists with large, clearly different
// silhouettes, distinct stats and a unique special move each.

export const ROSTER = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Kiln Dancer',
    blurb: 'Fast feet, faster scarf. Wins by tempo.',
    archetype: 'dancer',
    colors: { main: '#ff7a2f', dark: '#c2410c', accent: '#ffd166', skin: '#f2c094', cloth: '#7c2d12', hair: '#3b1608' },
    maxHp: 100,
    walkSpeed: 4.8,
    reachScale: 1.0,
    damageScale: 0.95,
    recoveryScale: 0.82,
    projectileName: 'Ember Bolt',
    specialName: 'EMBER DASH-SLASH',
    propName: 'twin ribbon fans',
    winLine: '“Too slow. The kiln already cooled.”',
    height: 362,
    width: 84
  },
  {
    id: 'boru',
    name: 'BORU',
    title: 'the Iron Tortoise',
    blurb: 'Slow as a kiln door. Hits like one too.',
    archetype: 'tortoise',
    colors: { main: '#2dd4bf', dark: '#0f766e', accent: '#fef08a', skin: '#d9a066', cloth: '#134e4a', hair: '#10201c' },
    maxHp: 122,
    walkSpeed: 3.3,
    reachScale: 1.12,
    damageScale: 1.28,
    recoveryScale: 1.22,
    projectileName: 'Kiln Shard',
    specialName: 'KILN CHARGE',
    propName: 'layered kiln-door shield',
    winLine: '“The kiln door does not move. You do.”',
    height: 326,
    width: 134
  },
  {
    id: 'sable',
    name: 'SABLE',
    title: 'the Night Heron',
    blurb: 'Long reach, patient pokes, lethal anti-air.',
    archetype: 'heron',
    colors: { main: '#c084fc', dark: '#7e22ce', accent: '#f0abfc', skin: '#e8b4a0', cloth: '#3b0764', hair: '#1c0b33' },
    maxHp: 94,
    walkSpeed: 4.1,
    reachScale: 1.24,
    damageScale: 0.88,
    recoveryScale: 0.98,
    projectileName: 'Dusk Feather',
    specialName: 'CRANE DIVE',
    propName: 'long heron staff',
    winLine: '“Night falls. So do you.”',
    height: 388,
    width: 76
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
    koT: 0,
    stunTicks: 0,
    blockStunTicks: 0,
    armorFlashT: 0,
    landT: 0,
    squashT: 0,
    meter: 0,
    superActive: false,
    guard: 100,
    guardCrushT: 0,
    stats: { damageDealt: 0, maxCombo: 0, counters: 0 }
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
  fighter.dashDir = 0;
  fighter.hitstop = 0;
  fighter.flashT = 0;
  fighter.koT = 0;
  fighter.stunTicks = 0;
  fighter.blockStunTicks = 0;
  fighter.armorFlashT = 0;
  fighter.landT = 0;
  fighter.squashT = 0;
  fighter.meter = 0;
  fighter.superActive = false;
  fighter.guard = 100;
  fighter.guardCrushT = 0;
  // Match stats intentionally survive between rounds of one match;
  // createFighter resets them when a new match starts.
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
