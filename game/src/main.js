// Entry point: wire the canvas, input, sound and match together and run
// the fixed-step loop. The canvas keeps its internal 1280x720 size and is
// scaled by CSS, so a screenshot at any window size shows the same game.
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { createMatch, startMatch, stepMatch } from './match.js';
import { drawGame } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const sound = createSound();
const match = createMatch();

function screenToWorld(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  const wx = (sx - rect.left) * scaleX;
  const wy = (sy - rect.top) * scaleY;
  return { x: wx, y: wy };
}

// Screenshot presets are set from the page URL, before the first frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShotPreset(match, shot, sound);
}
// `?demo=1` starts a self-playing match at once, for play-testing.
if (params.get('demo') === '1' && !shot) {
  startMatch(match, 1, true);
}
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
window.addEventListener('keydown', () => sound.unlock(), { once: true });

let last = performance.now();
let elapsed = 0;
let announced = '';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (shot === 'goal') {
    // Hold the celebration moment steady for a clean capture.
    match.celebrateTimer = 2.0;
    match.crowdExcitement = 1;
  } else if (shot) {
    // Other presets stay exactly as posed: no simulation step, so the
    // kickoff formation and the attack pose do not drift before capture.
  } else {
    stepMatch(match, input, sound, dt, screenToWorld);
  }
  drawGame(ctx, match, elapsed);
  const line = match.phase === 'ended'
    ? `${match.goalMessage}. Score ${match.score[0]} to ${match.score[1]}.`
    : `Score ${match.score[0]} to ${match.score[1]}, ${Math.ceil(match.timeLeft)} seconds left.`;
  if (line !== announced) {
    announced = line;
    status.textContent = line;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
