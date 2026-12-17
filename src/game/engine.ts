import { audioEngine } from './audio';
import { buildTubeSamples, CANVAS_H, CANVAS_W, LEVELS } from './levels';
import {
  CuckooWeight,
  FieldMode,
  FloatingCallout,
  GamePhase,
  HudSnapshot,
  Ion,
  IonKind,
  LevelConfig,
  LoseReason,
  MechanicalSwitch,
  Particle,
  QuadrupoleNode,
  TubeSample,
} from './types';

const BEST_SCORE_KEY = 'cuckoo_quadrupole_best_score_v1';

const ION_SPECS: Record<
  IonKind,
  { color: string; glow: string; speedMul: number; oscFreq: number; oscAmp: number }
> = {
  amber: {
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.55)',
    speedMul: 1.0,
    oscFreq: 2.3,
    oscAmp: 22,
  },
  cobalt: {
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.58)',
    speedMul: 1.14,
    oscFreq: 3.1,
    oscAmp: 28,
  },
  crimson: {
    color: '#FB7185',
    glow: 'rgba(251, 113, 133, 0.58)',
    speedMul: 1.24,
    oscFreq: 2.8,
    oscAmp: 34,
  },
};

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  shift: boolean;
}

export class GameEngine {
  public phase: GamePhase = 'TITLE_MENU';
  public levelId: 1 | 2 = 1;
  public config: LevelConfig = LEVELS[1];
  public tubeSamples: TubeSample[] = [];
  public totalTubeLength = 1;

  public nodes: QuadrupoleNode[] = [];
  public selectedNodeIndex = 0;

  public ions: Ion[] = [];
  public weights: CuckooWeight[] = [];
  public switches: MechanicalSwitch[] = [];
  public particles: Particle[] = [];
  public callouts: FloatingCallout[] = [];

  public score = 0;
  public bestScore = 0;
  public ionsGuided = 0;
  public ionsLost = 0;
  public combo = 0;
  public battery1 = 100;
  public battery2 = 100;
  public isDashing = false;
  public dashBlockedTimer = 0;
  public dashBlockedMessage: string | null = null;
  public loseReason: LoseReason = null;
  public statusBanner = '';

  public time = 0;
  public spawnTimer = 0;
  public tickAccumulator = 0;
  public screenShake = 0;
  public ionSeq = 1;
  public zeroEnergyTimer = 0;
  public pointerX = -999;
  public pointerY = -999;

  public input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    shift: false,
  };

  private onHudChange?: (snapshot: HudSnapshot) => void;
  private hudEmitAccum = 0;

  constructor(onHudChange?: (snapshot: HudSnapshot) => void) {
    this.onHudChange = onHudChange;
    if (typeof window !== 'undefined') {
      const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
      if (!Number.isNaN(saved)) this.bestScore = saved;
    }
    this.loadLevel(1, 'TITLE_MENU');
  }

  public setHudListener(listener?: (snapshot: HudSnapshot) => void): void {
    this.onHudChange = listener;
  }

  public loadLevel(levelId: 1 | 2, targetPhase: GamePhase = 'PLAYING'): void {
    this.levelId = levelId;
    this.config = LEVELS[levelId];
    this.tubeSamples = buildTubeSamples(this.config.controlPoints);
    this.totalTubeLength =
      this.tubeSamples[this.tubeSamples.length - 1]?.s || 1;

    this.nodes = this.config.nodeStarts.map((pt, idx) => ({
      id: idx + 1,
      label: `Node ${idx + 1}`,
      x: pt.x,
      y: pt.y,
      vx: 0,
      vy: 0,
      radius: 26,
      fieldRadius: levelId === 1 ? 132 : 122,
      fieldMode: idx % 2 === 0 ? 'HORIZONTAL' : 'VERTICAL',
      fieldPulse: 0,
      hitFlash: 0,
      dashing: false,
    }));

    this.selectedNodeIndex = 0;
    this.ions = [];
    this.particles = [];
    this.callouts = [];

    this.weights = this.config.weights.map((w, idx) => ({
      id: idx + 1,
      label: w.label,
      anchorX: w.anchorX,
      anchorY: w.anchorY,
      startX: w.startX,
      startY: w.startY,
      endX: w.endX,
      endY: w.endY,
      x: w.startX,
      y: w.startY,
      prevX: w.startX,
      prevY: w.startY,
      width: 24,
      height: 44,
      frequency: w.frequency,
      phase: w.phase,
      active: w.active,
      brakedTimer: 0,
      hitFlash: 0,
    }));

    this.switches = this.config.switches.map((sw) => ({
      id: sw.id,
      label: sw.label,
      shortDesc: sw.shortDesc,
      kind: sw.kind,
      x: sw.x,
      y: sw.y,
      radius: 22,
      active: false,
      cooldown: 0,
      maxCooldown: sw.maxCooldown,
      activeTimer: 0,
      maxActiveDuration: sw.maxActiveDuration,
      hovered: false,
    }));

    this.score = 0;
    this.ionsGuided = 0;
    this.ionsLost = 0;
    this.combo = 0;
    this.battery1 = 100;
    this.battery2 = 100;
    this.isDashing = false;
    this.dashBlockedTimer = 0;
    this.dashBlockedMessage = null;
    this.loseReason = null;
    this.statusBanner = this.config.tutorialHint;
    this.spawnTimer = 0.6;
    this.zeroEnergyTimer = 0;
    this.screenShake = 0;
    this.phase = targetPhase;

    if (targetPhase === 'PLAYING') {
      this.spawnIon();
    }

    this.emitHud(true);
  }

  public startGame(levelId?: 1 | 2): void {
    audioEngine.unlock();
    this.loadLevel(levelId ?? this.levelId, 'PLAYING');
  }

  public restartLevel(): void {
    audioEngine.unlock();
    this.loadLevel(this.levelId, 'PLAYING');
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.statusBanner = 'Clockwork paused. Press P or Resume to continue.';
      this.emitHud(true);
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.statusBanner = this.config.tutorialHint;
      this.emitHud(true);
    }
  }

  public toggleMute(): void {
    audioEngine.setMuted(!audioEngine.isMuted());
    this.emitHud(true);
  }

  public selectNode(index: number): void {
    if (index >= 0 && index < this.nodes.length && index !== this.selectedNodeIndex) {
      this.selectedNodeIndex = index;
      const node = this.nodes[index];
      node.fieldPulse = 0.7;
      audioEngine.playNodeSelect();
      this.addCallout(node.x, node.y - 34, `${node.label} Active`, '#FDE68A');
      this.emitHud(true);
    }
  }

  public cycleNode(): void {
    const next = (this.selectedNodeIndex + 1) % this.nodes.length;
    this.selectNode(next);
  }

  public alternateField(nodeIndex?: number): void {
    if (this.phase !== 'PLAYING') return;
    audioEngine.unlock();
    const targetIdx = nodeIndex ?? this.selectedNodeIndex;
    const node = this.nodes[targetIdx];
    if (!node) return;

    node.fieldMode = node.fieldMode === 'HORIZONTAL' ? 'VERTICAL' : 'HORIZONTAL';
    node.fieldPulse = 1;
    audioEngine.playFieldToggle(node.fieldMode);

    const modeLabel = node.fieldMode === 'HORIZONTAL' ? 'H-FOCUS' : 'V-FOCUS';
    const modeColor = node.fieldMode === 'HORIZONTAL' ? '#38BDF8' : '#34D399';
    this.addCallout(node.x, node.y - 36, modeLabel, modeColor);

    // Alternating-Gradient Resonance Bonus: stabilizing ions currently inside this node's field!
    let stabilizedCount = 0;
    for (const ion of this.ions) {
      const dist = Math.hypot(ion.x - node.x, ion.y - node.y);
      if (dist <= node.fieldRadius) {
        if (ion.lastFieldModeSeen && ion.lastFieldModeSeen !== node.fieldMode) {
          ion.stability = Math.min(100, ion.stability + 26);
          ion.focusedBoostTimer = 0.85;
          // Dampen perpendicular jitter sharply
          ion.oscAmp = Math.max(10, ion.oscAmp * 0.82);
          stabilizedCount++;
        }
        ion.lastFieldModeSeen = node.fieldMode;
      }
    }

    if (stabilizedCount > 0) {
      const bonus = stabilizedCount * 25;
      this.score += bonus;
      this.saveBestScore();
      this.addCallout(node.x, node.y - 54, `Harmonic Lock +${bonus}`, '#FBBF24');
      this.statusBanner = `Alternating focus locked ${stabilizedCount} ion${stabilizedCount > 1 ? 's' : ''} onto center beam!`;
    } else {
      this.statusBanner = `${node.label} switched to ${node.fieldMode === 'HORIZONTAL' ? 'Horizontal' : 'Vertical'} Focusing.`;
    }

    this.spawnBurst(node.x, node.y, modeColor, 10, 85);
    this.emitHud(true);
  }

  public triggerSwitch(switchId: string): boolean {
    if (this.phase !== 'PLAYING') return false;
    audioEngine.unlock();
    const sw = this.switches.find((s) => s.id === switchId);
    if (!sw || sw.cooldown > 0) return false;

    sw.cooldown = sw.maxCooldown;
    sw.active = true;
    sw.activeTimer = sw.maxActiveDuration;
    audioEngine.playSwitchClick();
    this.spawnBurst(sw.x, sw.y, '#FBBF24', 14, 105);

    if (sw.kind === 'DYNAMO') {
      const gain = this.levelId === 1 ? 28 : 32;
      this.rechargeBatteries(gain);
      this.addCallout(sw.x, sw.y - 30, `+${gain}% Battery`, '#34D399');
      this.statusBanner = 'Dynamo Crank wound: dual batteries recharged!';
    } else if (sw.kind === 'DAMPER') {
      this.addCallout(sw.x, sw.y - 30, 'Drift Damped!', '#38BDF8');
      this.statusBanner = 'Harmonic Damper engaged: ion oscillation calmed for 5s.';
    } else if (sw.kind === 'BRAKE') {
      for (const w of this.weights) {
        if (w.active) w.brakedTimer = sw.maxActiveDuration;
      }
      this.addCallout(sw.x, sw.y - 30, 'Weights Braked!', '#F59E0B');
      this.statusBanner = 'Ratchet Brake engaged: cuckoo weights slowed for 4.5s.';
    }

    this.emitHud(true);
    return true;
  }

  public handleCanvasClick(canvasX: number, canvasY: number): void {
    audioEngine.unlock();
    if (this.phase !== 'PLAYING') return;

    // 1. Check mechanical switches first
    for (const sw of this.switches) {
      if (Math.hypot(canvasX - sw.x, canvasY - sw.y) <= sw.radius + 10) {
        this.triggerSwitch(sw.id);
        return;
      }
    }

    // 2. Check quadrupole nodes: clicking selected node alternates its field; clicking another node selects it
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      if (Math.hypot(canvasX - node.x, canvasY - node.y) <= node.radius + 14) {
        if (i === this.selectedNodeIndex) {
          this.alternateField(i);
        } else {
          this.selectNode(i);
        }
        return;
      }
    }
  }

  public handlePointerMove(canvasX: number, canvasY: number): void {
    this.pointerX = canvasX;
    this.pointerY = canvasY;
    for (const sw of this.switches) {
      sw.hovered = Math.hypot(canvasX - sw.x, canvasY - sw.y) <= sw.radius + 10;
    }
  }

  public step(dtRaw: number): void {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    this.time += dt;

    if (this.phase !== 'PLAYING') {
      return;
    }

    // Clock escapement tick every 0.85s
    this.tickAccumulator += dt;
    if (this.tickAccumulator >= 0.85) {
      this.tickAccumulator -= 0.85;
      audioEngine.playClockTick();
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 28);
    }

    if (this.dashBlockedTimer > 0) {
      this.dashBlockedTimer = Math.max(0, this.dashBlockedTimer - dt);
      if (this.dashBlockedTimer === 0) {
        this.dashBlockedMessage = null;
      }
    }

    // Update switches
    for (const sw of this.switches) {
      if (sw.cooldown > 0) sw.cooldown = Math.max(0, sw.cooldown - dt);
      if (sw.activeTimer > 0) {
        sw.activeTimer = Math.max(0, sw.activeTimer - dt);
        if (sw.activeTimer === 0) sw.active = false;
      }
    }

    this.updateNodes(dt);
    this.updateWeights(dt);
    this.updateBattery(dt);
    this.updateIons(dt);
    this.updateParticlesAndCallouts(dt);

    // Spawn ions
    this.spawnTimer -= dt;
    const remainingNeeded = this.config.ionTargetCount - this.ionsGuided;
    if (this.spawnTimer <= 0 && this.ions.length < Math.min(4, remainingNeeded + 1)) {
      this.spawnIon();
      this.spawnTimer = this.config.spawnInterval;
    }

    // Win / Lose checks
    if (this.ionsGuided >= this.config.ionTargetCount) {
      this.phase = 'VICTORY';
      const energyBonus = Math.round((this.battery1 + this.battery2) * 3);
      this.score += energyBonus;
      this.saveBestScore();
      this.statusBanner = `Level Complete! Energy reserve bonus +${energyBonus} pts.`;
      audioEngine.playVictoryCuckoo();
      this.emitHud(true);
      return;
    }

    if (this.ionsLost >= this.config.maxLostIons) {
      this.triggerGameOver('IONS_LOST', 'Too many ions shattered against the winding tube.');
      return;
    }

    if (this.battery1 <= 0.2 && this.battery2 <= 0.2) {
      this.zeroEnergyTimer += dt;
      if (this.zeroEnergyTimer >= 0.45) {
        this.triggerGameOver('ENERGY_DEPLETED', 'Both batteries completely depleted—magnetic containment collapsed.');
        return;
      }
    } else {
      this.zeroEnergyTimer = 0;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private triggerGameOver(reason: LoseReason, message: string): void {
    this.phase = 'GAME_OVER';
    this.loseReason = reason;
    this.statusBanner = message;
    audioEngine.playGameOver();
    this.emitHud(true);
  }

  private updateNodes(dt: number): void {
    const activeNode = this.nodes[this.selectedNodeIndex];
    if (!activeNode) return;

    let moveX = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    let moveY = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
    const hasMoveInput = moveX !== 0 || moveY !== 0;

    if (hasMoveInput) {
      const len = Math.hypot(moveX, moveY) || 1;
      moveX /= len;
      moveY /= len;
    }

    const totalEnergy = this.battery1 + this.battery2;
    const wantsDash = this.input.shift && hasMoveInput;

    if (wantsDash) {
      // Prevent dash when insufficient energy (< 8% total)
      if (totalEnergy < 8) {
        if (this.isDashing || this.dashBlockedTimer <= 0) {
          this.dashBlockedMessage = 'Insufficient energy to dash!';
          this.dashBlockedTimer = 1.1;
          this.addCallout(activeNode.x, activeNode.y - 38, 'LOW BATTERY!', '#FB7185');
          audioEngine.playLowBatteryWarning();
        }
        this.isDashing = false;
      } else {
        if (!this.isDashing) {
          audioEngine.playDash();
        }
        this.isDashing = true;
      }
    } else {
      this.isDashing = false;
    }

    const baseSpeed = this.levelId === 1 ? 235 : 265;
    const dashMul = this.isDashing ? 2.15 : 1.0;

    if (hasMoveInput) {
      activeNode.vx = moveX * baseSpeed * dashMul;
      activeNode.vy = moveY * baseSpeed * dashMul;
    } else {
      activeNode.vx *= Math.pow(0.001, dt);
      activeNode.vy *= Math.pow(0.001, dt);
    }

    activeNode.dashing = this.isDashing;
    activeNode.x += activeNode.vx * dt;
    activeNode.y += activeNode.vy * dt;

    if (this.isDashing && Math.random() < 0.65) {
      this.particles.push({
        x: activeNode.x - moveX * 14 + (Math.random() - 0.5) * 10,
        y: activeNode.y - moveY * 14 + (Math.random() - 0.5) * 10,
        vx: -moveX * 55 + (Math.random() - 0.5) * 30,
        vy: -moveY * 55 + (Math.random() - 0.5) * 30,
        life: 0.28,
        maxLife: 0.28,
        size: 3.5,
        color: '#FBBF24',
      });
    }

    // Clamp nodes inside attic arena & decay visual timers
    for (const node of this.nodes) {
      node.x = Math.max(48, Math.min(CANVAS_W - 48, node.x));
      node.y = Math.max(54, Math.min(CANVAS_H - 44, node.y));
      if (node !== activeNode) {
        node.dashing = false;
        node.vx *= Math.pow(0.002, dt);
        node.vy *= Math.pow(0.002, dt);
      }
      if (node.fieldPulse > 0) node.fieldPulse = Math.max(0, node.fieldPulse - dt * 2.4);
      if (node.hitFlash > 0) node.hitFlash = Math.max(0, node.hitFlash - dt * 3.0);
    }

    // Linked tether constraint: pulling one node pulls connected neighbors when stretched beyond tetherMaxDist
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.nodes[i];
        const b = this.nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > this.config.tetherMaxDist) {
          const excess = dist - this.config.tetherMaxDist;
          const nx = dx / dist;
          const ny = dy / dist;
          if (i === this.selectedNodeIndex) {
            b.x -= nx * excess;
            b.y -= ny * excess;
          } else if (i + 1 === this.selectedNodeIndex) {
            a.x += nx * excess;
            a.y += ny * excess;
          } else {
            a.x += nx * excess * 0.5;
            a.y += ny * excess * 0.5;
            b.x -= nx * excess * 0.5;
            b.y -= ny * excess * 0.5;
          }
        }
      }
    }
  }

  private updateBattery(dt: number): void {
    if (this.isDashing) {
      // Drain active battery during high-speed dash
      const drainRate = this.levelId === 1 ? 30 : 35; // % per second
      this.drainBatteries(drainRate * dt);
    } else {
      // Passive clockwork dynamo recharge (slower in Level 2 so energy management matters)
      const isMoving =
        this.input.up || this.input.down || this.input.left || this.input.right;
      const rechargeRate = this.levelId === 1 ? (isMoving ? 6.5 : 10.5) : isMoving ? 4.5 : 7.5;
      this.rechargeBatteries(rechargeRate * dt);
    }

    if (this.battery1 + this.battery2 < 35) {
      audioEngine.playLowBatteryWarning();
    }
  }

  private drainBatteries(amount: number): void {
    let rem = amount;
    if (this.battery1 > 0) {
      const take1 = Math.min(this.battery1, rem);
      this.battery1 -= take1;
      rem -= take1;
    }
    if (rem > 0 && this.battery2 > 0) {
      const take2 = Math.min(this.battery2, rem);
      this.battery2 -= take2;
    }
  }

  private rechargeBatteries(amount: number): void {
    let rem = amount;
    if (this.battery2 < 100) {
      const add2 = Math.min(100 - this.battery2, rem);
      this.battery2 += add2;
      rem -= add2;
    }
    if (rem > 0 && this.battery1 < 100) {
      const add1 = Math.min(100 - this.battery1, rem);
      this.battery1 += add1;
    }
  }

  private updateWeights(dt: number): void {
    for (const w of this.weights) {
      w.prevX = w.x;
      w.prevY = w.y;
      if (w.hitFlash > 0) w.hitFlash = Math.max(0, w.hitFlash - dt * 3);

      if (!w.active) continue;

      let speedFactor = 1;
      if (w.brakedTimer > 0) {
        w.brakedTimer = Math.max(0, w.brakedTimer - dt);
        speedFactor = 0.12;
      }

      w.phase += w.frequency * speedFactor * dt;
      const t = 0.5 + 0.5 * Math.sin(w.phase);
      w.x = w.startX + (w.endX - w.startX) * t;
      w.y = w.startY + (w.endY - w.startY) * t;

      // Collision: Cuckoo Weight <-> Quadrupole Nodes
      for (const node of this.nodes) {
        const halfW = w.width * 0.5 + node.radius * 0.85;
        const halfH = w.height * 0.5 + node.radius * 0.85;
        const dx = node.x - w.x;
        const dy = node.y - w.y;
        if (Math.abs(dx) < halfW && Math.abs(dy) < halfH && node.hitFlash <= 0.15) {
          node.hitFlash = 1;
          w.hitFlash = 1;
          this.screenShake = 8;

          const pushX = dx === 0 ? 1 : Math.sign(dx);
          const pushY = dy === 0 ? 0.5 : Math.sign(dy);
          node.x += pushX * 30;
          node.y += pushY * 18;

          this.drainBatteries(26);
          audioEngine.playWeightClank();
          this.spawnBurst(w.x, w.y, '#FB7185', 16, 130);
          this.addCallout(node.x, node.y - 36, 'WEIGHT SHOCK -26%', '#FB7185');
          this.statusBanner = `${w.label} struck ${node.label}! Battery surged -26%.`;
        }
      }
    }
  }
}
