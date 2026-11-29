// demo.js — staged Kilnclash scenes used by the attract/demo mode.
// Each scene sets real game state, then the normal renderer draws it.

import { MOVES, SPECIALS } from './moves.js';
import { spawnHitSparks, spawnImpactRing } from './particles.js';
import { STAGE } from './stage.js';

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
    game.stagePick = 0;
    return;
  }
  if (scene === 'cover') {
    // KIRA's ember dash-slash lands on BORU in the dusk Kiln Yard.
    game.stagePick = 0;
    game.startMatchWithPicks(0, 1, 'cpu');
    game.screen = 'fight';
    const [kira, boru] = game.fighters;
    kira.x = 520;
    boru.x = 712;
    kira.hp = 82;
    kira.ghostHp = 82;
    boru.hp = 54;
    boru.ghostHp = 80;
    kira.roundsWon = 1;
    boru.roundsWon = 1;
    kira.state = 'attack';
    kira.moveId = 'unique';
    kira.moveT = SPECIALS.kira.startup + 3;
    boru.state = 'hit';
    boru.stateT = 2;
    boru.stunTicks = SPECIALS.kira.hitstun;
    boru.flashT = 0;
    game.timerTicks = 47 * 60;
    game.world.lastHit = { x: 652, y: 428, blocked: false, t: 2, power: 1.35 };
    spawnHitSparks(game.particles, 652, 428, '#ffd166', 36, 1.6);
    spawnImpactRing(game.particles, 652, 428, '#ffd166', 96);
    return;
  }
  if (scene === 'special') {
    // SABLE's crane dive counters KIRA's jab startup under the Night Kilns.
    game.stagePick = 1;
    game.startMatchWithPicks(2, 0, 'cpu');
    game.screen = 'fight';
    const [sable, kira] = game.fighters;
    sable.x = 492;
    sable.y = STAGE.groundY - 205;
    sable.airborne = true;
    sable.vy = 7;
    kira.x = 748;
    sable.hp = 71;
    sable.ghostHp = 71;
    kira.hp = 58;
    kira.ghostHp = 84;
    sable.roundsWon = 1;
    kira.roundsWon = 0;
    sable.state = 'attack';
    sable.moveId = 'unique';
    sable.moveT = SPECIALS.sable.startup + 4;
    kira.state = 'hit';
    kira.stateT = 2;
    kira.stunTicks = SPECIALS.sable.hitstun + 6;
    kira.facing = -1;
    kira.flashT = 0;
    game.timerTicks = 38 * 60;
    game.world.lastHit = { x: 672, y: 415, blocked: false, t: 2, power: 1.35, counter: true };
    game.world.counter = { x: 672, y: 345, t: 8 };
    spawnHitSparks(game.particles, 672, 415, '#f0abfc', 36, 1.6);
    spawnImpactRing(game.particles, 672, 415, '#f0abfc', 100);
    return;
  }
  if (scene === 'winner') {
    game.stagePick = 0;
    game.startMatchWithPicks(0, 1, 'cpu');
    const [kira, boru] = game.fighters;
    kira.x = 500;
    boru.x = 800;
    kira.hp = 41;
    kira.ghostHp = 41;
    boru.hp = 0;
    boru.ghostHp = 10;
    boru.state = 'ko';
    boru.koT = 40;
    kira.roundsWon = 2;
    boru.roundsWon = 1;
    game.matchWinner = 0;
    game.screen = 'matchEnd';
    game.timerTicks = 23 * 60;
  }
}
