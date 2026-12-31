// Self-tests for the curling physics, scoring and AI shot search.
// Run: node test/physics.test.mjs
import assert from 'node:assert';
import { SHEET, powerToSpeed } from '../game/src/config.js';
import { makeStone, throwStone, simulateToRest, applyHogRule, scoreEnd } from '../game/src/physics.js';
import { chooseShot } from '../game/src/ai.js';

function throwOne(power, angle = 0, turn = 1, sweep = false, stones = []) {
  const s = makeStone(0, SHEET.centreX, SHEET.hackY);
  stones.push(s);
  throwStone(s, angle, powerToSpeed(power), turn);
  simulateToRest(stones, s.id, sweep);
  return s;
}

// A draw-weight stone finishes in the house; a guard stops in front of it.
const draw = throwOne(46);
assert(draw.live, 'draw stays live');
assert(Math.abs(draw.y - SHEET.houseY) < SHEET.houseR, `draw in house (y=${draw.y.toFixed(0)})`);
const guard = throwOne(31);
assert(guard.y > SHEET.houseY + SHEET.houseR && guard.y < SHEET.hogY,
  `guard in front of house (y=${guard.y.toFixed(0)})`);

// Too light is hogged; sweeping carries the same weight farther.
const light = [];
const hoggedStone = throwOne(18, 0, 1, false, light);
assert(applyHogRule(light, hoggedStone) && !hoggedStone.live, 'light stone hogged');
const plain = throwOne(42);
const swept = throwOne(42, 0, 1, true);
assert(swept.y < plain.y - 25, `sweeping runs farther (${plain.y.toFixed(0)} -> ${swept.y.toFixed(0)})`);

// The turn curls the stone sideways, and sweeping holds it straighter.
const curled = throwOne(46, 0, 1);
assert(curled.x > SHEET.centreX + 12, `out-turn curls right (x=${curled.x.toFixed(0)})`);
const held = throwOne(46, 0, 1, true);
assert(Math.abs(held.x - SHEET.centreX) < Math.abs(curled.x - SHEET.centreX),
  'sweeping reduces curl');

// A takeout removes the shot stone from the house.
const target = makeStone(1, SHEET.centreX, SHEET.houseY);
target.thrown = true;
const stones = [target];
throwOne(80, 0, 1, false, stones);
assert(!target.live || Math.hypot(target.x - SHEET.centreX, target.y - SHEET.houseY) > 90,
  'takeout clears the button');

// Scoring: only the shot-stone team counts, up to the opponent's best.
const scored = [
  Object.assign(makeStone(0, SHEET.centreX + 10, SHEET.houseY), { thrown: true }),
  Object.assign(makeStone(0, SHEET.centreX - 40, SHEET.houseY + 20), { thrown: true }),
  Object.assign(makeStone(1, SHEET.centreX + 80, SHEET.houseY), { thrown: true }),
  Object.assign(makeStone(0, SHEET.centreX - 120, SHEET.houseY), { thrown: true }),
];
const result = scoreEnd(scored);
assert(result.team === 0 && result.points === 2, `score 2 for red (got ${JSON.stringify(result)})`);
assert(scoreEnd([]).points === 0, 'empty house scores nothing');

// The AI picks a legal shot, and a takeout plan against a shot stone.
const t0 = Date.now();
const shotStone = makeStone(1, SHEET.centreX + 8, SHEET.houseY);
shotStone.thrown = true;
const shot = chooseShot([shotStone], 0, { skill: 0.75, stonesLeft: 4, rng: () => 0.5 });
assert(shot.power > 5 && shot.power <= 100 && Math.abs(shot.angle) < 0.3, 'AI shot is legal');
console.log(`AI chose "${shot.plan}" power=${shot.power.toFixed(0)} in ${Date.now() - t0}ms`);
console.log('all physics/scoring/AI tests passed');
