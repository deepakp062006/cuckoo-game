import { LevelConfig, TubeSample, Vec2 } from './types';

export const CANVAS_W = 960;
export const CANVAS_H = 560;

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
