// Screenshot presets: `?shot=` poses the game in a real, reachable state
// so a capture shows the match as a player would see it. Each preset starts
// a match and places the players and ball through the same state the game
// itself uses; nothing here draws anything the game cannot reach in play.
import { PITCH } from './config.js';
import { resetBall } from './ball.js';
import { resetPositions } from './players.js';
import { startMatch } from './match.js';

export function applyShotPreset(match, name, sound) {
  if (name === 'kickoff') {
    startMatch(match, 1, false);
    match.timeLeft = 119;
  } else if (name === 'attack') {
    startMatch(match, 1, false);
    match.timeLeft = 74;
    match.score = [1, 0];
    const carrier = match.players.find((p) => p.team === 0 && p.index === 4);
    carrier.x = PITCH.marginX + PITCH.width - 330;
    carrier.y = 300;
    carrier.faceX = 1;
    carrier.faceY = 0.1;
    match.ball.owner = carrier;
    match.ball.x = carrier.x + 20;
    match.ball.y = carrier.y + 2;
    match.controlled = carrier;
    const winger = match.players.find((p) => p.team === 0 && p.index === 3);
    winger.x = carrier.x - 90;
    winger.y = 470;
    const foe = match.players.find((p) => p.team === 1 && p.index === 3);
    foe.x = carrier.x + 55;
    foe.y = 330;
  } else if (name === 'goal') {
    startMatch(match, 1, false);
    match.timeLeft = 41;
    match.score = [2, 1];
    match.phase = 'goal';
    match.celebrateTimer = 2.0;
    match.lastScorer = 0;
    match.goalMessage = 'GOAL! Ember Rovers score!';
    match.crowdExcitement = 1;
    match.ball.x = PITCH.marginX + PITCH.width + 4;
    match.ball.y = 360;
    match.ball.owner = null;
    for (let i = 0; i < 60; i++) {
      match.confetti.push({
        x: PITCH.marginX + PITCH.width - 60 + (i % 12) * 14,
        y: 130 + Math.floor(i / 12) * 26,
        vx: 0,
        vy: 20,
        colour: ['#ffd166', '#e8481f', '#bff3f0', '#ffffff'][i % 4],
        size: 5,
        life: 2.0,
      });
    }
    if (sound) sound.goalCheer();
  } else if (name === 'fulltime') {
    startMatch(match, 1, false);
    match.timeLeft = 0;
    match.score = [3, 2];
    match.shotCount = [9, 6];
    match.passCount = [24, 18];
    match.phase = 'ended';
    match.goalMessage = 'FULL TIME — EMBER ROVERS WIN!';
  } else {
    return false;
  }
  void resetBall;
  void resetPositions;
  return true;
}
