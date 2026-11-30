// main.js — Kilnclash game shell: screens, stage choice, round flow,
// slow-motion knockouts and the main loop.

import { STAGE, STAGES, drawStage } from './stage.js';
import { createFighter, resetFighterForRound } from './fighters.js';
import { installInput, readPlayerInput, clearPressed, wasPressed, IDLE_INPUT } from './input.js';
import { createWorld, updateFighter, updateProjectiles, separateFighters, updateShake } from './combat.js';
import { createParticleField, updateParticles, drawParticles, spawnEmberMotes, drawImpactBurst } from './particles.js';
import { drawFighter, drawFighterShadow, drawReachArc, drawProjectile } from './render.js';
import { drawHealthBars, drawRangeBars, drawBanner, drawCounterLabel, drawCallout, drawComboCounter, drawSelectScreen, drawWinnerScreen, SELECT_LAYOUT } from './hud.js';
import { createCpuBrain, cpuInput } from './ai.js';
import { demoSceneFromHash, stageDemoScene } from './demo.js';
import { ensureAudio, playUiMove, playUiConfirm, playRoundBell } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
installInput(window);

const ROUND_TICKS = 60 * 60;
const ROUNDS_TO_WIN = 2;

const game = {
  screen: 'select',
  mode: 'cpu',
  picks: [0, 1],
  locked: [false, false],
  stagePick: null,
  fighters: [],
  previewFighters: [0, 1, 2].map((i) => createFighter(i, 0, 0, 0)),
  world: createWorld(),
  particles: createParticleField(),
  cpuBrain: createCpuBrain(),
  round: 1,
  roundWinner: -1,
  timerTicks: ROUND_TICKS,
  phaseT: 0,
  bannerText: '',
  bannerSub: '',
  matchWinner: 0,
  time: 0,
  demoFreeze: false,
  startMatchWithPicks
};

function currentStageIndex() {
  if (game.stagePick !== null) return game.stagePick;
  return (game.round - 1) % STAGES.length;
}

function startMatchWithPicks(pickA, pickB, mode) {
  game.picks = [pickA, pickB];
  game.mode = mode;
  game.locked = [true, true];
  game.fighters = [
    createFighter(pickA, 0, 380, STAGE.groundY),
    createFighter(pickB, 1, 900, STAGE.groundY)
  ];
  game.round = 1;
  startRound();
}

function startRound() {
  game.world = createWorld();
  game.particles = createParticleField();
  resetFighterForRound(game.fighters[0], 380, STAGE.groundY);
  resetFighterForRound(game.fighters[1], 900, STAGE.groundY);
  game.timerTicks = ROUND_TICKS;
  game.screen = 'intro';
  game.phaseT = 0;
  game.bannerText = `ROUND ${game.round}`;
  const stage = STAGES[currentStageIndex()];
  game.bannerSub = `${stage.name} · ${stage.sub} — first to 2 rounds`;
  playRoundBell();
}

function updateSelect() {
  const p1 = readPlayerInput(0);
  if (wasPressed('Tab')) {
    game.mode = game.mode === 'cpu' ? 'versus' : 'cpu';
    game.locked[1] = false;
    playUiMove();
  }
  if (wasPressed('KeyQ')) {
    game.stagePick = game.stagePick === null ? 1 : game.stagePick === 1 ? 0 : null;
    playUiMove();
  }
  if (!game.locked[0]) {
    if (p1.left && wasPressed('KeyA')) movePick(0, -1);
    if (p1.right && wasPressed('KeyD')) movePick(0, 1);
    if (p1.jab) {
      game.locked[0] = true;
      playUiConfirm();
      if (game.mode === 'cpu') {
        game.picks[1] = game.picks[0] === 1 ? 2 : 1;
        game.locked[1] = true;
      }
    }
  }
  if (game.mode === 'versus' && !game.locked[1]) {
    const p2 = readPlayerInput(1);
    if (p2.left && wasPressed('ArrowLeft')) movePick(1, -1);
    if (p2.right && wasPressed('ArrowRight')) movePick(1, 1);
    if (p2.jab) {
      game.locked[1] = true;
      playUiConfirm();
    }
  }
  if (game.locked[0] && game.locked[1] && (wasPressed('Enter') || wasPressed('Space'))) {
    startMatchWithPicks(game.picks[0], game.picks[1], game.mode);
  }
}

function movePick(side, dir) {
  game.picks[side] = (game.picks[side] + dir + 3) % 3;
  playUiMove();
}

function updateIntro() {
  game.phaseT += 1;
  if (game.phaseT === 75) {
    game.bannerText = 'FIGHT!';
    game.bannerSub = '';
  }
  if (game.phaseT >= 105) {
    game.screen = 'fight';
    game.phaseT = 0;
  }
}

function updateFight() {
  if (wasPressed('Escape')) {
    game.screen = 'select';
    game.locked = [false, false];
    return;
  }
  const inputA = readPlayerInput(0);
  const inputB = game.mode === 'cpu'
    ? cpuInput(game.cpuBrain, game.fighters[1], game.fighters[0], game.world)
    : readPlayerInput(1);
  updateFighter(game.fighters[0], game.fighters[1], inputA, game.world, game.particles);
  updateFighter(game.fighters[1], game.fighters[0], inputB, game.world, game.particles);
  separateFighters(game.fighters[0], game.fighters[1]);
  updateProjectiles(game.world, game.fighters, game.particles);
  game.timerTicks -= 1;
  if (game.world.roundOver) {
    endRound(game.world.winnerSide, 'K.O.!');
  } else if (game.timerTicks <= 0) {
    const [a, b] = game.fighters;
    if (a.hp === b.hp) {
      endRound(-1, 'DRAW');
    } else {
      endRound(a.hp > b.hp ? 0 : 1, 'TIME!');
    }
  }
}

function endRound(winnerSide, banner) {
  game.screen = 'roundEnd';
  game.phaseT = 0;
  game.bannerText = banner;
  if (winnerSide >= 0) {
    game.fighters[winnerSide].roundsWon += 1;
    game.bannerSub = `${game.fighters[winnerSide].entry.name} takes the round`;
    game.roundWinner = winnerSide;
  } else {
    game.bannerSub = 'No winner — round replayed';
    game.roundWinner = -1;
  }
}

function updateRoundEnd() {
  game.phaseT += 1;
  updateFighter(game.fighters[0], game.fighters[1], IDLE_INPUT, game.world, game.particles);
  updateFighter(game.fighters[1], game.fighters[0], IDLE_INPUT, game.world, game.particles);
  if (game.phaseT < 150) return;
  const [a, b] = game.fighters;
  if (a.roundsWon >= ROUNDS_TO_WIN || b.roundsWon >= ROUNDS_TO_WIN) {
    game.matchWinner = a.roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
    game.screen = 'matchEnd';
    playRoundBell();
    return;
  }
  if (game.roundWinner >= 0) game.round += 1;
  startRound();
}

function updateMatchEnd() {
  if (wasPressed('Enter') || wasPressed('Space')) {
    startMatchWithPicks(game.picks[0], game.picks[1], game.mode);
  }
  if (wasPressed('Escape')) {
    game.screen = 'select';
    game.locked = [false, false];
  }
}

function update() {
  game.time += 1;
  spawnEmberMotes(game.particles, STAGE.width, STAGE.groundY);
  updateParticles(game.particles);
  updateShake(game.world);
  if (game.screen === 'select') updateSelect();
  else if (game.screen === 'intro') updateIntro();
  else if (game.screen === 'fight') updateFight();
  else if (game.screen === 'roundEnd') updateRoundEnd();
  else if (game.screen === 'matchEnd') updateMatchEnd();
  clearPressed();
}

function render() {
  ctx.save();
  ctx.translate(game.world.shakeX, game.world.shakeY);
  drawStage(ctx, game.time, currentStageIndex());
  if (game.screen !== 'select') {
    for (const fighter of game.fighters) drawFighterShadow(ctx, fighter, STAGE.groundY);
    for (const fighter of game.fighters) drawReachArc(ctx, fighter);
    for (const fighter of game.fighters) drawFighter(ctx, fighter, game.time);
    for (const projectile of game.world.projectiles) drawProjectile(ctx, projectile, game.time);
    if (game.world.lastHit && game.world.lastHit.t < 12) {
      const hit = game.world.lastHit;
      const radius = 62 * (hit.power || 1);
      drawImpactBurst(ctx, hit.x, hit.y, radius, hit.blocked ? '#7dd3fc' : hit.counter ? '#f0abfc' : '#ffd166');
    }
  }
  drawParticles(ctx, game.particles);
  ctx.restore();

  if (game.screen === 'select') {
    drawSelectScreen(ctx, game, game.time);
    return;
  }
  drawHealthBars(ctx, game.fighters, game.timerTicks, STAGES[currentStageIndex()].name, game.mode, game.round);
  drawRangeBars(ctx, game.fighters, game.mode);
  if (game.world.callout) drawCallout(ctx, game.world.callout);
  if (game.world.combo) drawComboCounter(ctx, game.world.combo);
  if (game.world.counter) drawCounterLabel(ctx, game.world.counter);
  if (game.screen === 'intro') {
    const scale = game.phaseT < 12 ? 0.6 + game.phaseT * 0.04 : 1;
    drawBanner(ctx, game.bannerText, game.bannerSub, scale);
  } else if (game.screen === 'roundEnd') {
    const pop = game.phaseT < 10 ? 0.7 + game.phaseT * 0.06 : 1.25;
    drawBanner(ctx, game.bannerText, game.bannerSub, pop);
  } else if (game.screen === 'matchEnd') {
    drawWinnerScreen(ctx, game);
  }
}

canvas.addEventListener('click', (event) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  if (game.screen === 'matchEnd') {
    startMatchWithPicks(game.picks[0], game.picks[1], game.mode);
    return;
  }
  if (game.screen !== 'select') return;
  const inRect = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (inRect(SELECT_LAYOUT.modeCpu)) {
    game.mode = 'cpu';
    game.locked[1] = false;
    return;
  }
  if (inRect(SELECT_LAYOUT.modeVersus)) {
    game.mode = 'versus';
    game.locked[1] = false;
    return;
  }
  SELECT_LAYOUT.stageButtons.forEach((rect2, i) => {
    if (inRect(rect2)) {
      game.stagePick = i;
      playUiMove();
    }
  });
  SELECT_LAYOUT.cards.forEach((card, i) => {
    if (inRect(card)) {
      game.picks[0] = i;
      game.locked[0] = true;
      if (game.mode === 'cpu') {
        game.picks[1] = i === 1 ? 2 : 1;
        game.locked[1] = true;
      }
      playUiConfirm();
    }
  });
});

window.addEventListener('keydown', () => ensureAudio(), { once: true });

const demoScene = demoSceneFromHash(window.location.hash);
if (demoScene) stageDemoScene(game, demoScene);

let lastTimestamp = 0;
let accumulator = 0;
let frameCount = 0;
function frame(timestamp) {
  requestAnimationFrame(frame);
  if (!lastTimestamp) lastTimestamp = timestamp;
  accumulator += Math.min(100, timestamp - lastTimestamp);
  lastTimestamp = timestamp;
  frameCount += 1;
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    if (game.demoFreeze) continue;
    // brief slow-motion right after a knockout
    if (game.world.slowmoT > 0 && frameCount % 3 !== 0) continue;
    update();
  }
  render();
}
requestAnimationFrame(frame);
