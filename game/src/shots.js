// Screenshot staging (?shot=play|start|mid|end) and the deterministic
// autopilot used to playtest level 1 end to end. Staging poses the real
// game state — same renderer, same HUD — and freezes the simulation so
// frames are reproducible.
import { TUNING } from './config.js';

// A safe route through level 1: bottom corridor, up the east edge,
// steal the Sun Idol, back down to the exit.
const ROUTE = [
  { x: 150, y: 646 }, { x: 760, y: 646 }, { x: 1150, y: 646 },
  { x: 1224, y: 560 }, { x: 1224, y: 176 }, { x: 1152, y: 150 },
  { interact: true },
  { x: 1224, y: 300 }, { x: 1218, y: 600 },
];

export function stepAutopilot(state) {
  const wp = ROUTE[state.autoIndex];
  if (!wp) return { x: 0, y: 0, moving: false, sneak: true, interact: false, done: true };
  if (wp.interact) {
    state.autoIndex += 1;
    return { x: 0, y: 0, moving: false, sneak: true, interact: true, done: false };
  }
  const dx = wp.x - state.player.x, dy = wp.y - state.player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 12) {
    state.autoIndex += 1;
    return { x: 0, y: 0, moving: false, sneak: true, interact: false, done: false };
  }
  // Sneak the whole route: slower, but detection barely ticks.
  return { x: dx / dist, y: dy / dist, moving: true, sneak: true, interact: false, done: false };
}

function poseGuard(g, x, y, angle) {
  g.x = x; g.y = y; g.angle = angle; g.baseAngle = angle;
  g.wait = 99; g.investigate = 0;
}

export function applyShot(state, api, name) {
  state.shotFreeze = true;
  state.clock = 12.34;
  if (name === 'start') {
    api.loadLevel(0);
    state.screen = 'start';
  } else if (name === 'play') {
    // Cover: detection at 58%, just broken line of sight behind a pillar,
    // hidden in the shadow band while two cones sweep the gallery.
    api.loadLevel(0);
    state.screen = 'play';
    state.time = 47; state.levelTime = 47;
    state.meter = 0.58; state.exposed = false; state.inShadow = true;
    state.pebbles = 2; state.pebblesThrown = 1; state.nearMisses = 1;
    Object.assign(state.player, { x: 600, y: 402, angle: -0.5, sneaking: true, moving: false });
    poseGuard(state.guards[0], 762, 300, 2.72);
    state.guards[0].seeing = false;
    poseGuard(state.guards[1], 980, 336, Math.PI / 2);
    state.banner = { text: '⚠  BREAK LINE OF SIGHT!', color: '#ffb042', until: 99 };
  } else if (name === 'mid') {
    // Level 3: crown secured, cameras and guards converging on the vault.
    api.loadLevel(2);
    state.screen = 'play';
    state.time = 132; state.levelTime = 54;
    state.hasArtifact = true;
    state.meter = 0.24; state.exposed = false; state.inShadow = false;
    state.pebbles = 1; state.pebblesThrown = 3; state.nearMisses = 2;
    Object.assign(state.player, { x: 640, y: 472, angle: Math.PI / 2, sneaking: true, moving: true });
    poseGuard(state.guards[0], 360, 398, 0.42);
    poseGuard(state.guards[1], 920, 398, Math.PI - 0.42);
    poseGuard(state.guards[2], 640, 272, Math.PI / 2);
    poseGuard(state.guards[3], 280, 622, 0);
    poseGuard(state.guards[4], 1000, 622, Math.PI);
    state.cameras[0].angle = 0.85;
    state.cameras[1].angle = Math.PI - 0.85;
    state.banner = { text: '◆ VELVET CROWN SECURED — GET OUT!', color: '#ffd94d', until: 99 };
  } else if (name === 'end') {
    api.loadLevel(2);
    state.screen = 'complete';
    state.hasArtifact = true;
    state.time = 154; state.levelTime = 58;
    state.meter = 0; state.nearMisses = 3; state.caught = 0;
    state.pebbles = 2; state.pebblesThrown = 4;
    state.rating = { letter: 'S', score: 92 };
    Object.assign(state.player, { x: 640, y: 592, angle: Math.PI / 2, sneaking: false, moving: false });
    poseGuard(state.guards[2], 640, 272, -Math.PI / 2);
  }
  return TUNING; // keep tree-shakers honest; staging uses live tuning
}
