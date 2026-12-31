// The AI skip: it reads the house, names a plan (draw, guard, freeze or
// takeout), then searches angle/weight/turn by simulating each candidate
// with the real physics on a cloned position and keeping the best outcome.
import { SHEET, STONE_R, powerToSpeed } from './config.js';
import { cloneStones, makeStone, throwStone, simulateToRest, houseStones, scoreEnd } from './physics.js';

/** How good a resting position is for `team`: shot stone, counters, guards. */
export function evaluatePosition(stones, team) {
  const ranked = houseStones(stones);
  let value = 0;
  if (ranked.length) {
    const shot = ranked[0];
    value += (shot.stone.team === team ? 1 : -1) * (3.2 - shot.dist / SHEET.houseR);
    let run = 0;
    for (const r of ranked) {
      if (r.stone.team !== shot.stone.team) break;
      run++;
    }
    value += (shot.stone.team === team ? 1 : -1) * run * 1.15;
    for (const r of ranked) {
      value += (r.stone.team === team ? 1 : -1) * Math.max(0, 1 - r.dist / SHEET.houseR) * 0.55;
    }
  }
  // Guards in front of the house protect a lead and set up the end.
  for (const s of stones) {
    if (!s.live) continue;
    const inFront = s.y > SHEET.houseY + SHEET.houseR && s.y < SHEET.hogY &&
                    Math.abs(s.x - SHEET.centreX) < SHEET.houseR;
    if (inFront) value += (s.team === team ? 0.32 : -0.32);
  }
  return value;
}

function tryShot(stones, team, angle, power, turn, sweep) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, SHEET.centreX, SHEET.hackY);
  sim.push(stone);
  throwStone(stone, angle, powerToSpeed(power), turn);
  simulateToRest(sim, stone.id, sweep ? (s) => s && s.y > SHEET.houseY + 40 : false);
  return { value: evaluatePosition(sim, team), stone };
}

/**
 * Choose a shot. `skill` 0..1 tightens the search and shrinks execution
 * noise; `stonesLeft`/`hammer` shape how aggressive the plan is.
 */
export function chooseShot(stones, team, { skill = 0.75, stonesLeft = 8, hammer = false, rng = Math.random } = {}) {
  const ranked = houseStones(stones);
  const oppShot = ranked.length && ranked[0].stone.team !== team ? ranked[0] : null;
  const lastStone = stonesLeft === 1;
  let plan = 'Draw to the button';
  if (oppShot && oppShot.dist < 95) plan = lastStone && hammer ? 'Hit and stay for the win' : 'Takeout the shot stone';
  else if (ranked.length && ranked[0].stone.team === team && stonesLeft > 2) plan = 'Guard the shot stone';
  else if (oppShot) plan = 'Freeze onto their stone';

  const candidates = [];
  const aims = [];
  // Aim lines: at the button, at their shot stone, and guard lines either side.
  aims.push({ x: SHEET.centreX, y: SHEET.houseY });
  if (oppShot) aims.push({ x: oppShot.stone.x, y: oppShot.stone.y });
  aims.push({ x: SHEET.centreX - 70, y: SHEET.houseY + 40 });
  aims.push({ x: SHEET.centreX + 70, y: SHEET.houseY + 40 });
  aims.push({ x: SHEET.centreX, y: SHEET.houseY + SHEET.houseR + 58 }); // centre guard
  const powers = plan.startsWith('Takeout') || plan.startsWith('Hit')
    ? [62, 72, 82, 92] : plan.startsWith('Guard') ? [30, 36, 42] : [34, 37, 40, 43, 46, 50, 56, 66];
  for (const aim of aims) {
    const base = Math.atan2(aim.x - SHEET.centreX, SHEET.hackY - aim.y);
    for (const off of [-0.035, -0.018, 0, 0.018, 0.035]) {
      for (const power of powers) {
        for (const turn of [-1, 1]) {
          candidates.push({ angle: base + off, power, turn });
        }
      }
    }
  }
  let best = null;
  for (const c of candidates) {
    const { value } = tryShot(stones, team, c.angle, c.power, c.turn, c.power < 58);
    if (!best || value > best.value) best = { ...c, value };
  }
  // Execution noise: a club skip is good, never a robot.
  const wobble = (1 - skill) * 0.02;
  best.angle += (rng() * 2 - 1) * wobble;
  best.power += (rng() * 2 - 1) * (1 - skill) * 7;
  best.plan = plan;
  best.sweep = best.power < 58;   // sweepers help a draw home, never a takeout
  return best;
}

export { scoreEnd, STONE_R };
