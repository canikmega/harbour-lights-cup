// The match: state machine, clock, scoring, passing, shooting, switching
// the controlled player, and the demo mode that plays itself. Phases are
// `menu`, `play`, `goal` (celebration pause) and `ended`.
import { MATCH_LENGTHS, PITCH, TEAM_DEFS, TUNING } from './config.js';
import { createBall, goalScored, kickBall, resetBall, stepBall } from './ball.js';
import { createPlayers, drainStamina, movePlayer, resetPositions, speedFor, stepAiPlayer, tryTackle } from './players.js';

export function createMatch() {
  const match = {
    phase: 'menu',
    lengthIndex: 1,
    timeLeft: MATCH_LENGTHS[1],
    score: [0, 0],
    players: createPlayers(),
    ball: createBall(),
    controlled: null,
    kickoffTeam: 0,
    celebrateTimer: 0,
    lastScorer: -1,
    goalMessage: '',
    message: '',
    messageTimer: 0,
    demo: false,
    shotCount: [0, 0],
    passCount: [0, 0],
    possessionTeam: 0,
    confetti: [],
    crowdExcitement: 0,
  };
  match.controlled = match.players.find((p) => p.team === 0 && p.index === 4);
  return match;
}

export function startMatch(match, lengthIndex, demo) {
  match.lengthIndex = lengthIndex;
  match.timeLeft = MATCH_LENGTHS[lengthIndex];
  match.score = [0, 0];
  match.shotCount = [0, 0];
  match.passCount = [0, 0];
  match.demo = !!demo;
  match.phase = 'play';
  match.kickoffTeam = 0;
  match.lastScorer = -1;
  match.goalMessage = '';
  match.message = '';
  match.confetti = [];
  resetPositions(match.players, 0);
  resetBall(match.ball, 640, 360);
  match.ball.owner = match.players.find((p) => p.team === 0 && p.index === 4);
  match.controlled = match.ball.owner;
  match.celebrateTimer = 0;
}

export function nearestTeammate(match, fromPlayer, dirX, dirY) {
  let best = null;
  let bestScore = Infinity;
  for (const p of match.players) {
    if (p.team !== fromPlayer.team || p === fromPlayer) continue;
    const dx = p.x - fromPlayer.x;
    const dy = p.y - fromPlayer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const dot = (dx * dirX + dy * dirY) / (dist || 1);
    const score = dist - dot * 120;
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best;
}

export function passBall(match, sound) {
  const carrier = match.ball.owner;
  if (!carrier || match.phase !== 'play') return;
  const dirX = carrier.faceX;
  const dirY = carrier.faceY;
  const target = nearestTeammate(match, carrier, dirX, dirY);
  if (!target) return;
  match.passCount[carrier.team]++;
  kickBall(match.ball, target.x - carrier.x, target.y - carrier.y, TUNING.passSpeed, 0, carrier);
  match.ball.owner = null;
  match.controlled = target;
  if (sound) sound.pass();
}

export function passTowards(match, sound, x, y) {
  const carrier = match.ball.owner;
  if (!carrier || match.phase !== 'play') return;
  let best = null;
  let bestDist = Infinity;
  for (const p of match.players) {
    if (p.team !== carrier.team || p === carrier) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  if (!best) return;
  match.passCount[carrier.team]++;
  kickBall(match.ball, best.x - carrier.x, best.y - carrier.y, TUNING.passSpeed, 0, carrier);
  match.ball.owner = null;
  match.controlled = best;
  if (sound) sound.pass();
}

export function shootBall(match, sound, power) {
  const carrier = match.ball.owner;
  if (!carrier || match.phase !== 'play') return;
  const dir = TEAM_DEFS[carrier.team].attackX;
  const goalX = dir === 1 ? PITCH.marginX + PITCH.width : PITCH.marginX;
  const aimY = 360 + (carrier.y - 360) * 0.12;
  match.shotCount[carrier.team]++;
  const speed = TUNING.shotSpeed * (0.72 + 0.28 * power);
  kickBall(match.ball, goalX - carrier.x, aimY - carrier.y, speed, 150 + power * 90, carrier);
  if (sound) sound.kick(power);
}

function switchControlled(match) {
  const mine = match.players.filter((p) => p.team === 0 && p.index !== 0);
  const sorted = [...mine].sort((a, b) => Math.hypot(a.x - match.ball.x, a.y - match.ball.y) - Math.hypot(b.x - match.ball.x, b.y - match.ball.y));
  const current = sorted.indexOf(match.controlled);
  match.controlled = sorted[(current + 1) % sorted.length] || sorted[0];
}

function spawnConfetti(match, team) {
  const dir = TEAM_DEFS[team].attackX;
  const gx = dir === 1 ? PITCH.marginX + PITCH.width : PITCH.marginX;
  match.confetti = [];
  const colours = ['#ffd166', '#e8481f', '#bff3f0', '#ffffff', '#7bd88f'];
  for (let i = 0; i < 120; i++) {
    match.confetti.push({
      x: gx + (Math.random() - 0.5) * 120,
      y: 120 + Math.random() * 260,
      vx: (Math.random() - 0.5) * 160,
      vy: 40 + Math.random() * 120,
      colour: colours[i % colours.length],
      size: 4 + Math.random() * 5,
      life: 1.6 + Math.random(),
    });
  }
}

function onGoal(match, team, sound) {
  match.score[team]++;
  match.lastScorer = team;
  match.phase = 'goal';
  match.celebrateTimer = TUNING.goalCelebrateSeconds;
  match.goalMessage = `GOAL! ${TEAM_DEFS[team].name} score!`;
  match.crowdExcitement = 1;
  spawnConfetti(match, team);
  if (sound) sound.goalCheer();
}

function endMatch(match, sound) {
  match.phase = 'ended';
  match.timeLeft = 0;
  if (sound) sound.whistle(true);
  const [a, b] = match.score;
  match.goalMessage = a === b ? 'FULL TIME — A DRAW' : a > b ? 'FULL TIME — EMBER ROVERS WIN!' : 'FULL TIME — TIDE UNITED WIN!';
}

export function stepMatch(match, input, sound, dt, screenToWorld) {
  if (match.messageTimer > 0) {
    match.messageTimer -= dt;
    if (match.messageTimer <= 0) match.message = '';
  }
  match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.25);
  for (const c of match.confetti) {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 30 * dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0);

  if (input.mutePressed) {
    input.mutePressed = false;
    const muted = sound.toggleMute();
    match.message = muted ? 'Sound off (M to turn on)' : 'Sound on';
    match.messageTimer = 1.6;
  }

  if (match.phase === 'menu') {
    if (input.demoPressed) { input.demoPressed = false; startMatch(match, 1, true); if (sound) sound.whistle(false); return; }
    if (input.startPressed) {
      input.startPressed = false;
      startMatch(match, match.lengthIndex, false);
      if (sound) sound.whistle(false);
    }
    const click = input.consumeClick();
    if (click && screenToWorld) {
      const w = screenToWorld(click.x, click.y);
      if (w) {
        for (let i = 0; i < MATCH_LENGTHS.length; i++) {
          const bx = 430 + i * 150;
          if (w.x >= bx && w.x <= bx + 130 && w.y >= 430 && w.y <= 478) {
            match.lengthIndex = i;
            startMatch(match, i, false);
            if (sound) sound.whistle(false);
          }
        }
        if (w.x >= 505 && w.x <= 775 && w.y >= 505 && w.y <= 553) {
          startMatch(match, match.lengthIndex, true);
          if (sound) sound.whistle(false);
        }
      }
    }
    return;
  }

  if (match.phase === 'ended') {
    if (input.restartPressed || input.startPressed) {
      input.restartPressed = false;
      input.startPressed = false;
      match.phase = 'menu';
    }
    if (input.demoPressed) {
      input.demoPressed = false;
      startMatch(match, match.lengthIndex, true);
    }
    return;
  }

  if (match.phase === 'goal') {
    match.celebrateTimer -= dt;
    stepBall(match.ball, dt);
    if (match.celebrateTimer <= 0) {
      if (sound) sound.settleCrowd();
      if (match.timeLeft <= 0) { endMatch(match, sound); return; }
      match.kickoffTeam = 1 - match.lastScorer;
      resetPositions(match.players, match.kickoffTeam);
      resetBall(match.ball, 640, 360);
      match.ball.owner = match.players.find((p) => p.team === match.kickoffTeam && p.index === 4);
      match.controlled = match.ball.owner;
      match.phase = 'play';
    }
    return;
  }

  // Playing.
  match.timeLeft -= dt;
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    endMatch(match, sound);
    return;
  }

  input.refresh();
  const ball = match.ball;
  const human = match.controlled;

  if (input.switchPressed) { input.switchPressed = false; switchControlled(match); }
  if (input.restartPressed) {
    input.restartPressed = false;
    match.phase = 'menu';
    return;
  }

  // Human control (or demo control of the Ember side).
  const driver = match.demo ? (ball.owner && ball.owner.team === 0 ? ball.owner : human) : human;
  if (driver && driver.team === 0) {
    let mx = input.moveX;
    let my = input.moveY;
    if (match.demo) {
      // Demo: steer the carrier towards the Tide goal, dribble around foes.
      const dir = 1;
      const goalX = PITCH.marginX + PITCH.width;
      mx = 0; my = 0;
      if (ball.owner === driver) {
        mx = dir;
        const foeNear = match.players.some((p) => p.team === 1 && Math.hypot(p.x - driver.x, p.y - driver.y) < 70);
        if (foeNear) my = driver.y < 360 ? 1 : -1;
        if (driver.x > goalX - 260) {
          shootBall(match, sound, 0.9);
        } else if (Math.random() < dt * 0.7) {
          passBall(match, sound);
        }
      } else {
        const tx = ball.x - driver.x;
        const ty = ball.y - driver.y;
        const len = Math.hypot(tx, ty) || 1;
        mx = tx / len;
        my = ty / len;
        if (Math.hypot(tx, ty) < 12) { mx = 0; my = 0; }
      }
    }
    const sprinting = !match.demo && input.sprint && driver.stamina > 2 && (mx !== 0 || my !== 0);
    const speed = speedFor(driver, sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed);
    if (mx !== 0 || my !== 0) movePlayer(driver, mx, my, speed, dt);
    else { driver.vx = 0; driver.vy = 0; }
    drainStamina(driver, sprinting, dt);

    if (!match.demo) {
      if (input.passPressed) { input.passPressed = false; passBall(match, sound); }
      if (input.shootPressed) {
        input.shootPressed = false;
        const power = driver.stamina > 40 ? 1 : 0.6;
        shootBall(match, sound, power);
      }
      const click = input.consumeClick();
      if (click && screenToWorld) {
        const w = screenToWorld(click.x, click.y);
        if (w) {
          if (ball.owner === driver) {
            const goalX = PITCH.marginX + PITCH.width;
            if (w.x > goalX - 130 && Math.abs(w.y - 360) < 130) shootBall(match, sound, 1);
            else passTowards(match, sound, w.x, w.y);
          } else {
            // Click a teammate to switch control to them.
            let best = null;
            let bestD = 40;
            for (const p of match.players) {
              if (p.team !== 0) continue;
              const d = Math.hypot(p.x - w.x, p.y - w.y);
              if (d < bestD) { bestD = d; best = p; }
            }
            if (best) match.controlled = best;
          }
        }
      }
    }
  } else {
    input.passPressed = false;
    input.shootPressed = false;
    input.consumeClick();
  }

  // Everyone else runs their AI.
  for (const p of match.players) {
    if (p === driver && p.team === 0 && !match.demo) continue;
    if (match.demo && p.team === 0 && p === driver) continue;
    stepAiPlayer(p, match.players, ball, dt, match.demo);
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }

  // Demo: the Tide side also shoots when it carries the ball close in.
  if (match.demo && ball.owner && ball.owner.team === 1) {
    const carrier = ball.owner;
    if (carrier.x < PITCH.marginX + 280 && Math.random() < dt * 1.4) shootBall(match, sound, 0.85);
    if (Math.random() < dt * 0.5) passBall(match, sound);
  }
  // Tide AI shoots from range sometimes when it has the ball in play.
  if (!match.demo && ball.owner && ball.owner.team === 1) {
    const carrier = ball.owner;
    if (carrier.x < PITCH.marginX + 300 && Math.random() < dt * 0.35) shootBall(match, sound, 0.8);
  }

  // Ball follows its owner; a free ball can be picked up or tackled.
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * 20;
    ball.y = o.y + o.faceY * 20;
    ball.vx = 0;
    ball.vy = 0;
    match.possessionTeam = o.team;
    for (const p of match.players) {
      if (p.team !== o.team) tryTackle(p, ball, sound);
    }
  } else {
    stepBall(ball, dt);
    for (const p of match.players) {
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < TUNING.controlRadius && ball.z < 26) {
        ball.owner = p;
        ball.vx = 0;
        ball.vy = 0;
        if (p.team === 0 && !match.demo) match.controlled = p;
        break;
      }
    }
  }

  const scorer = goalScored(ball);
  if (scorer >= 0) {
    onGoal(match, scorer, sound);
    return;
  }

  // Crowd hum rises when the ball is near either goal.
  const nearGoal = Math.min(Math.abs(ball.x - PITCH.marginX), Math.abs(ball.x - (PITCH.marginX + PITCH.width)));
  if (sound) sound.setExcitement(nearGoal < 220 ? 0.8 : 0.15);
}
