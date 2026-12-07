// Ember Rovers vs Tide United: shared constants for the pitch, the teams
// and the match rules. Nothing here loads from the network; every value is
// a plain number or string so the other modules can stay small and clear.
export const PITCH = {
  width: 1050,
  height: 680,
  marginX: 115,
  marginY: 20,
  goalWidth: 170,
  goalDepth: 34,
  centreRadius: 92,
  boxWidth: 168,
  boxHeight: 330,
  sixYardWidth: 62,
  sixYardHeight: 190,
  penaltySpot: 118,
};

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const TEAM_DEFS = [
  {
    id: 0,
    name: 'Ember Rovers',
    short: 'EMB',
    shirt: '#e8481f',
    trim: '#ffd166',
    shorts: '#3a2a24',
    attackX: 1,
    home: true,
  },
  {
    id: 1,
    name: 'Tide United',
    short: 'TID',
    shirt: '#0e7c86',
    trim: '#bff3f0',
    shorts: '#12333a',
    attackX: -1,
    home: false,
  },
];

// Formation spots as fractions of the pitch, from each team's own goal
// towards the goal it attacks. Index 0 is the goalkeeper.
export const FORMATIONS = [
  [
    [0.06, 0.5],
    [0.28, 0.24],
    [0.28, 0.76],
    [0.52, 0.38],
    [0.52, 0.62],
  ],
  [
    [0.94, 0.5],
    [0.72, 0.24],
    [0.72, 0.76],
    [0.48, 0.38],
    [0.48, 0.62],
  ],
];

export const PLAYER_NAMES = [
  ['Rani', 'Bima', 'Sari', 'Danu', 'Lala'],
  ['Omar', 'Ika', 'Yusuf', 'Tara', 'Eko'],
];

export const MATCH_LENGTHS = [60, 120, 180];

export const TUNING = {
  playerRadius: 15,
  ballRadius: 9,
  walkSpeed: 235,
  sprintSpeed: 330,
  aiSpeed: 218,
  keeperSpeed: 265,
  ballFriction: 0.62,
  passSpeed: 520,
  shotSpeed: 760,
  tackleRadius: 30,
  controlRadius: 26,
  staminaDrain: 26,
  staminaRegen: 15,
  goalCelebrateSeconds: 2.6,
  kickoffPauseSeconds: 0.9,
};
