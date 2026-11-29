// demo.js — staged Ember Clash scenes used by the attract/demo mode.
// Each scene sets real game state, then the normal renderer draws it.

import { MOVES } from './moves.js';
import { spawnHitSparks, spawnBlockSparks } from './particles.js';

export function demoSceneFromHash(hash) {
  if (hash === '#shot-cover') return 'cover';
  if (hash === '#shot-special') return 'special';
  if (hash === '#shot-winner') return 'winner';
  if (hash === '#shot-select') return 'select';
  return null;
}

export function stageDemoScene(game, scene) {
  game.demoFreeze = true;
  if (scene === 'select') {
    game.screen = 'select';
    game.mode = 'cpu';
    game.picks = [0, 1];
    game.locked = [true, false];
    return;
  }
  if (scene === 'cover') {
    game.startMatchWithPicks(0, 1, 'cpu');
    game.screen = 'fight';
    const [kira, boru] = game.fighters;
    kira.x = 470;
    boru.x = 700;
    kira.hp = 84;
    kira.ghostHp = 84;
    boru.hp = 63;
    boru.ghostHp = 86;
    kira.roundsWon = 1;
    boru.roundsWon = 1;
    kira.state = 'attack';
    kira.moveId = 'heavy';
    kira.moveT = MOVES.heavy.startup + 2;
    boru.state = 'hit';
    boru.stateT = 2;
    boru.stunTicks = MOVES.heavy.hitstun;
    boru.flashT = 0;
    game.timerTicks = 47 * 60;
    game.world.lastHit = { x: 648, y: 430, blocked: false, t: 2 };
    spawnHitSparks(game.particles, 648, 430, '#ffd166', 24, 1.35);
    return;
  }
  if (scene === 'special') {
    game.startMatchWithPicks(2, 0, 'cpu');
    game.screen = 'fight';
    const [sable, kira] = game.fighters;
    sable.x = 360;
    kira.x = 900;
    sable.hp = 71;
    sable.ghostHp = 71;
    kira.hp = 88;
    kira.ghostHp = 88;
    sable.state = 'attack';
    sable.moveId = 'special';
    sable.moveT = MOVES.special.startup + 3;
    kira.blocking = true;
    kira.facing = -1;
    game.world.projectiles.push({
      x: 795,
      y: 420,
      vx: 7.5,
      ownerSide: 0,
      ownerEntry: sable.entry,
      move: MOVES.special
    });
    game.world.lastHit = { x: 852, y: 430, blocked: true, t: 3 };
    spawnBlockSparks(game.particles, 852, 430);
    game.timerTicks = 38 * 60;
    return;
  }
  if (scene === 'winner') {
    game.startMatchWithPicks(0, 1, 'cpu');
    const [kira, boru] = game.fighters;
    kira.x = 520;
    boru.x = 780;
    kira.hp = 41;
    kira.ghostHp = 41;
    boru.hp = 0;
    boru.ghostHp = 12;
    boru.state = 'ko';
    boru.koT = 40;
    kira.roundsWon = 2;
    boru.roundsWon = 1;
    game.matchWinner = 0;
    game.screen = 'matchEnd';
    game.timerTicks = 23 * 60;
  }
}
