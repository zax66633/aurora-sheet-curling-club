// Screenshot scenes (?shot=aim|sweep|score|final). Every position is built
// by throwing real stones through the game's own physics — including a swept
// draw that leaves the brush trail — so each frame is a true render of play.
import { SHEET, powerToSpeed } from './config.js';
import { makeStone, throwStone, stepPhysics, simulateToRest, anyMoving,
         applyHogRule, scoreEnd, cloneStones } from './physics.js';
import { SCREEN } from './render.js';

function deliver(stones, team, angle, power, turn, sweep = false) {
  const stone = makeStone(team, SHEET.centreX, SHEET.hackY);
  stones.push(stone);
  throwStone(stone, angle, powerToSpeed(power), turn);
  simulateToRest(stones, stone.id, sweep);
  applyHogRule(stones, stone);
  return stone;
}

/** A contested third end: guards up, counters in the rings, one swept draw. */
function contestedEnd() {
  const stones = [];
  deliver(stones, 1, -0.015, 31, 1);          // yellow centre guard
  deliver(stones, 0, 0.045, 47, -1);          // red draw behind it
  deliver(stones, 1, -0.055, 48, 1);          // yellow draw to the four-foot
  deliver(stones, 0, 0.01, 66, 1);            // red takeout attempt
  deliver(stones, 1, 0.075, 44, -1);          // yellow corner guard
  deliver(stones, 0, -0.03, 45, 1, true);     // red swept draw — brush trail
  deliver(stones, 1, 0.02, 50, -1);           // yellow draw, top of house
  deliver(stones, 0, -0.085, 43, 1);          // red draw to the wing
  return stones;
}

function aimPreview(state) {
  const sim = cloneStones(state.stones);
  const ghost = makeStone(0, SHEET.centreX, SHEET.hackY);
  sim.push(ghost);
  throwStone(ghost, state.aimAngle, powerToSpeed(state.power), state.turnCurl);
  const path = [{ x: ghost.x, y: ghost.y }];
  for (let i = 0; i < 900 && anyMoving(sim); i++) {
    stepPhysics(sim, 1 / 60, false, ghost.id);
    if (i % 4 === 0 && ghost.live) path.push({ x: ghost.x, y: ghost.y });
  }
  if (ghost.live) path.push({ x: ghost.x, y: ghost.y });
  state.aim = { path, targetX: SHEET.centreX + 46, targetY: SHEET.houseY - 18 };
  state.aimStone = { x: SHEET.centreX, y: SHEET.hackY, team: 0, angle: 0.3 };
}

export function stageShot(name, freshState) {
  const state = freshState();
  state.time = 12.4;
  state.screen = SCREEN.PLAY;
  state.end = 3; state.hammer = 0; state.score = [2, 1];
  state.endResults = [{ team: 0, points: 2 }, { team: 1, points: 1 }];
  state.stones = contestedEnd();

  if (name === 'sweep') {
    // Your draw is running and the sweepers are on it: trail + broom in frame.
    const stone = makeStone(0, SHEET.centreX, SHEET.hackY);
    state.stones.push(stone);
    throwStone(stone, -0.028, powerToSpeed(44), 1);
    for (let i = 0; i < 60 * 1.55 && stone.moving; i++) {
      stepPhysics(state.stones, 1 / 60, true, stone.id);
    }
    state.delivered = stone; state.sweeping = true;
    state.turn = 0; state.phase = 'sliding';
    state.stonesLeft = [2, 3]; state.power = 44; state.turnCurl = 1;
    state.phaseLabel = 'SWEEP! SWEEP!';
    state.plan = 'hold S — farther + straighter';
    state.message = 'Sweeping the draw home';
    state.subMessage = 'brush trail on the ice';
    return state;
  }
  if (name === 'score') {
    deliver(state.stones, 1, -0.02, 46, 1);
    deliver(state.stones, 0, 0.035, 47, -1, true);
    const result = scoreEnd(state.stones);
    state.lastResult = result;
    state.counting = result.counting;
    state.endResults[2] = result;
    if (result.team >= 0) {
      state.score[result.team] += result.points;
      state.hammer = 1 - result.team;
    }
    state.screen = SCREEN.END; state.phase = 'end-score';
    state.turn = 1; state.stonesLeft = [0, 0];
    state.phaseLabel = 'END 3 DONE';
    state.plan = 'counting stones ringed in gold';
    state.message = 'Measure for shot stone';
    state.subMessage = 'hammer changes hands';
    return state;
  }
  if (name === 'final') {
    state.end = 4; state.score = [5, 3]; state.hammer = 1;
    state.endResults = [
      { team: 0, points: 2 }, { team: 1, points: 1 },
      { team: 0, points: 2 }, { team: 0, points: 1 },
    ];
    // Note: score shown is the match total; end grid tells the story.
    state.score = [5, 3];
    state.screen = SCREEN.FINAL; state.phase = 'final';
    state.turn = 0; state.stonesLeft = [0, 0];
    state.phaseLabel = 'FULL TIME';
    state.plan = 'you take the bonspiel';
    state.message = 'Red wins 5 — 3';
    state.subMessage = 'hammer stone decided it';
    return state;
  }
  // Default / aim: hammer stone in hand, line called, weight at draw.
  state.turn = 0; state.phase = 'aim';
  state.stonesLeft = [3, 3];
  state.power = 47; state.turnCurl = -1; state.aimAngle = 0.055;
  state.phaseLabel = 'YOUR SHOT';
  state.plan = 'draw around the guard';
  state.message = 'RED to throw — hammer end';
  state.subMessage = 'mouse aims · hold to throw';
  aimPreview(state);
  return state;
}
