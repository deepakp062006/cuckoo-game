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
