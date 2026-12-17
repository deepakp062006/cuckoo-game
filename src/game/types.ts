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

export interface MechanicalSwitch {
  id: string;
  label: string;
  shortDesc: string;
  kind: 'DYNAMO' | 'DAMPER' | 'BRAKE';
  x: number;
  y: number;
  radius: number;
  active: boolean;
  cooldown: number;
  maxCooldown: number;
  activeTimer: number;
  maxActiveDuration: number;
  hovered: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelConfig {
  id: 1 | 2;
  name: string;
  subtitle: string;
  description: string;
  tubeRadius: number;
  controlPoints: Vec2[];
  nodeStarts: Vec2[];
  tetherMaxDist: number;
  ionTargetCount: number;
  maxLostIons: number;
  spawnInterval: number;
  ionBaseSpeed: number;
  ionTypes: IonKind[];
  weights: Array<{
    label: string;
    anchorX: number;
    anchorY: number;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    frequency: number;
    phase: number;
    active: boolean;
  }>;
  switches: Array<{
    id: string;
    label: string;
    shortDesc: string;
    kind: 'DYNAMO' | 'DAMPER' | 'BRAKE';
    x: number;
    y: number;
    maxCooldown: number;
    maxActiveDuration: number;
  }>;
  tutorialHint: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelId: 1 | 2;
  levelName: string;
  levelSubtitle: string;
  score: number;
  bestScore: number;
  ionsGuided: number;
  ionTarget: number;
  ionsLost: number;
  maxLostIons: number;
  activeIonsCount: number;
  battery1: number;
  battery2: number;
  isDashing: boolean;
  dashBlockedMessage: string | null;
  selectedNodeIndex: number;
  nodesCount: number;
  activeFieldMode: FieldMode;
  loseReason: LoseReason;
  statusBanner: string;
  switches: Array<{
    id: string;
    label: string;
    shortDesc: string;
    kind: 'DYNAMO' | 'DAMPER' | 'BRAKE';
    active: boolean;
    cooldown: number;
    maxCooldown: number;
  }>;
  muted: boolean;
  combo: number;
}
