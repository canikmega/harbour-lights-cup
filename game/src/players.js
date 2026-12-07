// Players: creation from the formations, stamina, movement, tackling and
// the team AI. The human side is driven by `controlled` in match.js; the
// AI here moves every other player towards a role spot, presses the ball
// carrier, or holds the goal line as goalkeeper.
import { FORMATIONS, PITCH, PLAYER_NAMES, TEAM_DEFS, TUNING } from './config.js';

export function createPlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const [fx, fy] = FORMATIONS[team][i];
      players.push({
        team,
        index: i,
        name: PLAYER_NAMES[team][i],
        number: i === 0 ? 1 : [4, 5, 8, 10][i - 1],
        x: PITCH.marginX + fx * PITCH.width,
        y: PITCH.marginY + fy * PITCH.height,
        homeX: PITCH.marginX + fx * PITCH.width,
        homeY: PITCH.marginY + fy * PITCH.height,
        vx: 0,
        vy: 0,
        faceX: TEAM_DEFS[team].attackX,
        faceY: 0,
        stamina: 100,
        sprinting: false,
        tackleCooldown: 0,
        pressTimer: 0,
      });
    }
  }
  return players;
}

export function resetPositions(players, kickoffTeam) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = Math.max(p.stamina, 70);
    p.faceX = TEAM_DEFS[p.team].attackX;
    p.faceY = 0;
  }
  // The kicking team's number 10 starts on the ball at the centre spot.
  const taker = players.find((p) => p.team === kickoffTeam && p.index === 4);
  taker.x = 640 - TEAM_DEFS[kickoffTeam].attackX * 22;
  taker.y = 360;
}

function clampToPitch(p) {
  const left = PITCH.marginX + TUNING.playerRadius;
  const right = PITCH.marginX + PITCH.width - TUNING.playerRadius;
  const top = PITCH.marginY + TUNING.playerRadius;
  const bottom = PITCH.marginY + PITCH.height - TUNING.playerRadius;
  p.x = Math.max(left, Math.min(right, p.x));
  p.y = Math.max(top, Math.min(bottom, p.y));
}

export function movePlayer(p, dx, dy, speed, dt) {
  const len = Math.hypot(dx, dy);
  if (len < 0.001) { p.vx = 0; p.vy = 0; return; }
  p.vx = (dx / len) * speed;
  p.vy = (dy / len) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.faceX = dx / len;
  p.faceY = dy / len;
  clampToPitch(p);
}

export function drainStamina(p, sprinting, dt) {
  if (sprinting) {
    p.stamina = Math.max(0, p.stamina - TUNING.staminaDrain * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen * dt);
  }
  p.sprinting = sprinting;
}

export function speedFor(p, base) {
  const tired = 0.72 + 0.28 * (p.stamina / 100);
  return base * tired;
}

// One AI step for a player who is not human-controlled.
export function stepAiPlayer(p, players, ball, dt, isDemo) {
  const myTeam = players.filter((q) => q.team === p.team);
  const foes = players.filter((q) => q.team !== p.team);
  const ballOwnedByUs = ball.owner && ball.owner.team === p.team;
  const ballOwnedByFoe = ball.owner && ball.owner.team !== p.team;
  const shift = (ball.x - 640) * 0.22;
  let targetX = p.homeX + shift * (p.index === 0 ? 0.15 : 1);
  let targetY = p.homeY + (ball.y - 360) * 0.18;
  let speed = TUNING.aiSpeed;

  if (p.index === 0) {
    // Goalkeeper: shuffle along the goal line, come out for a close ball.
    const goalX = p.team === 0 ? PITCH.marginX + 14 : PITCH.marginX + PITCH.width - 14;
    targetX = goalX;
    targetY = 360 + Math.max(-70, Math.min(70, (ball.y - 360) * 0.55));
    if (Math.abs(ball.x - goalX) < 190 && ball.z < 30) {
      targetX = ball.x;
      targetY = ball.y;
      speed = TUNING.keeperSpeed;
    }
    movePlayer(p, targetX - p.x, targetY - p.y, speedFor(p, speed), dt);
    drainStamina(p, false, dt);
    return;
  }

  const closestToBall = myTeam.filter((q) => q.index !== 0)
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];

  if (ballOwnedByFoe || (!ball.owner && closestToBall === p)) {
    // Press: chase the carrier, or the loose ball when nearest.
    targetX = ball.x;
    targetY = ball.y;
    speed = TUNING.aiSpeed + 42;
  } else if (ballOwnedByUs && ball.owner !== p) {
    // Make a run: push ahead of the ball, into space away from markers.
    const dir = TEAM_DEFS[p.team].attackX;
    targetX = ball.x + dir * (90 + p.index * 28);
    targetY = p.homeY + (ball.y - 360) * 0.3;
    if (p.index === 4) targetX = ball.x + dir * 150;
    speed = TUNING.aiSpeed + 18;
  } else if (!ball.owner) {
    targetX = ball.x;
    targetY = ball.y;
  }

  // Do not crowd the carrier: supporting players hold a lane.
  if (ballOwnedByUs && ball.owner !== p) {
    const nearestFoe = foes.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (nearestFoe && Math.hypot(nearestFoe.x - targetX, nearestFoe.y - targetY) < 46) {
      targetY += p.index % 2 === 0 ? -58 : 58;
    }
  }

  const dx = targetX - p.x;
  const dy = targetY - p.y;
  if (Math.hypot(dx, dy) > 8) {
    movePlayer(p, dx, dy, speedFor(p, speed), dt);
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  drainStamina(p, false, dt);
  p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
}

// A defender's tackle: wins a loose or carried ball within reach.
export function tryTackle(defender, ball, sound) {
  if (defender.tackleCooldown > 0) return false;
  if (!ball.owner && Math.hypot(defender.x - ball.x, defender.y - ball.y) > TUNING.controlRadius) return false;
  if (ball.owner && ball.owner.team === defender.team) return false;
  if (ball.owner && Math.hypot(defender.x - ball.owner.x, defender.y - ball.owner.y) > TUNING.tackleRadius) return false;
  defender.tackleCooldown = 0.8;
  ball.owner = defender;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  if (sound) sound.tackle();
  return true;
}
