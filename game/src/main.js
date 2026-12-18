// Velvet Vault — game state and loop. Owns the thief, the shared
// detection meter, pebbles, objectives, and screen flow; guards.js
// thinks, render.js draws, input.js listens, audio.js hums.
import { BOUNDS, TUNING } from './config.js';
import { LEVELS } from './levels.js';
import { createGuards, createCameras, updateGuard, updateCamera, seesPlayer, alertGuards } from './guards.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { draw } from './render.js';
import { applyShot, stepAutopilot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 720;
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);

const state = {
  screen: 'start', levelIndex: 0, level: LEVELS[0],
  player: { x: 90, y: 600, angle: 0, sneaking: false, moving: false },
  guards: [], cameras: [], meter: 0, exposed: false, inShadow: false,
  hasArtifact: false, pebbles: TUNING.pebblesPerLevel, pebbleFx: [],
  time: 0, levelTime: 0, nearMisses: 0, caught: 0, pebblesThrown: 0,
  banner: null, muted: false, rating: { letter: 'C', score: 0 },
  clock: 0, shotFreeze: false, autopilot: false, autoIndex: 0,
  grace: 0, nearMissArmed: false, clearTimer: 0, stepAcc: 0, lockMsgAt: -9,
};

function setBanner(text, color = '#ffd94d', dur = 2.4) {
  state.banner = { text, color, until: state.clock + dur };
}

function loadLevel(i) {
  state.levelIndex = i;
  state.level = LEVELS[i];
  state.player = { x: LEVELS[i].spawn.x, y: LEVELS[i].spawn.y, angle: -Math.PI / 2, sneaking: false, moving: false };
  state.guards = createGuards(LEVELS[i]);
  state.cameras = createCameras(LEVELS[i]);
  state.meter = 0; state.exposed = false; state.hasArtifact = false;
  state.pebbles = TUNING.pebblesPerLevel;
  state.pebbleFx = []; state.levelTime = 0; state.grace = 0;
  state.nearMissArmed = false; state.autoIndex = 0;
}

function startRun() {
  state.time = 0; state.nearMisses = 0; state.caught = 0; state.pebblesThrown = 0;
  loadLevel(0);
  state.screen = 'play';
  setBanner('LEVEL 1 · GALLERY OF GLASS', '#ffd94d', 2.6);
}

function computeRating() {
  let score = 100
    - Math.max(0, (state.time - 170) / 6)
    - state.nearMisses * 5
    - state.caught * 22
    - state.pebblesThrown;
  score = Math.max(5, Math.min(100, Math.round(score)));
  const letter = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 50 ? 'B' : 'C';
  return { letter, score };
}

// Circle vs solid rects, resolved per axis so the thief slides along cover.
function movePlayer(dx, dy) {
  const p = state.player, r = TUNING.playerRadius;
  const collide = () => {
    for (const s of state.level.solids) {
      const cx = Math.max(s.x, Math.min(p.x, s.x + s.w));
      const cy = Math.max(s.y, Math.min(p.y, s.y + s.h));
      if (Math.hypot(p.x - cx, p.y - cy) < r) return true;
    }
    return false;
  };
  p.x += dx; if (collide()) p.x -= dx;
  p.y += dy; if (collide()) p.y -= dy;
  p.x = Math.max(BOUNDS.x0 + r, Math.min(BOUNDS.x1 - r, p.x));
  p.y = Math.max(BOUNDS.y0 + r, Math.min(BOUNDS.y1 - r, p.y));
}

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function trySteal() {
  const a = state.level.artifact;
  if (!state.hasArtifact && Math.hypot(state.player.x - a.x, state.player.y - a.y) < 64) {
    state.hasArtifact = true;
    audio.pickup();
    setBanner(`◆ ${a.label} SECURED — GET OUT!`, '#ffd94d', 2.6);
  }
}

function throwPebble(tx, ty) {
  const p = state.player;
  if (state.pebbles <= 0) { audio.denied(); setBanner('NO PEBBLES LEFT', '#ff8a7a', 1.4); return; }
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  const k = d > TUNING.pebbleRange ? TUNING.pebbleRange / d : 1;
  state.pebbles -= 1;
  state.pebblesThrown += 1;
  state.pebbleFx.push({
    kind: 'fly', t: 0, dur: 0.42,
    x0: p.x, y0: p.y, x1: p.x + dx * k, y1: p.y + dy * k,
  });
}

function update(dt) {
  // Pebble flights land even on overlay screens' edges; keep them simple.
  for (const fx of state.pebbleFx) fx.t += dt;
  for (const fx of state.pebbleFx.filter((f) => f.kind === 'fly' && f.t >= f.dur)) {
    fx.kind = 'ring'; fx.t = 0; fx.dur = 0.8; fx.x = fx.x1; fx.y = fx.y1;
    audio.pebble();
    if (alertGuards(state.guards, fx.x, fx.y) > 0) setBanner('♪ A guard heard that…', '#9db4d8', 1.4);
  }
  state.pebbleFx = state.pebbleFx.filter((f) => f.t < f.dur);

  if (state.screen === 'levelclear') {
    state.clearTimer -= dt;
    if (state.clearTimer <= 0) {
      loadLevel(state.levelIndex + 1);
      state.screen = 'play';
      setBanner(state.level.name.toUpperCase(), '#ffd94d', 2.6);
    }
    return;
  }
  if (state.screen !== 'play') return;

  state.time += dt;
  state.levelTime += dt;

  const mv = state.autopilot
    ? stepAutopilot(state)
    : { ...input.axis(), sneak: input.sneaking(), interact: false };
  if (mv.interact) trySteal();
  const p = state.player;
  p.sneaking = mv.sneak;
  p.moving = mv.moving;
  if (mv.moving) {
    p.angle = Math.atan2(mv.y, mv.x);
    const speed = mv.sneak ? TUNING.sneakSpeed : TUNING.walkSpeed;
    movePlayer(mv.x * speed * dt, mv.y * speed * dt);
    state.stepAcc += speed * dt;
    if (state.stepAcc > 52) { state.stepAcc = 0; audio.step(mv.sneak); }
  }
  state.inShadow = state.level.shadows.some((s) => inRect(p.x, p.y, s));

  for (const g of state.guards) updateGuard(g, dt, { meter: state.meter, player: p });
  for (const c of state.cameras) updateCamera(c, dt);

  // Detection: nearest watcher sets the fill rate.
  let nearest = Infinity, nearestRange = TUNING.guardRange;
  for (const g of state.guards) {
    const d = seesPlayer(g.x, g.y, g.angle, TUNING.guardRange, TUNING.guardHalfAngle, p, state.level.solids);
    g.seeing = d >= 0;
    if (g.seeing && d < nearest) { nearest = d; nearestRange = TUNING.guardRange; }
  }
  for (const c of state.cameras) {
    const d = seesPlayer(c.x, c.y, c.angle, TUNING.cameraRange, TUNING.cameraHalfAngle, p, state.level.solids);
    c.seeing = d >= 0;
    if (c.seeing && d < nearest) { nearest = d; nearestRange = TUNING.cameraRange; }
  }
  const wasExposed = state.exposed;
  state.exposed = nearest !== Infinity;
  if (state.exposed) {
    state.grace = 0.5;
    const prox = Math.max(0.45, Math.min(1.5, 1.55 - nearest / nearestRange));
    const rate = TUNING.detectFill * prox
      * (p.sneaking ? 0.45 : 1)
      * (p.moving ? 1 : 0.62)
      * (state.inShadow ? 0.4 : 1);
    const before = state.meter;
    state.meter = Math.min(1, state.meter + rate * dt);
    if (before < TUNING.suspiciousAt && state.meter >= TUNING.suspiciousAt) audio.suspicious();
    if (state.meter >= 0.6) state.nearMissArmed = true;
  } else if (state.grace > 0) {
    state.grace -= dt;
  } else {
    state.meter = Math.max(0, state.meter - TUNING.detectDecay * dt);
    if (state.nearMissArmed && state.meter < 0.25) {
      state.nearMissArmed = false;
      state.nearMisses += 1;
      setBanner('PHEW — THEY LOST YOU', '#39e6c3', 1.8);
    }
  }
  if (state.exposed && !wasExposed && state.meter > 0.3) {
    setBanner('⚠  SPOTTED — BREAK LINE OF SIGHT!', '#ffb042', 1.6);
  }

  if (state.meter >= 1) {
    state.caught += 1;
    state.screen = 'caught';
    audio.alarm();
    return;
  }

  if (inRect(p.x, p.y, state.level.exit)) {
    if (state.hasArtifact) {
      if (state.levelIndex >= LEVELS.length - 1) {
        state.rating = computeRating();
        state.screen = 'complete';
        audio.win();
      } else {
        state.screen = 'levelclear';
        state.clearTimer = state.autopilot ? 0.3 : 1.7;
        audio.levelClear();
      }
    } else if (state.clock - state.lockMsgAt > 2.5) {
      state.lockMsgAt = state.clock;
      audio.denied();
      setBanner(`EXIT LOCKED — STEAL THE ${state.level.artifact.label} FIRST`, '#ff8a7a', 2);
    }
  }
}

function handleKeys() {
  for (const k of input.takePressed()) {
    audio.unlock();
    if (k === 'm') { state.muted = audio.toggleMute(); continue; }
    if (state.screen === 'start' && (k === 'enter' || k === ' ')) startRun();
    else if (state.screen === 'complete' && (k === 'enter' || k === ' ')) startRun();
    else if (k === 'p' && (state.screen === 'play' || state.screen === 'pause')) {
      state.screen = state.screen === 'play' ? 'pause' : 'play';
    } else if (k === 'r' && ['play', 'pause', 'caught'].includes(state.screen)) {
      const keepTime = state.time;
      loadLevel(state.levelIndex);
      state.time = keepTime;
      state.screen = 'play';
      setBanner(`${state.level.name.toUpperCase()} — AGAIN, QUIETER`, '#9db4d8', 2);
    } else if (k === 'e' && state.screen === 'play') trySteal();
  }
  for (const c of input.takeClicks()) {
    audio.unlock();
    if (state.screen === 'play' && !state.autopilot) throwPebble(c.x, c.y);
    else if (state.screen === 'start') startRun();
  }
}

loadLevel(0);
if (params.get('shot')) applyShot(state, { loadLevel, startRun }, params.get('shot'));
if (params.get('auto')) { startRun(); state.autopilot = true; }
window.__game = state;
window.__api = { startRun, loadLevel, throwPebble, trySteal };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotFreeze) {
    state.clock += dt;
    handleKeys();
    update(dt);
  }
  draw(ctx, state, state.clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
