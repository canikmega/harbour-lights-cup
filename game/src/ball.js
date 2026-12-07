// The ball: position, velocity, friction, a rising shot arc (height `z`)
// and the goal-line test. The ball never leaves the pitch except through
// a goal mouth; everywhere else it bounces off the boundary boards.
import { PITCH, TUNING } from './config.js';

export function createBall() {
  return {
    x: 640,
    y: 360,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    owner: null,
    lastTouch: null,
  };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
}

export function kickBall(ball, dx, dy, speed, lift, kicker) {
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.lastTouch = kicker || null;
}

export function stepBall(ball, dt) {
  const left = PITCH.marginX;
  const right = PITCH.marginX + PITCH.width;
  const top = PITCH.marginY;
  const bottom = PITCH.marginY + PITCH.height;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  const goalTop = 360 - PITCH.goalWidth / 2;
  const goalBottom = 360 + PITCH.goalWidth / 2;
  const inMouth = ball.y > goalTop && ball.y < goalBottom;
  if (ball.x - TUNING.ballRadius < left && !(inMouth && ball.x < left)) {
    ball.x = left + TUNING.ballRadius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + TUNING.ballRadius > right && !(inMouth && ball.x > right)) {
    ball.x = right - TUNING.ballRadius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - TUNING.ballRadius < top) {
    ball.y = top + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + TUNING.ballRadius > bottom) {
    ball.y = bottom - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
}

// Returns 0 or 1 for the team that scored, or -1 when play continues.
export function goalScored(ball) {
  const left = PITCH.marginX;
  const right = PITCH.marginX + PITCH.width;
  const goalTop = 360 - PITCH.goalWidth / 2;
  const goalBottom = 360 + PITCH.goalWidth / 2;
  const inMouth = ball.y > goalTop && ball.y < goalBottom;
  if (inMouth && ball.x < left - 6) return 1;
  if (inMouth && ball.x > right + 6) return 0;
  return -1;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
