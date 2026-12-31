// Rendering: a top-down sheet with pebbled ice, painted house rings, granite
// stones with coloured handles, brush trails, and the scoreboard HUD that
// always shows the end, the hammer and the score.
import { VIEW, SHEET, STONE_R, TEAMS, MATCH } from './config.js';
import { houseStones } from './physics.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', END: 'end-score', FINAL: 'final' };

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(10,24,44,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  rounded(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  rounded(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(150,205,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eaf4ff', align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 2600; i++) {
    pebbles.push({ x: SHEET.left + rnd() * (SHEET.right - SHEET.left),
                   y: SHEET.top + rnd() * (SHEET.bottom - SHEET.top),
                   r: 0.6 + rnd() * 1.7, a: 0.05 + rnd() * 0.16 });
  }
}

export function drawSheet(ctx, time = 0) {
  // Arena backdrop: deep blue boards with an aurora wash.
  const bg = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
  bg.addColorStop(0, '#071426'); bg.addColorStop(0.55, '#0b2138'); bg.addColorStop(1, '#06101f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 3; i++) {
    const g = ctx.createRadialGradient(240 + i * 420, -60, 40, 240 + i * 420, -60, 520);
    g.addColorStop(0, ['rgba(64,224,208,0.16)', 'rgba(120,90,255,0.14)', 'rgba(64,160,255,0.15)'][i]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, 340);
  }
  // Ice slab with a soft edge and lengthwise sheen.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  rounded(ctx, SHEET.left - 14, SHEET.top - 10, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 20, 22);
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, '#cfe6f4'); ice.addColorStop(0.5, '#f2f9fd'); ice.addColorStop(1, '#c9e0f0');
  ctx.fillStyle = ice; ctx.fill();
  ctx.restore();
  ctx.save();
  rounded(ctx, SHEET.left - 14, SHEET.top - 10, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 20, 22);
  ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(90,140,180,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // Skate-polished lanes running the length of the sheet.
  for (let i = 0; i < 9; i++) {
    const x = SHEET.left + 40 + i * 78;
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.20)' : 'rgba(140,185,220,0.16)';
    ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(x, SHEET.top); ctx.lineTo(x + 14, SHEET.bottom); ctx.stroke();
  }
  ctx.restore();

  // House rings: blue 12ft, white 8ft, red 4ft, white button.
  const ringCols = ['#1d6fb8', '#f4f9fc', '#d92b3a', '#f4f9fc'];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(SHEET.centreX, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = ringCols[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  // Centre, tee, hog and back lines, plus the hack.
  ctx.strokeStyle = 'rgba(30,80,130,0.55)'; ctx.lineWidth = 3;
  line(ctx, SHEET.centreX, SHEET.top + 4, SHEET.centreX, SHEET.bottom - 4);
  line(ctx, SHEET.left + 6, SHEET.teeY, SHEET.right - 6, SHEET.teeY);
  ctx.strokeStyle = '#d92b3a'; ctx.lineWidth = 6;
  line(ctx, SHEET.left + 6, SHEET.hogY, SHEET.right - 6, SHEET.hogY);
  ctx.lineWidth = 4;
  line(ctx, SHEET.left + 6, SHEET.backY, SHEET.right - 6, SHEET.backY);
  text(ctx, 'HOG LINE', SHEET.right - 14, SHEET.hogY - 16, 15, 'rgba(160,30,45,0.85)', 'right', 800);
  // Hack footholds.
  ctx.fillStyle = '#33506e';
  rounded(ctx, SHEET.centreX - 34, SHEET.hackY + 26, 26, 12, 5); ctx.fill();
  rounded(ctx, SHEET.centreX + 8, SHEET.hackY + 26, 26, 12, 5); ctx.fill();
  // Free-guard-zone tint between hog line and house.
  ctx.fillStyle = 'rgba(29,111,184,0.07)';
  ctx.fillRect(SHEET.left + 6, SHEET.houseY + SHEET.houseR, SHEET.right - SHEET.left - 12,
               SHEET.hogY - SHEET.houseY - SHEET.houseR);
  void time;
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

/** Polished brush trail left behind a swept stone. */
export function drawTrails(ctx, stones) {
  for (const s of stones) {
    if (!s.trail || s.trail.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [width, alpha] of [[46, 0.16], [32, 0.22], [17, 0.30]]) {
      ctx.beginPath();
      s.trail.forEach((p, i) => { if (i % 6 && i !== s.trail.length - 1) return; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
      ctx.strokeStyle = `rgba(64,150,215,${alpha})`;
      ctx.lineWidth = width; ctx.stroke();
    }
    // Brush strokes across the polished path.
    ctx.strokeStyle = 'rgba(30,105,175,0.55)'; ctx.lineWidth = 3.5;
    s.trail.forEach((p, i) => {
      if (i % 18) return;
      ctx.beginPath(); ctx.moveTo(p.x - 20, p.y); ctx.lineTo(p.x + 20, p.y - 6); ctx.stroke();
    });
    ctx.restore();
  }
}

export function drawStone(ctx, s, highlight = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(15,40,70,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  const g = ctx.createRadialGradient(s.x - 8, s.y - 9, 4, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#fdfdfd'); g.addColorStop(0.55, '#cfd8de'); g.addColorStop(1, '#7e8b94');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(40,60,80,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Running band + handle in team colours, turning with the stone.
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(90,110,125,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y); ctx.rotate(s.angle || 0);
  ctx.fillStyle = team.handleDark;
  rounded(ctx, -15, -6, 30, 12, 6); ctx.fill();
  const hg = ctx.createLinearGradient(0, -6, 0, 6);
  hg.addColorStop(0, team.glow); hg.addColorStop(1, team.handle);
  ctx.fillStyle = hg;
  rounded(ctx, -14, -5, 28, 10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rounded(ctx, -11, -4, 14, 3, 2); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,215,64,0.95)'; ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
}

/** The broom head sweeping just ahead of the running stone. */
export function drawBroom(ctx, stone, time) {
  if (!stone) return;
  const wobble = Math.sin(time * 26) * 13;
  const bx = stone.x + wobble, by = stone.y - STONE_R - 16;
  ctx.save();
  ctx.translate(bx, by); ctx.rotate(Math.sin(time * 26) * 0.35);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(ctx, 26, -46, 4, -6);
  ctx.fillStyle = '#e8b13a';
  rounded(ctx, -30, -8, 60, 15, 6); ctx.fill();
  ctx.fillStyle = '#c98f1d';
  for (let i = 0; i < 7; i++) ctx.fillRect(-27 + i * 8, 5, 4, 7);
  ctx.restore();
  // Ice spray kicked up by the brush.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + time * 9;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * (16 + (i % 4) * 6), by + Math.sin(a) * 8, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Aim line with predicted curl, plus the skip's broom target. */
export function drawAim(ctx, aim) {
  if (!aim) return;
  ctx.save();
  ctx.setLineDash([10, 9]);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3.5;
  ctx.beginPath();
  aim.path.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.stroke();
  ctx.setLineDash([]);
  const end = aim.path[aim.path.length - 1];
  if (end) {
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,215,64,0.9)'; ctx.lineWidth = 3; ctx.stroke();
  }
  // Skip's broom planted on the target line.
  ctx.translate(aim.targetX, aim.targetY);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, 18, -34, 2, -4);
  ctx.fillStyle = '#e8b13a'; rounded(ctx, -22, -6, 44, 12, 5); ctx.fill();
  ctx.restore();
}

function hammerIcon(ctx, x, y, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6);
  ctx.fillStyle = color;
  rounded(ctx, -4, -4, 26, 9, 3); ctx.fill();
  ctx.fillStyle = '#c98f4d'; ctx.fillRect(6, 3, 6, 18);
  ctx.restore();
}

/** Left scoreboard: end, hammer, score, stones left — always on screen. */
export function drawScoreboard(ctx, state) {
  panel(ctx, 18, 18, 252, 684);
  text(ctx, 'AURORA SHEET', 144, 52, 27, '#ffffff', 'center', 900);
  text(ctx, 'CURLING CLUB', 144, 80, 15, '#8fd8e8', 'center', 800);
  // End + hammer banner.
  rounded(ctx, 36, 100, 216, 54, 12);
  ctx.fillStyle = 'rgba(64,180,220,0.16)'; ctx.fill();
  text(ctx, `END ${Math.min(state.end, MATCH.ends)} / ${MATCH.ends}`, 144, 120, 24, '#ffffff', 'center', 900);
  const hammerTeam = TEAMS[state.hammer];
  text(ctx, `HAMMER: ${hammerTeam.short}`, 118, 143, 15, hammerTeam.glow, 'center', 800);
  hammerIcon(ctx, 196, 134, hammerTeam.handle);
  // Team rows with big scores and remaining stones as pips.
  TEAMS.forEach((team, i) => {
    const y = 176 + i * 118;
    const active = state.turn === i && state.screen === SCREEN.PLAY;
    rounded(ctx, 36, y, 216, 104, 14);
    ctx.fillStyle = active ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)'; ctx.fill();
    if (active) { ctx.strokeStyle = team.glow; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(62, y + 30, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#d7e1e8'; ctx.fill();
    ctx.fillStyle = team.handle; rounded(ctx, 51, y + 25, 22, 10, 5); ctx.fill();
    text(ctx, team.name, 86, y + 30, 19, '#ffffff', 'left', 800);
    if (state.hammer === i) hammerIcon(ctx, 222, y + 20, team.handle);
    text(ctx, String(state.score[i]), 222, y + 66, 46, team.glow, 'center', 900);
    text(ctx, i === 0 ? 'YOU' : 'AI SKIP', 58, y + 66, 14, '#9fc6de', 'left', 800);
    // Stones still to throw this end.
    const left = state.stonesLeft[i];
    for (let k = 0; k < MATCH.stonesPerTeam; k++) {
      const px = 52 + k * 21, py = y + 90;
      ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = k < left ? team.handle : 'rgba(255,255,255,0.14)';
      ctx.fill();
    }
  });
  // Per-end scoring grid.
  text(ctx, 'END BY END', 144, 430, 14, '#8fd8e8', 'center', 800);
  const gx = 44, gw = 200 / MATCH.ends;
  for (let e = 0; e < MATCH.ends; e++) {
    const x = gx + e * gw;
    rounded(ctx, x + 2, 446, gw - 4, 58, 8);
    ctx.fillStyle = e + 1 === state.end ? 'rgba(64,180,220,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    text(ctx, String(e + 1), x + gw / 2, 458, 13, '#9fc6de', 'center', 800);
    const r = state.endResults[e];
    if (r) {
      text(ctx, r.team === 0 ? String(r.points) : '–', x + gw / 2, 478, 17, TEAMS[0].glow, 'center', 900);
      text(ctx, r.team === 1 ? String(r.points) : '–', x + gw / 2, 496, 17, TEAMS[1].glow, 'center', 900);
    }
  }
  // Shot stone readout.
  const ranked = houseStones(state.stones);
  panel(ctx, 36, 522, 216, 74, 'rgba(255,255,255,0.06)');
  if (ranked.length) {
    const t = TEAMS[ranked[0].stone.team];
    text(ctx, 'SHOT STONE', 144, 544, 14, '#8fd8e8', 'center', 800);
    text(ctx, `${t.short} · ${(ranked[0].dist / 38).toFixed(1)} ft`, 144, 572, 22, t.glow, 'center', 900);
  } else {
    text(ctx, 'HOUSE IS EMPTY', 144, 552, 16, '#9fc6de', 'center', 800);
    text(ctx, 'first draw counts', 144, 576, 14, '#9fc6de', 'center', 600);
  }
  text(ctx, state.message || '', 144, 632, 15, '#ffffff', 'center', 700);
  text(ctx, state.subMessage || '', 144, 658, 13.5, '#9fc6de', 'center', 600);
}

/** Right rail: weight meter, turn, plan and controls. */
export function drawControls(ctx, state) {
  panel(ctx, 1010, 18, 252, 684);
  text(ctx, state.phaseLabel || 'YOUR SHOT', 1136, 52, 21, '#ffffff', 'center', 900);
  text(ctx, state.plan || '', 1136, 80, 15, '#8fd8e8', 'center', 700);
  // Weight (power) meter with draw / takeout reference marks.
  const mx = 1052, my = 116, mw = 56, mh = 330;
  rounded(ctx, mx, my, mw, mh, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
  const frac = Math.max(0, Math.min(1, state.power / 100));
  const grad = ctx.createLinearGradient(0, my + mh, 0, my);
  grad.addColorStop(0, '#37c978'); grad.addColorStop(0.55, '#f2b705'); grad.addColorStop(1, '#d92b3a');
  ctx.save();
  rounded(ctx, mx, my, mw, mh, 14); ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(mx, my + mh * (1 - frac), mw, mh * frac);
  ctx.restore();
  for (const [p, label] of [[31, 'GUARD'], [46, 'DRAW'], [66, 'HIT'], [86, 'PEEL']]) {
    const y = my + mh * (1 - p / 100);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    line(ctx, mx - 6, y, mx + mw + 6, y);
    text(ctx, label, mx + mw + 14, y, 14, '#cfe6f4', 'left', 800);
  }
  text(ctx, `${Math.round(state.power)}%`, mx + mw / 2, my + mh + 30, 28, '#ffffff', 'center', 900);
  text(ctx, 'WEIGHT', mx + mw / 2, my + mh + 58, 13, '#8fd8e8', 'center', 800);
  // Turn indicator.
  const turnLabel = state.turnCurl < 0 ? 'IN-TURN  (curls left)' : 'OUT-TURN (curls right)';
  panel(ctx, 1030, 540, 212, 42, 'rgba(255,255,255,0.06)');
  text(ctx, turnLabel, 1136, 561, 15.5, '#ffd94d', 'center', 800);
  // Controls cheat-sheet.
  const rows = [
    ['Mouse', 'aim the line'], ['Hold + release', 'set weight, throw'],
    ['← → / A D', 'fine aim'], ['Q / E', 'in / out turn'],
    ['Hold S / Space', 'SWEEP!'], ['R restart · M sound', ''],
  ];
  rows.forEach(([k, v], i) => {
    const y = 604 + i * 15.5;
    text(ctx, k, 1032, y, 13, '#ffffff', 'left', 800);
    text(ctx, v, 1242, y, 13, '#9fc6de', 'right', 600);
  });
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,14,28,0.55)';
  ctx.fillRect(270, 0, 740, VIEW.height);
  panel(ctx, 356, 150, 568, 420, 'rgba(8,22,42,0.92)');
  text(ctx, 'AURORA SHEET', 640, 216, 54, '#ffffff', 'center', 900);
  text(ctx, 'C U R L I N G   C L U B', 640, 258, 20, '#8fd8e8', 'center', 800);
  text(ctx, 'Four ends against the AI skip. Draw, guard, freeze, take out —', 640, 308, 18, '#cfe6f4', 'center', 600);
  text(ctx, 'and sweep like you mean it. Last stone (the hammer) wins ends.', 640, 336, 18, '#cfe6f4', 'center', 600);
  TEAMS.forEach((team, i) => {
    const x = 500 + i * 280;
    drawStone(ctx, { x, y: 408, team: i, angle: i ? 0.5 : -0.4 });
    text(ctx, team.name, x, 452, 18, team.glow, 'center', 800);
    text(ctx, i === 0 ? 'you throw red' : 'AI throws yellow', x, 476, 14, '#9fc6de', 'center', 600);
  });
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS SPACE TO PLAY', 640, 530, 22, '#ffd94d', 'center', 900);
  ctx.restore();
}

export function drawEndBanner(ctx, state) {
  panel(ctx, 380, 316, 520, 196, 'rgba(8,22,42,0.93)');
  const r = state.lastResult;
  if (!r) return;
  if (r.team < 0) {
    text(ctx, 'BLANK END', 640, 376, 40, '#ffffff', 'center', 900);
    text(ctx, 'No score — the hammer stays put.', 640, 422, 18, '#cfe6f4', 'center', 600);
  } else {
    const t = TEAMS[r.team];
    text(ctx, `${t.name.toUpperCase()} +${r.points}`, 640, 372, 42, t.glow, 'center', 900);
    text(ctx, r.team === 0 ? 'You steal the end!' : 'The AI skip takes it.',
         640, 416, 19, '#cfe6f4', 'center', 600);
    text(ctx, `Score  ${state.score[0]} — ${state.score[1]}   ·   hammer to ${TEAMS[state.hammer].short} next`,
         640, 456, 17, '#8fd8e8', 'center', 700);
  }
  text(ctx, 'click / space for the next end', 640, 490, 14, '#9fc6de', 'center', 600);
}

export function drawFinal(ctx, state) {
  ctx.fillStyle = 'rgba(4,14,28,0.45)';
  ctx.fillRect(270, 0, 740, VIEW.height);
  panel(ctx, 356, 238, 568, 442, 'rgba(8,22,42,0.94)');
  const won = state.score[0] > state.score[1];
  const tied = state.score[0] === state.score[1];
  text(ctx, tied ? 'A DRAW ON THE ICE' : won ? 'YOU WIN THE BONSPIEL!' : 'AI SKIP WINS',
       640, 300, 40, tied ? '#ffffff' : won ? TEAMS[0].glow : TEAMS[1].glow, 'center', 900);
  text(ctx, `${state.score[0]}  —  ${state.score[1]}`, 640, 368, 72, '#ffffff', 'center', 900);
  text(ctx, `${TEAMS[0].name}        ${TEAMS[1].name}`, 640, 418, 17, '#9fc6de', 'center', 700);
  // End-by-end recap.
  state.endResults.forEach((r, i) => {
    const x = 470 + i * 112;
    rounded(ctx, x - 44, 446, 88, 84, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    text(ctx, `END ${i + 1}`, x, 466, 13, '#8fd8e8', 'center', 800);
    text(ctx, r && r.team === 0 ? `+${r.points}` : '–', x, 492, 22, TEAMS[0].glow, 'center', 900);
    text(ctx, r && r.team === 1 ? `+${r.points}` : '–', x, 518, 22, TEAMS[1].glow, 'center', 900);
  });
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', 640, 604, 21, '#ffd94d', 'center', 900);
  ctx.restore();
}

/** Full frame. */
export function drawGame(ctx, state) {
  drawSheet(ctx, state.time);
  drawTrails(ctx, state.stones);
  if (state.aim) drawAim(ctx, state.aim);
  const counting = new Set(state.counting || []);
  for (const s of state.stones) if (s.live) drawStone(ctx, s, counting.has(s.id));
  if (state.delivered && state.delivered.live && state.delivered.moving && state.sweeping) {
    drawBroom(ctx, state.delivered, state.time);
  }
  if (state.aimStone) drawStone(ctx, state.aimStone);
  drawScoreboard(ctx, state);
  drawControls(ctx, state);
  if (state.screen === SCREEN.TITLE) drawTitle(ctx, state);
  else if (state.screen === SCREEN.END) drawEndBanner(ctx, state);
  else if (state.screen === SCREEN.FINAL) drawFinal(ctx, state);
}
