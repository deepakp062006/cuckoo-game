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
