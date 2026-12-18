// All drawing: the moonlit museum floor, lamp pools and shadow, vision
// cones that redden as detection rises, guards, the thief, HUD, and the
// briefing / pause / caught / mission-complete screens. Pure canvas,
// no image assets.
import { W, H, BOUNDS, PALETTE as P, TUNING } from './config.js';
import { mulberry32 } from './random.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function text(ctx, str, x, y, size, color = P.text, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = P.panel) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Static floor decoration, generated once per level from a fixed seed.
const decorCache = new Map();
function decor(levelIndex) {
  if (decorCache.has(levelIndex)) return decorCache.get(levelIndex);
  const rnd = mulberry32(1234 + levelIndex * 777);
  const motes = Array.from({ length: 90 }, () => ({
    x: BOUNDS.x0 + rnd() * (BOUNDS.x1 - BOUNDS.x0),
    y: BOUNDS.y0 + rnd() * (BOUNDS.y1 - BOUNDS.y0),
    r: 0.8 + rnd() * 1.8, p: rnd() * 6.28,
  }));
  decorCache.set(levelIndex, motes);
  return motes;
}

function drawFloor(ctx, state) {
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, W, H);
  const tile = 64;
  for (let y = BOUNDS.y0; y < BOUNDS.y1; y += tile) {
    for (let x = BOUNDS.x0; x < BOUNDS.x1; x += tile) {
      ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? P.floorA : P.floorB;
      ctx.fillRect(x, y, tile, tile);
    }
  }
  // Velvet carpet cross through the hall.
  ctx.fillStyle = P.carpet;
  ctx.fillRect(BOUNDS.x0, 338, BOUNDS.x1 - BOUNDS.x0, 64);
  ctx.fillRect(608, BOUNDS.y0, 64, BOUNDS.y1 - BOUNDS.y0);
  ctx.strokeStyle = P.carpetEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(BOUNDS.x0, 338, BOUNDS.x1 - BOUNDS.x0, 64);
  ctx.strokeRect(608, BOUNDS.y0, 64, BOUNDS.y1 - BOUNDS.y0);
  // Outer wall frame.
  ctx.strokeStyle = P.wallTop;
  ctx.lineWidth = 4;
  ctx.strokeRect(BOUNDS.x0 - 2, BOUNDS.y0 - 2, BOUNDS.x1 - BOUNDS.x0 + 4, BOUNDS.y1 - BOUNDS.y0 + 4);

  for (const s of state.level.shadows) {
    ctx.fillStyle = P.shadow;
    ctx.fillRect(s.x, s.y, s.w, s.h);
  }
  for (const lamp of state.level.lamps) {
    const g = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 150);
    g.addColorStop(0, P.lampGlow);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 150, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 8, 0, 6.29); ctx.stroke();
  }
}

function drawCone(ctx, x, y, angle, range, half, heat) {
  // heat 0..1: amber cone reddens as the shared detection meter rises.
  const mix = (a, b) => Math.round(a + (b - a) * heat);
  const rgb = `${mix(255, 255)},${mix(176, 84)},${mix(66, 60)}`;
  const g = ctx.createRadialGradient(x, y, 10, x, y, range);
  g.addColorStop(0, `rgba(${rgb},${0.34 + heat * 0.2})`);
  g.addColorStop(0.75, `rgba(${rgb},${0.16 + heat * 0.12})`);
  g.addColorStop(1, `rgba(${rgb},0.02)`);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, range, angle - half, angle + half);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},0.35)`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawSolid(ctx, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(s.x + 4, s.y + 6, s.w, s.h);
  if (s.kind === 'wall') {
    ctx.fillStyle = P.wall; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = P.wallTop; ctx.fillRect(s.x, s.y, s.w, Math.min(7, s.h));
    ctx.strokeStyle = P.wallEdge; ctx.lineWidth = 2; ctx.strokeRect(s.x, s.y, s.w, s.h);
  } else if (s.kind === 'crate') {
    ctx.fillStyle = P.crate; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = P.crateEdge; ctx.lineWidth = 3; ctx.strokeRect(s.x + 3, s.y + 3, s.w - 6, s.h - 6);
    ctx.beginPath();
    ctx.moveTo(s.x + 3, s.y + 3); ctx.lineTo(s.x + s.w - 3, s.y + s.h - 3);
    ctx.moveTo(s.x + s.w - 3, s.y + 3); ctx.lineTo(s.x + 3, s.y + s.h - 3);
    ctx.stroke();
  } else if (s.kind === 'pillar') {
    ctx.fillStyle = P.pillar; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = P.carpetEdge; ctx.lineWidth = 2; ctx.strokeRect(s.x + 3, s.y + 3, s.w - 6, s.h - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(s.x + s.w / 2, s.y + s.h / 2, s.w / 4, 0, 6.29); ctx.fill();
  } else if (s.kind === 'case') {
    ctx.fillStyle = '#1a2c4a'; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = P.caseGlass; ctx.fillRect(s.x + 4, s.y + 4, s.w - 8, s.h - 8);
    ctx.strokeStyle = P.caseEdge; ctx.lineWidth = 2; ctx.strokeRect(s.x, s.y, s.w, s.h);
    // Treasure silhouettes inside the glass.
    ctx.fillStyle = 'rgba(255,217,77,0.75)';
    const n = Math.max(2, Math.floor(s.w / 44));
    for (let i = 0; i < n; i++) {
      const cx = s.x + (s.w / (n + 1)) * (i + 1), cy = s.y + s.h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx - 7, cy);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.moveTo(s.x + 10, s.y + s.h - 5); ctx.lineTo(s.x + 44, s.y + 5);
    ctx.lineTo(s.x + 62, s.y + 5); ctx.lineTo(s.x + 28, s.y + s.h - 5);
    ctx.closePath(); ctx.fill();
  } else if (s.kind === 'plant') {
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath(); ctx.arc(s.x + s.w / 2, s.y + s.h / 2, s.w / 3, 0, 6.29); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      ctx.fillStyle = i % 2 ? P.plant : P.plantDark;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, 13, 7, a, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawExit(ctx, state, t) {
  const e = state.level.exit;
  const open = state.hasArtifact;
  const pulse = 0.55 + Math.sin(t * 3.2) * 0.25;
  const g = ctx.createRadialGradient(e.x + e.w / 2, e.y + e.h / 2, 6, e.x + e.w / 2, e.y + e.h / 2, 120);
  g.addColorStop(0, open ? `rgba(61,255,142,${0.30 * pulse + 0.12})` : 'rgba(61,255,142,0.07)');
  g.addColorStop(1, 'rgba(61,255,142,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(e.x + e.w / 2, e.y + e.h / 2, 120, 0, 6.29); ctx.fill();
  ctx.fillStyle = open ? '#0d3a24' : '#12261c';
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.strokeStyle = P.exit;
  ctx.lineWidth = open ? 3 : 1.6;
  ctx.strokeRect(e.x, e.y, e.w, e.h);
  ctx.beginPath();
  ctx.moveTo(e.x + e.w / 2, e.y + 4); ctx.lineTo(e.x + e.w / 2, e.y + e.h - 4);
  ctx.strokeStyle = 'rgba(61,255,142,0.5)';
  ctx.stroke();
  text(ctx, 'EXIT', e.x + e.w / 2, e.y + e.h / 2 - 12, 17, P.exit, 'center', 800);
  text(ctx, open ? '▼ GO ▼' : 'LOCKED', e.x + e.w / 2, e.y + e.h / 2 + 13, 12, open ? P.exit : P.muted, 'center', 700);
}

function drawArtifact(ctx, state, t) {
  if (state.hasArtifact) return;
  const a = state.level.artifact;
  const bob = Math.sin(t * 2.4) * 3;
  const g = ctx.createRadialGradient(a.x, a.y, 2, a.x, a.y, 74);
  g.addColorStop(0, 'rgba(255,217,77,0.38)');
  g.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(a.x, a.y, 74, 0, 6.29); ctx.fill();
  // Pedestal
  ctx.fillStyle = '#24365e';
  ctx.fillRect(a.x - 24, a.y + 14, 48, 18);
  ctx.fillStyle = P.carpetEdge;
  ctx.fillRect(a.x - 24, a.y + 14, 48, 4);
  // Gem
  ctx.save();
  ctx.translate(a.x, a.y - 6 + bob);
  ctx.rotate(Math.sin(t * 1.6) * 0.18);
  ctx.fillStyle = P.artifact;
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(14, -4); ctx.lineTo(0, 18); ctx.lineTo(-14, -4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(7, -4); ctx.lineTo(0, 6); ctx.lineTo(-7, -4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const a2 = t * 1.8 + i * 1.26;
    ctx.fillStyle = 'rgba(255,240,180,0.9)';
    ctx.beginPath();
    ctx.arc(a.x + Math.cos(a2) * 30, a.y - 6 + Math.sin(a2) * 18, 2, 0, 6.29);
    ctx.fill();
  }
  text(ctx, a.label, a.x, a.y + 46, 14, P.gold, 'center', 800);
  const d = Math.hypot(state.player.x - a.x, state.player.y - a.y);
  if (d < 64 && state.screen === 'play') {
    text(ctx, '[E] STEAL', a.x, a.y - 44, 15, '#ffffff', 'center', 800);
  }
}

function drawGuard(ctx, g, state, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 12, 15, 6, 0, 0, 6.29); ctx.fill();
  // Shoulders + body
  ctx.fillStyle = '#22355c';
  ctx.beginPath(); ctx.arc(g.x, g.y, TUNING.guardRadius, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#0e1a33'; ctx.lineWidth = 2.5; ctx.stroke();
  // Cap brim toward facing
  ctx.fillStyle = P.guardCap;
  ctx.beginPath();
  ctx.arc(g.x, g.y, 10, g.angle - 1.15, g.angle + 1.15);
  ctx.lineTo(g.x, g.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(g.x, g.y, 6.5, 0, 6.29); ctx.fill();
  // Flashlight
  const fx = g.x + Math.cos(g.angle) * 16, fy = g.y + Math.sin(g.angle) * 16;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, 6.29); ctx.fill();
  if (g.seeing || g.stare || g.investigate > 0) {
    const mark = g.investigate > 0 && !g.seeing ? '?' : (state.meter > 0.6 ? '!' : '?');
    const col = mark === '!' ? P.red : P.gold;
    const bob = Math.sin(t * 8) * 2;
    text(ctx, mark, g.x, g.y - 30 + bob, 24, col, 'center', 900);
  }
}

function drawCamera(ctx, c, t) {
  ctx.fillStyle = '#1b2a4a';
  ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, 6.29); ctx.fill();
  ctx.strokeStyle = P.caseEdge; ctx.lineWidth = 2; ctx.stroke();
  const lx = c.x + Math.cos(c.angle) * 9, ly = c.y + Math.sin(c.angle) * 9;
  ctx.fillStyle = c.seeing ? P.red : '#ff8a7a';
  ctx.beginPath(); ctx.arc(lx, ly, 4.6, 0, 6.29); ctx.fill();
  if (Math.sin(t * 4) > 0) {
    ctx.fillStyle = P.red;
    ctx.beginPath(); ctx.arc(c.x, c.y - 13, 3, 0, 6.29); ctx.fill();
  }
  text(ctx, 'CAM', c.x, c.y + 26, 10, P.muted, 'center', 700);
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const r = p.sneaking ? 11 : TUNING.playerRadius;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 11, r + 2, 6, 0, 0, 6.29); ctx.fill();
  if (p.sneaking) {
    ctx.strokeStyle = 'rgba(57,230,195,0.5)';
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, t * 1.5, t * 1.5 + 6.29); ctx.stroke();
    ctx.setLineDash([]);
  }
  const bob = p.moving ? Math.sin(t * (p.sneaking ? 7 : 11)) * 1.6 : 0;
  ctx.fillStyle = P.player;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, r, 0, 6.29); ctx.fill();
  // Teal rim light on the facing side + hood point
  ctx.strokeStyle = P.playerRim;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, r - 1.5, p.angle - 1.25, p.angle + 1.25); ctx.stroke();
  ctx.fillStyle = P.playerRim;
  const hx = p.x + Math.cos(p.angle) * (r + 5), hy = p.y + Math.sin(p.angle) * (r + 5) + bob * 0.4;
  ctx.beginPath(); ctx.arc(hx, hy, 3.2, 0, 6.29); ctx.fill();
  // Eyes
  ctx.fillStyle = '#d9fff4';
  for (const s of [-1, 1]) {
    const ex = p.x + Math.cos(p.angle + s * 0.42) * 6;
    const ey = p.y + Math.sin(p.angle + s * 0.42) * 6 + bob * 0.4;
    ctx.beginPath(); ctx.arc(ex, ey, 1.9, 0, 6.29); ctx.fill();
  }
  if (state.hasArtifact) {
    ctx.fillStyle = P.artifact;
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y - 16); ctx.lineTo(p.x + 18, p.y - 9);
    ctx.lineTo(p.x + 12, p.y - 2); ctx.lineTo(p.x + 6, p.y - 9);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, 'YOU', p.x, p.y - r - 13, 11, P.playerRim, 'center', 800);
}

function drawHud(ctx, state, t) {
  // Top bar
  ctx.fillStyle = 'rgba(6,10,24,0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = P.carpetEdge;
  ctx.fillRect(0, 56, W, 2);
  text(ctx, 'VELVET VAULT', 22, 20, 19, P.gold, 'left', 900);
  text(ctx, state.level.name, 22, 42, 14, P.muted, 'left', 600);

  // Detection meter, centre
  const mw = 300, mx = W / 2 - mw / 2;
  text(ctx, '👁 DETECTION', W / 2, 15, 13, state.exposed ? P.red : P.muted, 'center', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(mx, 26, mw, 16, 8); ctx.fill();
  const heat = state.meter;
  const col = heat < 0.35 ? '#3dff8e' : heat < 0.7 ? '#ffb042' : P.red;
  if (heat > 0.005) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(mx, 26, Math.max(16, mw * heat), 16, 8); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(mx, 26, mw, 16, 8); ctx.stroke();
  text(ctx, `${Math.round(heat * 100)}%`, W / 2, 34, 12, '#0a1020', 'center', 900);

  // Right cluster: timer, pebbles, artifact
  text(ctx, `⏱ ${fmtTime(state.time)}`, W - 22, 20, 19, P.text, 'right', 800);
  const peb = '●'.repeat(state.pebbles) + '○'.repeat(Math.max(0, TUNING.pebblesPerLevel - state.pebbles));
  text(ctx, `PEBBLES ${peb}`, W - 22, 42, 13, P.muted, 'right', 700);
  text(ctx, state.hasArtifact ? `◆ ${state.level.artifact.label} SECURED` : `◆ ${state.level.artifact.label}: NOT TAKEN`,
    W - 300, 42, 13, state.hasArtifact ? P.gold : P.muted, 'right', 700);

  // Objective pill
  const obj = state.hasArtifact
    ? 'OBJECTIVE: Reach the EXIT unseen'
    : `OBJECTIVE: Steal the ${state.level.artifact.label}, then escape`;
  ctx.font = `700 15px ${FONT}`;
  const ow = ctx.measureText(obj).width + 30;
  ctx.fillStyle = 'rgba(6,10,24,0.78)';
  ctx.beginPath(); ctx.roundRect(18, 66, ow, 30, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, obj, 33, 82, 15, P.text, 'left', 700);

  // Bottom bar
  ctx.fillStyle = 'rgba(6,10,24,0.92)';
  ctx.fillRect(0, H - 38, W, 38);
  ctx.fillStyle = P.carpetEdge;
  ctx.fillRect(0, H - 40, W, 2);
  text(ctx, 'WASD move · SHIFT sneak · CLICK throw pebble · E steal · P pause · R restart · M mute',
    22, H - 19, 14, P.muted, 'left', 600);
  const status = state.exposed ? '⚠ EXPOSED!' : state.inShadow ? 'HIDDEN IN SHADOW' : state.player.sneaking ? 'SNEAKING' : 'UNSEEN';
  const scol = state.exposed ? P.red : state.inShadow ? P.playerRim : P.muted;
  text(ctx, state.muted ? `${status} · MUTED` : status, W - 22, H - 19, 15, scol, 'right', 800);

  if (state.banner && t < state.banner.until) {
    ctx.font = `900 34px ${FONT}`;
    const bw = ctx.measureText(state.banner.text).width + 56;
    panel(ctx, W / 2 - bw / 2, 108, bw, 54, 'rgba(6,10,24,0.85)');
    text(ctx, state.banner.text, W / 2, 136, 34, state.banner.color ?? P.gold, 'center', 900);
  }
}

function drawStart(ctx, state, t) {
  ctx.fillStyle = 'rgba(3,6,16,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 84, 700, 552);
  text(ctx, 'VELVET VAULT', W / 2, 140, 58, P.gold, 'center', 900);
  text(ctx, 'One thief. Three floors. No witnesses.', W / 2, 182, 19, P.muted, 'center', 600);
  const lines = [
    ['◆  THE JOB', 'Steal each floor\'s treasure, then slip out the EXIT unseen.'],
    ['👁  VISION CONES', 'Amber cones are guard & camera sight. Fill the meter = caught.'],
    ['🌑  SHADOW & COVER', 'Dark floor and furniture break line of sight. Sneak to fade.'],
    ['●  PEBBLES', 'Click to throw one — guards turn toward the noise. 3 per floor.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 238 + i * 56;
    text(ctx, head, 350, y, 18, P.playerRim, 'left', 800);
    text(ctx, body, 350, y + 24, 16, P.text, 'left', 500);
  });
  text(ctx, 'WASD / Arrows — move        SHIFT — sneak (slow, harder to spot)', W / 2, 486, 16, P.muted, 'center', 600);
  text(ctx, 'Mouse click — throw pebble        E — steal        P — pause        R — restart', W / 2, 514, 16, P.muted, 'center', 600);
  if (Math.sin(t * 3.4) > -0.25) {
    text(ctx, 'PRESS ENTER TO BEGIN THE HEIST', W / 2, 578, 24, '#ffffff', 'center', 900);
  }
}

function drawOverlay(ctx, state, t) {
  if (state.screen === 'pause') {
    ctx.fillStyle = 'rgba(3,6,16,0.6)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 440, 250, 400, 220);
    text(ctx, 'PAUSED', W / 2, 310, 40, P.text, 'center', 900);
    text(ctx, 'P — resume · R — restart floor', W / 2, 362, 17, P.muted, 'center', 600);
    text(ctx, state.level.brief, W / 2, 402, 15, P.muted, 'center', 500);
  } else if (state.screen === 'caught') {
    ctx.fillStyle = 'rgba(40,4,8,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 390, 232, 500, 256, 'rgba(24,6,12,0.92)');
    text(ctx, '🚨 CAUGHT!', W / 2, 292, 46, P.red, 'center', 900);
    text(ctx, 'The alarm swallows the hall. The vault keeps its secret — this time.', W / 2, 340, 16, P.text, 'center', 500);
    text(ctx, `Times caught: ${state.caught} · Near misses: ${state.nearMisses}`, W / 2, 376, 16, P.muted, 'center', 600);
    if (Math.sin(t * 3.4) > -0.25) text(ctx, 'PRESS R TO TRY THE FLOOR AGAIN', W / 2, 434, 20, '#ffffff', 'center', 900);
  } else if (state.screen === 'levelclear') {
    panel(ctx, 390, 252, 500, 216);
    text(ctx, 'FLOOR CLEARED ✓', W / 2, 312, 38, P.exit, 'center', 900);
    text(ctx, `${state.level.artifact.label} secured in ${fmtTime(state.levelTime)}`, W / 2, 360, 18, P.text, 'center', 600);
    text(ctx, 'Next floor loading…', W / 2, 404, 16, P.muted, 'center', 600);
  } else if (state.screen === 'complete') {
    ctx.fillStyle = 'rgba(3,10,8,0.62)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 330, 96, 620, 528);
    text(ctx, 'MISSION COMPLETE', W / 2, 152, 44, P.exit, 'center', 900);
    text(ctx, 'The Velvet Crown vanishes into the night. No witness, no trace.', W / 2, 192, 16, P.muted, 'center', 500);
    text(ctx, `★ RATING  ${state.rating.letter} · ${state.rating.score}/100 ★`, W / 2, 248, 36, P.gold, 'center', 900);
    const rows = [
      ['Total time', fmtTime(state.time)],
      ['Near misses', String(state.nearMisses)],
      ['Times caught', String(state.caught)],
      ['Pebbles thrown', String(state.pebblesThrown)],
    ];
    rows.forEach(([k, v], i) => {
      const y = 308 + i * 40;
      text(ctx, k, 440, y, 18, P.muted, 'left', 600);
      text(ctx, v, 840, y, 18, P.text, 'right', 800);
    });
    text(ctx, '✓ SUN IDOL    ✓ MOON KEY    ✓ VELVET CROWN', W / 2, 496, 18, P.playerRim, 'center', 800);
    if (Math.sin(t * 3.4) > -0.25) text(ctx, 'PRESS ENTER TO PLAY AGAIN', W / 2, 562, 21, '#ffffff', 'center', 900);
  }
}

export function draw(ctx, state, t) {
  drawFloor(ctx, state);
  drawExit(ctx, state, t);
  const heat = state.meter;
  for (const g of state.guards) {
    drawCone(ctx, g.x, g.y, g.angle, TUNING.guardRange, TUNING.guardHalfAngle, g.seeing ? heat : heat * 0.35);
  }
  for (const c of state.cameras) {
    drawCone(ctx, c.x, c.y, c.angle, TUNING.cameraRange, TUNING.cameraHalfAngle, c.seeing ? heat : heat * 0.35);
  }
  for (const s of state.level.solids) drawSolid(ctx, s);
  drawArtifact(ctx, state, t);
  // Pebble flights and landing rings
  for (const fx of state.pebbleFx) {
    if (fx.kind === 'fly') {
      const k = fx.t / fx.dur;
      const x = fx.x0 + (fx.x1 - fx.x0) * k;
      const y = fx.y0 + (fx.y1 - fx.y0) * k - Math.sin(k * Math.PI) * 46;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(fx.x0 + (fx.x1 - fx.x0) * k, fx.y0 + (fx.y1 - fx.y0) * k, 6, 3, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#cfd8ea';
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.29); ctx.fill();
    } else {
      const k = fx.t / fx.dur;
      ctx.strokeStyle = `rgba(255,217,77,${0.8 * (1 - k)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(fx.x, fx.y, 8 + k * 44, 0, 6.29); ctx.stroke();
      text(ctx, '♪', fx.x, fx.y - 22 - k * 12, 18, P.gold, 'center', 800);
    }
  }
  for (const c of state.cameras) drawCamera(ctx, c, t);
  for (const g of state.guards) drawGuard(ctx, g, state, t);
  drawPlayer(ctx, state, t);
  // Dust motes drifting in the lamp light
  ctx.fillStyle = 'rgba(255,230,170,0.35)';
  for (const m of decor(state.levelIndex)) {
    const x = m.x + Math.sin(t * 0.24 + m.p) * 9;
    const y = m.y + Math.cos(t * 0.18 + m.p) * 7;
    ctx.beginPath(); ctx.arc(x, y, m.r, 0, 6.29); ctx.fill();
  }
  // Red edge vignette as detection climbs
  if (state.meter > 0.25 && state.screen === 'play') {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(255,40,40,0)');
    g.addColorStop(1, `rgba(255,40,40,${(state.meter - 0.25) * 0.42})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, state, t);
  if (state.screen === 'start') drawStart(ctx, state, t);
  else drawOverlay(ctx, state, t);
}
