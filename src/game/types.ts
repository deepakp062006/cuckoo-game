export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type FieldMode = 'HORIZONTAL' | 'VERTICAL';

export type IonKind = 'amber' | 'cobalt' | 'crimson';

export type LoseReason = 'ENERGY_DEPLETED' | 'IONS_LOST' | null;

export interface Vec2 {
  x: number;
  y: number;
}

export interface TubeSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit normal x
  ny: number; // unit normal y
  s: number;  // cumulative arc length
}

export interface QuadrupoleNode {
  id: number;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fieldRadius: number;
  fieldMode: FieldMode;
  fieldPulse: number; // 0..1 animation pulse on toggle
  hitFlash: number;   // 0..1 flash on collision
  dashing: boolean;
}

export interface Ion {
  id: number;
  kind: IonKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  glowColor: string;
  stability: number; // 0..100; 0 shatters
  age: number;
  oscPhase: number;
  oscFreq: number;
  oscAmp: number;
  speedMul: number;
  progress: number; // 0..1 along tube
  trail: Vec2[];
  focusedBoostTimer: number;
  lastFieldModeSeen: FieldMode | null;
  wallCooldown: number;
}

export interface CuckooWeight {
  id: number;
  label: string;
  anchorX: number;
  anchorY: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  width: number;
  height: number;
  frequency: number;
  phase: number;
  active: boolean;
  brakedTimer: number;
  hitFlash: number;
}
