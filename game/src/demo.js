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
    game.mode = 'versus';
    game.picks = [0, 1];
    game.locked = [true, true];
    game.stagePick = 0;
    return;
  }
  if (scene === 'cover') {
    // P1 KIRA's ember dash-slash lands on P2 BORU in round 3.
    game.stagePick = 0;
    game.startMatchWithPicks(0, 1, 'versus');
    game.screen = 'fight';
    game.round = 3;
    const [kira, boru] = game.fighters;
    kira.x = 505;
    boru.x = 738;
    kira.hp = 82;
    kira.ghostHp = 82;
    boru.hp = 54;
    boru.ghostHp = 80;
    kira.roundsWon = 1;
    boru.roundsWon = 1;
    kira.superActive = true;
    kira.meter = 0;
    boru.meter = 100;
    kira.guard = 78;
    boru.guard = 64;
    kira.stats = { damageDealt: 168, maxCombo: 3, counters: 1 };
    boru.stats = { damageDealt: 121, maxCombo: 2, counters: 0 };
    kira.state = 'attack';
    kira.moveId = 'unique';
    kira.moveT = SPECIALS.kira.startup + 3;
    boru.state = 'hit';
    boru.stateT = 2;
    boru.stunTicks = SPECIALS.kira.hitstun;
    boru.flashT = 0;
    boru.squashT = 6;
    game.timerTicks = 47 * 60;
    game.world.lastHit = { x: 658, y: 420, blocked: false, t: 2, power: 1.35 };
    game.world.callout = { text: 'SUPER EMBER DASH-SLASH!', subText: 'P1 SUPER HIT', color: '#ffd166', side: 0, t: 8 };
    game.world.combo = { side: 0, count: 3, t: 72, x: 658, y: 420, defenderSide: 1 };
    spawnHitSparks(game.particles, 658, 420, '#ffd166', 36, 1.6);
    spawnImpactRing(game.particles, 658, 420, '#ffd166', 96);
    return;
  }
  if (scene === 'special') {
    // P1 SABLE's crane dive counters P2 KIRA's jab startup.
    game.stagePick = 1;
    game.startMatchWithPicks(2, 0, 'versus');
    game.screen = 'fight';
    game.round = 2;
    const [sable, kira] = game.fighters;
    sable.x = 452;
    sable.y = STAGE.groundY - 70;
    sable.airborne = true;
    sable.vy = 7;
    kira.x = 760;
    sable.hp = 71;
    sable.ghostHp = 71;
    kira.hp = 58;
    kira.ghostHp = 84;
    sable.roundsWon = 1;
    kira.roundsWon = 0;
    sable.meter = 62;
    kira.meter = 44;
    sable.guard = 88;
    kira.guard = 6;
    kira.guardCrushT = 30;
    sable.stats = { damageDealt: 96, maxCombo: 2, counters: 1 };
    kira.stats = { damageDealt: 73, maxCombo: 2, counters: 0 };
    sable.state = 'attack';
    sable.moveId = 'unique';
    sable.moveT = SPECIALS.sable.startup + 4;
    kira.state = 'hit';
    kira.stateT = 2;
    kira.stunTicks = SPECIALS.sable.hitstun + 6;
    kira.facing = -1;
    kira.flashT = 0;
    kira.squashT = 6;
    game.timerTicks = 38 * 60;
    game.world.lastHit = { x: 682, y: 418, blocked: false, t: 2, power: 1.35, counter: true };
    game.world.counter = { x: 682, y: 348, t: 8 };
    game.world.callout = { text: 'GUARD CRUSH!', subText: 'CRANE DIVE BREAKS THE GUARD', color: '#7dd3fc', side: 1, t: 8 };
    game.world.combo = { side: 0, count: 2, t: 72, x: 682, y: 418, defenderSide: 1 };
    spawnHitSparks(game.particles, 682, 418, '#f0abfc', 36, 1.6);
    spawnImpactRing(game.particles, 682, 418, '#f0abfc', 100);
    return;
  }
  if (scene === 'winner') {
    game.stagePick = 0;
    game.startMatchWithPicks(0, 1, 'versus');
    game.round = 3;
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
    kira.stats = { damageDealt: 214, maxCombo: 5, counters: 2 };
    boru.stats = { damageDealt: 167, maxCombo: 3, counters: 1 };
    kira.meter = 38;
    boru.meter = 71;
    game.matchWinner = 0;
    game.screen = 'matchEnd';
    game.timerTicks = 23 * 60;
  }
}
