// Stone physics: ice friction, the curl of a turning stone, sweeping, and
// granite collisions. Pure functions over plain stone objects, so the AI can
// clone a position and simulate candidate shots with the exact same rules.
import { SHEET, STONE_R, PHYSICS } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
           moving: false, live: true, thrown: false, touched: false, trail: [] };
}
export function cloneStones(stones) {
  return stones.map(s => ({ ...s, trail: [] }));
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) { return stones.some(s => s.live && s.moving); }

/** Launch a stone from the hack. angle: radians from straight up the sheet. */
export function throwStone(stone, angle, speed, turn) {
  stone.x = SHEET.centreX; stone.y = SHEET.hackY;
  stone.vx = Math.sin(angle) * speed;
  stone.vy = -Math.cos(angle) * speed;
  stone.spin = turn;               // -1 in-turn (curls left), +1 out-turn
  stone.moving = true; stone.thrown = true; stone.touched = false;
  stone.trail = [];
}

/**
 * Advance every live stone by dt seconds. `sweeping` applies to the stone
 * currently being delivered (the last thrown, still moving). Returns events
 * ({type:'clack', strength} / {type:'out', stone}) for sound and messages.
 */
export function stepPhysics(stones, dt, sweeping = false, deliveredId = -1) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let n = 0; n < sub; n++) {
    for (const s of stones) {
      if (!s.live || !s.moving) continue;
      const speed = stoneSpeed(s);
      if (speed <= PHYSICS.stopSpeed) { s.vx = s.vy = 0; s.moving = false; continue; }
      const swept = sweeping && s.id === deliveredId;
      const drag = PHYSICS.friction * (swept ? PHYSICS.sweepFriction : 1);
      // Curl grows as the stone slows — the late bend that makes the sport.
      const curlAmt = PHYSICS.curl * s.spin * Math.max(0, 1 - speed / 340) *
                      (swept ? PHYSICS.sweepCurl : 1);
      const px = -s.vy / speed, py = s.vx / speed;   // perpendicular to travel
      s.vx += px * curlAmt * h;
      s.vy += py * curlAmt * h;
      const ns = Math.max(0, speed - drag * h);
      const scale = speed > 0 ? ns / speed : 0;
      s.vx *= scale; s.vy *= scale;
      s.x += s.vx * h; s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (swept && n % 2 === 0) s.trail.push({ x: s.x, y: s.y - STONE_R - 6, a: 1 });
      // Out of play: over a sideline, or through the back of the house.
      if (s.x < SHEET.left - 6 || s.x > SHEET.right + 6 || s.y < SHEET.backY - STONE_R - 14) {
        s.live = false; s.moving = false; s.vx = s.vy = 0;
        events.push({ type: 'out', stone: s });
      }
    }
    // Collisions: equal masses, lively restitution, positional separation.
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i]; if (!a.live) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j]; if (!b.live) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel <= 0) continue;
        const impulse = rel * (1 + PHYSICS.restitution) / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = stoneSpeed(a) > PHYSICS.stopSpeed;
        b.moving = stoneSpeed(b) > PHYSICS.stopSpeed;
        a.touched = b.touched = true;
        a.spin *= 0.4; b.spin *= 0.4;
        events.push({ type: 'clack', strength: Math.min(1, rel / 260) });
      }
    }
  }
  for (const s of stones) for (const t of s.trail) t.a -= dt * 0.10;
  return events;
}

/** A delivered stone that stops short of the hog line untouched is removed. */
export function applyHogRule(stones, delivered) {
  if (delivered && delivered.live && !delivered.touched && delivered.y > SHEET.hogY) {
    delivered.live = false;
    return true;
  }
  return false;
}

/** Stones counting in the house, closest first. */
export function houseStones(stones) {
  return stones.filter(s => s.live &&
    Math.hypot(s.x - SHEET.centreX, s.y - SHEET.houseY) <= SHEET.houseR + STONE_R * 0.55)
    .map(s => ({ stone: s, dist: Math.hypot(s.x - SHEET.centreX, s.y - SHEET.houseY) }))
    .sort((p, q) => p.dist - q.dist);
}

/** End score: only the team with shot stone scores, one per stone closer
 *  than the opponent's best. Returns {team: 0|1|-1, points, counting:[ids]}. */
export function scoreEnd(stones) {
  const ranked = houseStones(stones);
  if (!ranked.length) return { team: -1, points: 0, counting: [] };
  const team = ranked[0].stone.team;
  let points = 0; const counting = [];
  for (const r of ranked) {
    if (r.stone.team !== team) break;
    points++; counting.push(r.stone.id);
  }
  return { team, points, counting };
}

/** Run a cloned position to rest; used by the AI and the screenshot staging. */
export function simulateToRest(stones, deliveredId = -1, sweep = false, maxSeconds = 30) {
  let t = 0;
  while (anyMoving(stones) && t < maxSeconds) {
    const delivered = stones.find(s => s.id === deliveredId);
    const sweepingNow = typeof sweep === 'function' ? sweep(delivered) : sweep;
    stepPhysics(stones, 1 / 60, sweepingNow, deliveredId);
    t += 1 / 60;
  }
  for (const s of stones) { s.moving = false; s.vx = s.vy = 0; }
  return stones;
}
