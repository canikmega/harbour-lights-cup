// All drawing: the stands and crowd, the marked pitch, the players in
// readable kits, the ball with its shadow and shot arc, the confetti, and
// the scoreboard, clock and menus. Canvas 2D only, no images.
import { CANVAS_HEIGHT, CANVAS_WIDTH, MATCH_LENGTHS, PITCH, TEAM_DEFS, TUNING } from './config.js';

const PITCH_LEFT = PITCH.marginX;
const PITCH_TOP = PITCH.marginY;
const PITCH_RIGHT = PITCH.marginX + PITCH.width;
const PITCH_BOTTOM = PITCH.marginY + PITCH.height;
const CENTRE_X = 640;
const CENTRE_Y = 360;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, excitement, time) {
  ctx.fillStyle = '#2b3446';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 58);
  ctx.fillRect(0, 662, CANVAS_WIDTH, 58);
  const bounce = 1 + excitement * 3;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 64; i++) {
      const x = 12 + i * 20;
      const y = 14 + row * 22;
      const phase = Math.sin(time * 6 + i * 1.7 + row) * bounce;
      const colours = ['#f2c14e', '#e8481f', '#0e7c86', '#f5f0e6', '#7bd88f', '#c96f9b'];
      ctx.fillStyle = colours[(i + row * 3) % colours.length];
      ctx.beginPath();
      ctx.arc(x, y + phase, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d2433';
      ctx.beginPath();
      ctx.arc(x, y + phase - 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 64; i++) {
      const x = 12 + i * 20;
      const y = 676 + row * 22;
      const phase = Math.sin(time * 6 + i * 1.3 + row * 2) * bounce;
      const colours = ['#f5f0e6', '#7bd88f', '#e8481f', '#0e7c86', '#f2c14e'];
      ctx.fillStyle = colours[(i + row * 2) % colours.length];
      ctx.beginPath();
      ctx.arc(x, y + phase, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d2433';
      ctx.beginPath();
      ctx.arc(x, y + phase - 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The pitch sits over the middle of both stands; only the crowd dots
  // at the edges stay visible, which is the intended stadium frame.
}

function drawPitch(ctx) {
  ctx.fillStyle = '#2f7d3a';
  ctx.fillRect(PITCH_LEFT - 18, PITCH_TOP - 10, PITCH.width + 36, PITCH.height + 20);
  const stripeW = PITCH.width / 10;
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = '#359444';
      ctx.fillRect(PITCH_LEFT + i * stripeW, PITCH_TOP, stripeW, PITCH.height);
    }
  }
  ctx.strokeStyle = '#f5f0e6';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH_LEFT, PITCH_TOP, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(CENTRE_X, PITCH_TOP);
  ctx.lineTo(CENTRE_X, PITCH_BOTTOM);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, PITCH.centreRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH_LEFT : PITCH_RIGHT - PITCH.boxWidth;
    ctx.strokeRect(x0, CENTRE_Y - PITCH.boxHeight / 2, PITCH.boxWidth, PITCH.boxHeight);
    const sx0 = side === 0 ? PITCH_LEFT : PITCH_RIGHT - PITCH.sixYardWidth;
    ctx.strokeRect(sx0, CENTRE_Y - PITCH.sixYardHeight / 2, PITCH.sixYardWidth, PITCH.sixYardHeight);
    const spotX = side === 0 ? PITCH_LEFT + PITCH.penaltySpot : PITCH_RIGHT - PITCH.penaltySpot;
    ctx.beginPath();
    ctx.arc(spotX, CENTRE_Y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const arcX = side === 0 ? spotX : spotX;
    ctx.arc(arcX, CENTRE_Y, 58, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Goals: white posts and a net behind each goal line.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH_LEFT - PITCH.goalDepth : PITCH_RIGHT;
    const gy = CENTRE_Y - PITCH.goalWidth / 2;
    ctx.fillStyle = 'rgba(245,240,230,0.28)';
    ctx.fillRect(gx, gy, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(gx, gy, PITCH.goalDepth, PITCH.goalWidth);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (PITCH.goalDepth / 5) * i, gy);
      ctx.lineTo(gx + (PITCH.goalDepth / 5) * i, gy + PITCH.goalWidth);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (PITCH.goalWidth / 6) * i);
      ctx.lineTo(gx + PITCH.goalDepth, gy + (PITCH.goalWidth / 6) * i);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  const def = TEAM_DEFS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, TUNING.playerRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - TUNING.playerRadius - 16);
    ctx.lineTo(p.x - 6, p.y - TUNING.playerRadius - 25);
    ctx.lineTo(p.x + 6, p.y - TUNING.playerRadius - 25);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt with trim stripe, head, and a facing tick.
  ctx.fillStyle = def.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, TUNING.playerRadius - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = def.trim;
  ctx.fillRect(p.x - 3, p.y - TUNING.playerRadius, 6, TUNING.playerRadius * 2);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 4, p.y - 4 + p.faceY * 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 4 - 4, p.y - 12 + p.faceY * 4, 5, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 7);
  // Name tag for the controlled player and the ball carrier.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(p.name, p.x, p.y + TUNING.playerRadius + 12);
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + TUNING.playerRadius + 20, w, 6);
    ctx.fillStyle = p.stamina > 35 ? '#7bd88f' : '#e8481f';
    ctx.fillRect(p.x - w / 2, p.y + TUNING.playerRadius + 20, w * (p.stamina / 100), 6);
  }
  void time;
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 260;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 8, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, TUNING.ballRadius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(bx, by, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 7 * scale, by + Math.sin(a) * 7 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speed trail when the ball is flying.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - (ball.vx / speed) * 34, by - (ball.vy / speed) * 34);
    ctx.stroke();
  }
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, match) {
  const w = 640;
  const x = CENTRE_X - w / 2;
  const y = 64;
  ctx.fillStyle = 'rgba(18,24,36,0.92)';
  roundRect(ctx, x, y, w, 52, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAM_DEFS[0].shirt;
  ctx.fillText('EMB', x + 18, y + 27);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score[0]}  —  ${match.score[1]}`, x + 78, y + 27);
  ctx.fillStyle = TEAM_DEFS[1].shirt;
  ctx.fillText('TID', x + 188, y + 27);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatClock(match.timeLeft), x + 340, y + 27);
  ctx.fillStyle = '#bff3f0';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('HARBOUR CUP', x + 500, y + 27);
  ctx.textAlign = 'center';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Shots  EMB ${match.shotCount[0]} · TID ${match.shotCount[1]}    Passes  EMB ${match.passCount[0]} · TID ${match.passCount[1]}`, CENTRE_X, y + 68);
}

function drawBanner(ctx, title, lines) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 780;
  const h = 250;
  const x = CENTRE_X - w / 2;
  const y = 210;
  ctx.fillStyle = '#16202e';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, CENTRE_X, y + 58);
  ctx.fillStyle = '#f5f0e6';
  ctx.font = '19px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, CENTRE_X, y + 112 + i * 30));
}

export function drawGame(ctx, match, time) {
  ctx.fillStyle = '#1d2433';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, match.crowdExcitement, time);
  drawPitch(ctx);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === match.controlled && match.phase === 'play', time);
  drawBall(ctx, match.ball);
  for (const c of match.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.colour;
    ctx.fillRect(c.x, c.y, c.size, c.size);
  }
  ctx.globalAlpha = 1;
  drawScoreboard(ctx, match);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245,240,230,0.95)';
  ctx.fillText('WASD / arrows move · X pass · Space shoot · Tab switch · Click: pass / shoot · M mute · R menu', 118, 706);
  if (match.message) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(match.message, CENTRE_X, 140);
  }

  if (match.phase === 'menu') {
    drawBanner(ctx, 'HARBOUR LIGHTS CUP', [
      'Ember Rovers vs Tide United — a complete match, first to the whistle.',
      'Move with WASD or arrows. X passes, Space shoots, Tab switches player,',
      'click a teammate to pass to them, click near the goal to shoot.',
      '',
    ]);
    // Length buttons.
    for (let i = 0; i < MATCH_LENGTHS.length; i++) {
      const bx = 430 + i * 150;
      const selected = match.lengthIndex === i;
      ctx.fillStyle = selected ? '#ffd166' : '#2b3446';
      roundRect(ctx, bx, 430, 130, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#f5f0e6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = selected ? '#16202e' : '#f5f0e6';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${MATCH_LENGTHS[i] / 60}:00 match`, bx + 65, 454);
    }
    ctx.fillStyle = '#0e7c86';
    roundRect(ctx, 505, 505, 270, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Watch a demo  (D)', CENTRE_X, 529);
    ctx.fillStyle = '#f5f0e6';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Or press Enter to play the selected length', CENTRE_X, 578);
  } else if (match.phase === 'goal') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(match.goalMessage, CENTRE_X, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`${TEAM_DEFS[0].name} ${match.score[0]} — ${match.score[1]} ${TEAM_DEFS[1].name}`, CENTRE_X, 226);
  } else if (match.phase === 'ended') {
    drawBanner(ctx, match.goalMessage, [
      `${TEAM_DEFS[0].name} ${match.score[0]} — ${match.score[1]} ${TEAM_DEFS[1].name}`,
      `Shots ${match.shotCount[0]}–${match.shotCount[1]} · Passes ${match.passCount[0]}–${match.passCount[1]}`,
      'Press R or Enter for the menu, D for a demo.',
    ]);
  }
}
