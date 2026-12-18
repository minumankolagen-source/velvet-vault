// The three museum floors. Pure data: solids block movement and line of
// sight, shadow rects slow detection, lamps are light pools, guards walk
// waypoint loops, cameras sweep a fixed cone. Coordinates are canvas px.
const r = (x, y, w, h, kind) => ({ x, y, w, h, kind });

export const LEVELS = [
  {
    name: 'Level 1 · Gallery of Glass',
    brief: 'Two guards. Learn their cones, stay in shadow, take the Sun Idol.',
    spawn: { x: 90, y: 600 },
    artifact: { x: 1130, y: 150, label: 'SUN IDOL' },
    exit: { x: 1188, y: 548, w: 64, h: 104 },
    solids: [
      r(430, 70, 22, 290, 'wall'), r(430, 470, 330, 22, 'wall'), r(820, 250, 22, 300, 'wall'),
      r(180, 180, 150, 44, 'case'), r(180, 320, 150, 44, 'case'), r(560, 150, 150, 44, 'case'),
      r(1060, 380, 130, 44, 'case'),
      r(300, 520, 54, 54, 'crate'), r(640, 560, 54, 54, 'crate'), r(900, 140, 54, 54, 'crate'),
      r(1040, 470, 54, 54, 'crate'),
      r(250, 430, 34, 34, 'pillar'), r(700, 330, 34, 34, 'pillar'), r(1010, 240, 34, 34, 'pillar'),
      r(120, 120, 40, 40, 'plant'), r(1160, 300, 40, 40, 'plant'),
    ],
    shadows: [r(24, 548, 300, 124, 'shadow'), r(452, 362, 366, 106, 'shadow'), r(980, 70, 276, 108, 'shadow')],
    lamps: [{ x: 255, y: 262 }, { x: 635, y: 118 }, { x: 640, y: 630 }, { x: 1085, y: 320 }, { x: 130, y: 470 }],
    guards: [
      { path: [[500, 300], [760, 300]], speed: 62, pause: 1.2 },
      { path: [[980, 190], [980, 500]], speed: 58, pause: 1.4 },
    ],
    cameras: [],
  },
  {
    name: 'Level 2 · Hall of Echoes',
    brief: 'Four guards, crossing patrols. The Moon Key waits in the dark south hall.',
    spawn: { x: 80, y: 140 },
    artifact: { x: 640, y: 618, label: 'MOON KEY' },
    exit: { x: 28, y: 548, w: 64, h: 104 },
    solids: [
      r(300, 70, 22, 330, 'wall'), r(620, 220, 22, 330, 'wall'), r(940, 260, 22, 290, 'wall'),
      r(300, 520, 340, 22, 'wall'),
      r(420, 150, 140, 44, 'case'), r(740, 120, 140, 44, 'case'), r(1040, 300, 140, 44, 'case'),
      r(420, 340, 140, 44, 'case'),
      r(160, 300, 54, 54, 'crate'), r(760, 540, 54, 54, 'crate'), r(1080, 540, 54, 54, 'crate'),
      r(520, 596, 54, 54, 'crate'),
      r(470, 250, 34, 34, 'pillar'), r(800, 300, 34, 34, 'pillar'), r(180, 470, 34, 34, 'pillar'),
      r(1150, 120, 40, 40, 'plant'), r(130, 620, 40, 40, 'plant'),
    ],
    shadows: [r(24, 70, 276, 120, 'shadow'), r(642, 452, 298, 220, 'shadow'), r(962, 400, 294, 272, 'shadow')],
    lamps: [{ x: 160, y: 230 }, { x: 490, y: 100 }, { x: 810, y: 200 }, { x: 1100, y: 470 }, { x: 640, y: 566 }],
    guards: [
      { path: [[140, 250], [140, 520]], speed: 60, pause: 1.1 },
      { path: [[470, 470], [590, 470]], speed: 66, pause: 0.9 },
      { path: [[700, 180], [1120, 180]], speed: 64, pause: 1.2 },
      { path: [[1010, 620], [1180, 620]], speed: 58, pause: 1.3 },
    ],
    cameras: [],
  },
  {
    name: 'Level 3 · The Velvet Vault',
    brief: 'Five guards and two cameras guard the Velvet Crown. One clean run.',
    spawn: { x: 640, y: 578 },
    artifact: { x: 640, y: 150, label: 'VELVET CROWN' },
    exit: { x: 600, y: 616, w: 80, h: 56 },
    solids: [
      r(520, 90, 240, 20, 'wall'), r(520, 90, 20, 150, 'wall'), r(740, 90, 20, 150, 'wall'),
      r(300, 220, 22, 300, 'wall'), r(958, 220, 22, 300, 'wall'),
      r(300, 520, 240, 22, 'wall'), r(740, 520, 240, 22, 'wall'),
      r(140, 150, 150, 44, 'case'), r(990, 150, 150, 44, 'case'),
      r(140, 420, 150, 44, 'case'), r(990, 420, 150, 44, 'case'),
      r(420, 360, 54, 54, 'crate'), r(806, 360, 54, 54, 'crate'),
      r(200, 540, 54, 54, 'crate'), r(1026, 540, 54, 54, 'crate'),
      r(400, 140, 34, 34, 'pillar'), r(846, 140, 34, 34, 'pillar'), r(620, 360, 40, 40, 'pillar'),
      r(80, 300, 40, 40, 'plant'), r(1160, 300, 40, 40, 'plant'),
    ],
    shadows: [r(24, 540, 276, 132, 'shadow'), r(980, 540, 276, 132, 'shadow'), r(540, 110, 200, 128, 'shadow')],
    lamps: [{ x: 215, y: 250 }, { x: 1065, y: 250 }, { x: 640, y: 306 }, { x: 420, y: 622 }, { x: 860, y: 622 }],
    guards: [
      { path: [[360, 300], [360, 500]], speed: 62, pause: 1.0 },
      { path: [[920, 300], [920, 500]], speed: 62, pause: 1.0 },
      { path: [[470, 272], [810, 272]], speed: 70, pause: 0.8 },
      { path: [[140, 622], [420, 622]], speed: 60, pause: 1.2 },
      { path: [[860, 622], [1140, 622]], speed: 60, pause: 1.2 },
    ],
    cameras: [
      { x: 334, y: 232, base: 0.62, sweep: 0.72, speed: 0.55 },
      { x: 946, y: 232, base: Math.PI - 0.62, sweep: 0.72, speed: 0.55 },
    ],
  },
];
