import { LevelConfig, TubeSample, Vec2 } from './types';

export const CANVAS_W = 960;
export const CANVAS_H = 560;

export const LEVELS: Record<1 | 2, LevelConfig> = {
  1: {
    id: 1,
    name: "The Apprentice's Bench",
    subtitle: 'Level 1 · Two-Node Calibration',
    description:
      'Guide 8 drifting ions through the S-bend glass conduit. Position the two linked quadrupole nodes near curves and press Space to alternate Horizontal and Vertical magnetic focusing.',
    tubeRadius: 36,
    controlPoints: [
      { x: 110, y: 155 },
      { x: 245, y: 150 },
      { x: 375, y: 175 },
      { x: 445, y: 295 },
      { x: 530, y: 410 },
      { x: 690, y: 420 },
      { x: 835, y: 345 },
    ],
    nodeStarts: [
      { x: 355, y: 205 },
      { x: 565, y: 385 },
    ],
    tetherMaxDist: 380,
    ionTargetCount: 8,
    maxLostIons: 3,
    spawnInterval: 2.8,
    ionBaseSpeed: 88,
    ionTypes: ['amber', 'cobalt'],
    weights: [
      // Dormant attic side weights in Level 1 (no active unsynchronized obstacles)
      {
        label: 'Parked Weight',
        anchorX: 70,
        anchorY: 42,
        startX: 70,
        startY: 315,
        endX: 70,
        endY: 315,
        frequency: 0,
        phase: 0,
        active: false,
      },
    ],
    switches: [
      {
        id: 'dynamo-1',
        label: 'Dynamo Crank',
        shortDesc: '+28% Battery Charge',
        kind: 'DYNAMO',
        x: 165,
        y: 455,
        maxCooldown: 6,
        maxActiveDuration: 0.4,
      },
      {
        id: 'damper-1',
        label: 'Harmonic Damper',
        shortDesc: 'Calms Ion Drift (5s)',
        kind: 'DAMPER',
        x: 785,
        y: 148,
        maxCooldown: 8,
        maxActiveDuration: 5,
      },
    ],
    tutorialHint:
      'Tip: Use Arrow keys to position a node over a curve, press Space to alternate H/V focus, and Shift to dash.',
  },
  2: {
    id: 2,
    name: 'The Grand Cuckoo Tower',
    subtitle: 'Level 2 · Tri-Node & Unsynchronized Weights',
    description:
      'Guide 12 fast multi-spectrum ions through the serpentine conduit using three linked quadrupole nodes while dodging unsynchronized cuckoo weights and managing both batteries.',
    tubeRadius: 30,
    controlPoints: [
      { x: 105, y: 420 },
      { x: 185, y: 365 },
      { x: 225, y: 215 },
      { x: 335, y: 135 },
      { x: 470, y: 165 },
      { x: 540, y: 295 },
      { x: 615, y: 425 },
      { x: 745, y: 405 },
      { x: 815, y: 270 },
      { x: 855, y: 160 },
    ],
    nodeStarts: [
      { x: 245, y: 215 },
      { x: 505, y: 235 },
      { x: 735, y: 375 },
    ],
    tetherMaxDist: 330,
    ionTargetCount: 12,
    maxLostIons: 4,
    spawnInterval: 2.35,
    ionBaseSpeed: 108,
    ionTypes: ['amber', 'cobalt', 'crimson'],
    weights: [
      {
        label: 'Alpha Weight',
        anchorX: 338,
        anchorY: 28,
        startX: 338,
        startY: 96,
        endX: 338,
        endY: 325,
        frequency: 0.92,
        phase: 0.2,
        active: true,
      },
      {
        label: 'Beta Weight',
        anchorX: 552,
        anchorY: 28,
        startX: 552,
        startY: 112,
        endX: 552,
        endY: 382,
        frequency: 1.24,
        phase: 2.15,
        active: true,
      },
      {
        label: 'Gamma Weight',
        anchorX: 770,
        anchorY: 28,
        startX: 770,
        startY: 125,
        endX: 770,
        endY: 432,
        frequency: 1.07,
        phase: 4.1,
        active: true,
      },
    ],
    switches: [
      {
        id: 'dynamo-2',
        label: 'Dynamo Crank',
        shortDesc: '+32% Battery Charge',
        kind: 'DYNAMO',
        x: 130,
        y: 135,
        maxCooldown: 7,
        maxActiveDuration: 0.4,
      },
      {
        id: 'brake-2',
        label: 'Ratchet Brake',
        shortDesc: 'Slows Weights (4.5s)',
        kind: 'BRAKE',
        x: 430,
        y: 468,
        maxCooldown: 9,
        maxActiveDuration: 4.5,
      },
      {
        id: 'damper-2',
        label: 'Harmonic Damper',
        shortDesc: 'Calms Ion Drift (5s)',
        kind: 'DAMPER',
        x: 855,
        y: 465,
        maxCooldown: 8,
        maxActiveDuration: 5,
      },
    ],
    tutorialHint:
      'Tip: Click nodes or press 1/2/3 to switch. Click the Ratchet Brake switch when weights block a bend!',
  },
};

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildTubeSamples(controlPoints: Vec2[], stepsPerSeg = 26): TubeSample[] {
  const raw: Vec2[] = [];
  const n = controlPoints.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controlPoints[Math.max(0, i - 1)];
    const p1 = controlPoints[i];
    const p2 = controlPoints[i + 1];
    const p3 = controlPoints[Math.min(n - 1, i + 2)];
    const startStep = i === 0 ? 0 : 1;
    for (let s = startStep; s <= stepsPerSeg; s++) {
      raw.push(catmullRom(p0, p1, p2, p3, s / stepsPerSeg));
    }
  }

  const samples: TubeSample[] = [];
  let cumulativeS = 0;

  for (let i = 0; i < raw.length; i++) {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    if (i > 0) {
      cumulativeS += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    }
    samples.push({
      x: raw[i].x,
      y: raw[i].y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
      s: cumulativeS,
    });
  }

  return samples;
}
