// Aurora Sheet Curling Club — game flow and input.
// Mouse aims, hold-and-release sets the weight, Q/E picks the turn, and
// holding S / Space / mouse while your stone runs sweeps it straighter and
// farther. Four ends, eight stones a side, hammer to the team that did not
// score. The AI skip plans each shot with ai.js and sweeps its own draws.
import { VIEW, SHEET, TEAMS, MATCH, powerToSpeed } from './config.js';
import { makeStone, throwStone, stepPhysics, anyMoving, applyHogRule,
         scoreEnd, cloneStones, stoneSpeed } from './physics.js';
import { chooseShot } from './ai.js';
import { drawGame, SCREEN } from './render.js';
import { stageShot } from './shots.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

export function freshState() {
  return {
    screen: SCREEN.TITLE, phase: 'title', time: 0,
    stones: [], delivered: null, sweeping: false,
    end: 1, hammer: 0, turn: 1, score: [0, 0],
    stonesLeft: [MATCH.stonesPerTeam, MATCH.stonesPerTeam],
    endResults: [], lastResult: null, counting: [],
    aimAngle: 0, aimTarget: { x: SHEET.centreX, y: SHEET.houseY },
    power: 46, charging: false, chargeDir: 1, turnCurl: 1,
    aim: null, aimStone: null, message: '', subMessage: '',
    phaseLabel: 'AURORA SHEET', plan: 'four ends · hammer matters',
    aiTimer: 0, aiShot: null, skill: 0.75, betweenTimer: 0,
  };
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const statusEl = document.getElementById('status');
let state = freshState();
const keys = new Set();
let mouseDown = false;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function startMatch() {
  const skill = state.skill;
  state = freshState();
  state.skill = skill;
  state.screen = SCREEN.PLAY;
  startEnd(1, 0);   // you hold the hammer in the first end
  announce('Match started. You have the hammer in end one.');
}

function startEnd(end, hammer) {
  state.end = end; state.hammer = hammer;
  state.stones = []; state.delivered = null; state.counting = [];
  state.stonesLeft = [MATCH.stonesPerTeam, MATCH.stonesPerTeam];
  state.turn = 1 - hammer;               // non-hammer throws first
  state.screen = SCREEN.PLAY;
  beginTurn();
}

function beginTurn() {
  state.power = 46; state.charging = false; state.sweeping = false;
  state.aimAngle = 0; state.aimTarget = { x: SHEET.centreX, y: SHEET.houseY };
  const team = TEAMS[state.turn];
  if (state.turn === 0) {
    state.phase = 'aim';
    state.phaseLabel = 'YOUR SHOT';
    state.plan = state.stonesLeft[0] === 1 && state.hammer === 0
      ? 'hammer stone — make it count' : 'aim, hold, release';
    state.message = `${team.short} to throw`;
    state.subMessage = `${state.stonesLeft[0]} stones left this end`;
  } else {
    state.phase = 'ai-think';
    state.aiTimer = 1.0;
    state.phaseLabel = 'AI SKIP';
    state.plan = 'reading the house…';
    state.message = `${team.short} to throw`;
    state.subMessage = `${state.stonesLeft[1]} stones left this end`;
    // Plan now so the call is on screen while the skip thinks.
    state.aiShot = chooseShot(state.stones, 1, {
      skill: state.skill, stonesLeft: state.stonesLeft[1],
      hammer: state.hammer === 1,
    });
    state.plan = state.aiShot.plan;
  }
  updateAimPreview();
}

/** Predicted path for the current aim, simulated with the real physics. */
function updateAimPreview() {
  if (state.phase !== 'aim' && state.phase !== 'charging') { state.aim = null; state.aimStone = null; return; }
  const sim = cloneStones(state.stones);
  const ghost = makeStone(state.turn, SHEET.centreX, SHEET.hackY);
  sim.push(ghost);
  throwStone(ghost, state.aimAngle, powerToSpeed(state.power), state.turnCurl);
  const path = [{ x: ghost.x, y: ghost.y }];
  for (let i = 0; i < 900 && anyMoving(sim); i++) {
    stepPhysics(sim, 1 / 60, false, ghost.id);
    if (i % 4 === 0 && ghost.live) path.push({ x: ghost.x, y: ghost.y });
  }
  if (ghost.live) path.push({ x: ghost.x, y: ghost.y });
  state.aim = { path, targetX: state.aimTarget.x, targetY: state.aimTarget.y };
  state.aimStone = { x: SHEET.centreX, y: SHEET.hackY, team: state.turn, angle: 0 };
}

function deliver(angle, power, turnCurl) {
  const stone = makeStone(state.turn, SHEET.centreX, SHEET.hackY);
  state.stones.push(stone);
  throwStone(stone, angle, powerToSpeed(power), turnCurl);
  state.delivered = stone;
  state.stonesLeft[state.turn]--;
  state.phase = 'sliding';
  state.aim = null; state.aimStone = null;
  state.phaseLabel = state.turn === 0 ? 'SWEEP?' : 'AI STONE RUNNING';
  state.message = state.turn === 0 ? 'Hold S to sweep!' : TEAMS[1].name + ' delivers';
  state.subMessage = state.turn === 0 ? 'sweeping: farther + straighter' : state.plan;
  sfx.releaseSound();
}

function finishStone() {
  sfx.slideSound(0); sfx.sweepSound(false);
  const hogged = applyHogRule(state.stones, state.delivered);
  if (hogged) {
    state.message = 'Hogged! Stone removed';
    state.subMessage = 'it must cross the hog line';
  }
  state.delivered = null; state.sweeping = false;
  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) { finishEnd(); return; }
  state.turn = 1 - state.turn;
  state.phase = 'between';
  state.betweenTimer = hogged ? 1.1 : 0.55;
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastResult = result;
  state.counting = result.counting;
  state.endResults[state.end - 1] = result;
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    state.hammer = 1 - result.team;      // scorer gives up the hammer
    sfx.scoreChime(result.points);
  }
  const matchOver = state.end >= MATCH.ends && state.score[0] !== state.score[1];
  if (matchOver) {
    state.screen = SCREEN.FINAL; state.phase = 'final';
    state.phaseLabel = 'FULL TIME';
    state.plan = state.score[0] > state.score[1] ? 'you take the bonspiel' : 'the AI skip takes it';
    sfx.fanfare(state.score[0] > state.score[1]);
    announce(`Match over, ${state.score[0]} to ${state.score[1]}.`);
  } else {
    state.screen = SCREEN.END; state.phase = 'end-score';
    state.phaseLabel = `END ${state.end} DONE`;
    state.plan = result.team < 0 ? 'blank end' : `${TEAMS[result.team].short} scores ${result.points}`;
    if (state.end >= MATCH.ends) state.plan = 'tied — extra end!';
    announce(state.plan);
  }
}

function nextEnd() {
  startEnd(state.end + 1, state.hammer);
}

function update(dt) {
  state.time += dt;
  if (state.screen !== SCREEN.PLAY) return;
  if (state.phase === 'aim' || state.phase === 'charging') {
    const fine = (keys.has('arrowleft') || keys.has('a') ? -1 : 0) +
                 (keys.has('arrowright') || keys.has('d') ? 1 : 0);
    if (fine) {
      state.aimAngle = clamp(state.aimAngle + fine * dt * 0.09, -0.24, 0.24);
      state.aimTarget.x = SHEET.centreX + Math.tan(state.aimAngle) * (SHEET.hackY - SHEET.houseY);
    }
    if (keys.has('arrowup')) state.power = clamp(state.power + dt * 42, 5, 100);
    if (keys.has('arrowdown')) state.power = clamp(state.power - dt * 42, 5, 100);
    if (state.charging) {
      state.power += state.chargeDir * dt * 62;
      if (state.power >= 100) { state.power = 100; state.chargeDir = -1; }
      if (state.power <= 5) { state.power = 5; state.chargeDir = 1; }
    }
    updateAimPreview();
  } else if (state.phase === 'ai-think') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiShot) {
      const s = state.aiShot;
      state.power = s.power; state.turnCurl = s.turn;
      deliver(s.angle, s.power, s.turn);
    }
  } else if (state.phase === 'sliding') {
    const mine = state.delivered && state.delivered.team === 0;
    const aiSweeps = !mine && state.aiShot && state.aiShot.sweep &&
      state.delivered && state.delivered.y > SHEET.houseY + 40 &&
      stoneSpeed(state.delivered) < 240;
    state.sweeping = mine
      ? (mouseDown || keys.has('s') || keys.has(' '))
      : !!aiSweeps;
    const events = stepPhysics(state.stones, dt, state.sweeping,
                               state.delivered ? state.delivered.id : -1);
    for (const e of events) if (e.type === 'clack') sfx.clack(e.strength);
    sfx.slideSound(state.delivered ? stoneSpeed(state.delivered) : 0);
    sfx.sweepSound(state.sweeping && !!state.delivered);
    if (!anyMoving(state.stones)) finishStone();
  } else if (state.phase === 'between') {
    state.betweenTimer -= dt;
    if (state.betweenTimer <= 0) beginTurn();
  }
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function pressAction() {
  sfx.ensureAudio();
  if (state.screen === SCREEN.TITLE) { startMatch(); return; }
  if (state.screen === SCREEN.END) { nextEnd(); return; }
  if (state.screen === SCREEN.FINAL) { startMatch(); return; }
  if (state.phase === 'aim') {
    state.phase = 'charging'; state.charging = true;
    state.power = 8; state.chargeDir = 1;
    state.phaseLabel = 'SET THE WEIGHT…';
  }
}
function releaseAction() {
  if (state.screen === SCREEN.PLAY && state.phase === 'charging') {
    state.charging = false;
    deliver(state.aimAngle, state.power, state.turnCurl);
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * VIEW.width,
           y: (event.clientY - rect.top) / rect.height * VIEW.height };
}
canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'aim') return;
  const p = canvasPos(event);
  if (p.x < SHEET.left - 60 || p.x > SHEET.right + 60) return;
  state.aimTarget = { x: clamp(p.x, SHEET.left + 20, SHEET.right - 20),
                      y: clamp(p.y, SHEET.top + 30, SHEET.hogY) };
  state.aimAngle = clamp(Math.atan2(p.x - SHEET.centreX, SHEET.hackY - Math.min(p.y, SHEET.hackY - 60)),
                         -0.24, 0.24);
});
canvas.addEventListener('pointerdown', (event) => { mouseDown = true; canvas.setPointerCapture(event.pointerId); pressAction(); });
canvas.addEventListener('pointerup', () => { mouseDown = false; releaseAction(); });
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  if (key === 'q') state.turnCurl = -1;
  if (key === 'e') state.turnCurl = 1;
  if (key === 'm') { sfx.ensureAudio(); state.subMessage = sfx.toggleMute() ? 'sound off' : 'sound on'; }
  if (key === 'r') { sfx.ensureAudio(); startMatch(); }
  if (key === '1') state.skill = 0.5;
  if (key === '2') state.skill = 0.75;
  if (key === '3') state.skill = 0.93;
  if (key === ' ' || key === 'enter') pressAction();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ' || key === 'enter') releaseAction();
});

if (shot) {
  // Screenshot staging: a real position built by the game's own physics.
  state = stageShot(shot, freshState);
  drawGame(ctx, state);
  requestAnimationFrame(() => { drawGame(ctx, state); window.__shotReady = true; });
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
