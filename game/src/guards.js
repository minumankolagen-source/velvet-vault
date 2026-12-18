// Guard and camera brains: waypoint patrols, paused sweeps, pebble
// investigation, suspicious staring, and vision-cone line of sight.
// Detection itself (the shared meter) lives in main.js.
import { TUNING } from './config.js';

export const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

// Does segment (x1,y1)-(x2,y2) cross rect r? Slab test.
function segHitsRect(x1, y1, x2, y2, r) {
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = 0, t1 = 1;
  const slabs = [
    [-dx, x1 - r.x], [dx, r.x + r.w - x1],
    [-dy, y1 - r.y], [dy, r.y + r.h - y1],
  ];
  for (const [p, q] of slabs) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 < t1 && t1 > 0.02 && t0 < 0.98;
}

export function lineOfSight(x1, y1, x2, y2, solids) {
  for (const s of solids) {
    if (segHitsRect(x1, y1, x2, y2, s)) return false;
  }
  return true;
}

// Can a watcher at (x,y) facing `angle` see the player? Returns the
// distance when seen, or -1. Range shrinks a little for a sneaking player.
export function seesPlayer(x, y, angle, range, halfAngle, player, solids) {
  const dx = player.x - x, dy = player.y - y;
  const dist = Math.hypot(dx, dy);
  const reach = player.sneaking ? range * 0.86 : range;
  if (dist > reach) return -1;
  if (dist > 30 && Math.abs(angleDiff(Math.atan2(dy, dx), angle)) > halfAngle) return -1;
  if (!lineOfSight(x, y, player.x, player.y, solids)) return -1;
  return dist;
}

export function createGuards(level) {
  return level.guards.map((g) => {
    const [x, y] = g.path[0];
    const [nx, ny] = g.path[1] ?? g.path[0];
    return {
      x, y, path: g.path, speed: g.speed, pause: g.pause,
      target: 1 % g.path.length, wait: 0, phase: Math.random() * 6,
      angle: Math.atan2(ny - y, nx - x), baseAngle: Math.atan2(ny - y, nx - x),
      investigate: 0, ix: 0, iy: 0, seeing: false, stare: false,
    };
  });
}

export function createCameras(level) {
  return level.cameras.map((c, i) => ({ ...c, angle: c.base, phase: i * 2.1, seeing: false }));
}

// Advance one guard. `ctx` carries the shared detection meter so a guard
// who spots you at high suspicion stops and stares instead of walking on.
export function updateGuard(g, dt, ctx) {
  g.phase += dt;
  if (g.investigate > 0) {
    g.investigate -= dt;
    const want = Math.atan2(g.iy - g.y, g.ix - g.x);
    g.angle += angleDiff(want, g.angle) * Math.min(1, dt * 6);
    return;
  }
  if (g.seeing && ctx.meter > TUNING.suspiciousAt) {
    g.stare = true;
    const want = Math.atan2(ctx.player.y - g.y, ctx.player.x - g.x);
    g.angle += angleDiff(want, g.angle) * Math.min(1, dt * 5);
    return;
  }
  g.stare = false;
  if (g.wait > 0) {
    g.wait -= dt;
    g.angle = g.baseAngle + Math.sin(g.phase * 1.5) * 0.46; // sweep while paused
    return;
  }
  const [tx, ty] = g.path[g.target];
  const dx = tx - g.x, dy = ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    g.target = (g.target + 1) % g.path.length;
    g.wait = g.pause;
    const [nx, ny] = g.path[g.target];
    g.baseAngle = Math.atan2(ny - g.y, nx - g.x);
    return;
  }
  g.baseAngle = Math.atan2(dy, dx);
  g.angle += angleDiff(g.baseAngle, g.angle) * Math.min(1, dt * 7);
  const step = Math.min(dist, g.speed * dt);
  g.x += (dx / dist) * step;
  g.y += (dy / dist) * step;
}

export function updateCamera(c, dt) {
  c.phase += dt * c.speed;
  c.angle = c.base + Math.sin(c.phase) * c.sweep;
}

// A landed pebble: nearby guards turn to look at the noise.
export function alertGuards(guards, x, y) {
  let heard = 0;
  for (const g of guards) {
    if (Math.hypot(g.x - x, g.y - y) < TUNING.pebbleHearRadius) {
      g.investigate = 1.7; g.ix = x; g.iy = y; heard += 1;
    }
  }
  return heard;
}
