// Velvet Vault — shared constants: canvas size, palette, and stealth tuning.
// One place for every number the other modules agree on.
export const W = 1280;
export const H = 720;
export const BOUNDS = { x0: 24, y0: 70, x1: 1256, y1: 672 };

export const PALETTE = {
  bg: '#070d1d',
  floorA: '#101a30',
  floorB: '#0c1426',
  carpet: '#3d1f3a',
  carpetEdge: '#c9a24b',
  wall: '#2a3a5f',
  wallTop: '#3d5484',
  wallEdge: '#16233f',
  crate: '#6b4a2a',
  crateEdge: '#8a6338',
  pillar: '#33477a',
  caseGlass: 'rgba(120,200,230,0.16)',
  caseEdge: '#7fb6c9',
  plant: '#1d5c43',
  plantDark: '#123d2c',
  shadow: 'rgba(2,6,18,0.55)',
  lampGlow: 'rgba(255,190,90,0.20)',
  cone: '255,176,66',
  coneHot: '255,84,60',
  player: '#0b2b33',
  playerRim: '#39e6c3',
  guard: '#4a2c14',
  guardCap: '#ffb042',
  artifact: '#ffd94d',
  exit: '#3dff8e',
  text: '#eaf2ff',
  muted: '#9db4d8',
  panel: 'rgba(8,14,32,0.88)',
  gold: '#ffd94d',
  red: '#ff5454',
};

export const TUNING = {
  playerRadius: 13,
  walkSpeed: 196,
  sneakSpeed: 108,
  guardRadius: 14,
  guardRange: 248,
  guardHalfAngle: 0.56, // ~32 degrees
  cameraRange: 262,
  cameraHalfAngle: 0.42,
  detectFill: 0.55, // per second at mid range, upright, lit
  detectDecay: 0.26,
  suspiciousAt: 0.35, // guards who see you stop and stare
  pebblesPerLevel: 3,
  pebbleRange: 360,
  pebbleHearRadius: 310,
};
