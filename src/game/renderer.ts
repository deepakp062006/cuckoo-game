import { GameEngine } from './engine';
import { CANVAS_H, CANVAS_W } from './levels';
import { CuckooWeight, MechanicalSwitch, QuadrupoleNode } from './types';

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
  angle: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.beginPath();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Inner hub & spokes
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = stroke;
  ctx.stroke();

  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * innerR * 0.62, Math.sin(sa) * innerR * 0.62);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#2A1B12';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawClockmakerAttic(ctx: CanvasRenderingContext2D, time: number, levelId: 1 | 2): void {
  // 1. Warm carved walnut / mahogany wall gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0, '#1B110B');
  bgGrad.addColorStop(0.5, '#261810');
  bgGrad.addColorStop(1, '#180F09');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Vertical carved wood plank seams & subtle grain
  for (let x = 0; x < CANVAS_W; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,215,160,0.02)';
    ctx.fillRect(x, 0, 64, CANVAS_H);
    ctx.strokeStyle = 'rgba(10, 5, 2, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }

  // Carved horizontal dado rail & floor bench
  ctx.fillStyle = '#332014';
  ctx.fillRect(0, CANVAS_H - 34, CANVAS_W, 34);
  ctx.strokeStyle = '#5B3A23';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H - 34);
  ctx.lineTo(CANVAS_W, CANVAS_H - 34);
  ctx.stroke();

  // Attic gable sloped timber beams (top left & top right)
  ctx.fillStyle = '#2B1A10';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(240, 0);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(CANVAS_W, 0);
  ctx.lineTo(CANVAS_W - 240, 0);
  ctx.lineTo(CANVAS_W, 128);
  ctx.closePath();
  ctx.fill();

  // Main ceiling crossbeam
  ctx.fillStyle = '#382214';
  ctx.fillRect(0, 0, CANVAS_W, 30);
  ctx.strokeStyle = '#6A4428';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(CANVAS_W, 30);
  ctx.stroke();

  // Brass rivets along ceiling beam
  for (let rx = 32; rx < CANVAS_W; rx += 96) {
    ctx.beginPath();
    ctx.arc(rx, 15, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#C69244';
    ctx.fill();
  }

  // Arched Dormer Attic Window (subtle soft amber skylight beam)
  ctx.save();
  const winX = 480;
  const winY = 66;
  ctx.beginPath();
  ctx.arc(winX, winY + 26, 36, Math.PI, 0);
  ctx.lineTo(winX + 36, winY + 86);
  ctx.lineTo(winX - 36, winY + 86);
  ctx.closePath();
  const winGrad = ctx.createRadialGradient(winX, winY + 40, 6, winX, winY + 50, 65);
  winGrad.addColorStop(0, 'rgba(255, 224, 158, 0.22)');
  winGrad.addColorStop(1, 'rgba(72, 48, 28, 0.25)');
  ctx.fillStyle = winGrad;
  ctx.fill();
  ctx.strokeStyle = '#5E3D26';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Window mullions
  ctx.strokeStyle = '#4B301D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(winX, winY - 10);
  ctx.lineTo(winX, winY + 86);
  ctx.moveTo(winX - 36, winY + 34);
  ctx.lineTo(winX + 36, winY + 34);
  ctx.stroke();

  // Subtle volumetric light shaft
  const shaftGrad = ctx.createLinearGradient(winX, winY + 20, winX + 90, CANVAS_H - 60);
  shaftGrad.addColorStop(0, 'rgba(253, 224, 148, 0.075)');
  shaftGrad.addColorStop(1, 'rgba(253, 224, 148, 0)');
  ctx.fillStyle = shaftGrad;
  ctx.beginPath();
  ctx.moveTo(winX - 32, winY + 86);
  ctx.lineTo(winX + 32, winY + 86);
  ctx.lineTo(winX + 210, CANVAS_H - 34);
  ctx.lineTo(winX - 110, CANVAS_H - 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Background Meshing Clockwork Gears (recessed brass silhouettes)
  drawGear(ctx, 132, 295, 54, 46, 14, time * 0.28, 'rgba(138, 92, 38, 0.22)', 'rgba(196, 145, 72, 0.32)');
  drawGear(ctx, 212, 342, 38, 31, 10, -time * 0.39 + 0.3, 'rgba(120, 74, 34, 0.22)', 'rgba(182, 128, 62, 0.30)');
  drawGear(
    ctx,
    842,
    levelId === 1 ? 225 : 350,
    52,
    44,
    14,
    -time * 0.25,
    'rgba(138, 92, 38, 0.22)',
    'rgba(196, 145, 72, 0.32)'
  );
  drawGear(
    ctx,
    776,
    levelId === 1 ? 268 : 302,
    30,
    24,
    9,
    time * 0.39 + 0.2,
    'rgba(120, 74, 34, 0.22)',
    'rgba(182, 128, 62, 0.30)'
  );

  // Antique Carved Cuckoo Clock on upper-right wall (or left-center in Level 2)
  const clockX = levelId === 1 ? 660 : 665;
  const clockY = 74;
  drawAntiqueCuckooClock(ctx, clockX, clockY, time);

  // Floating attic dust motes
  ctx.fillStyle = 'rgba(255, 226, 165, 0.22)';
  for (let m = 0; m < 14; m++) {
    const mx = ((m * 173 + time * 9) % (CANVAS_W - 80)) + 40;
    const my = ((m * 97 + Math.sin(time * 0.6 + m) * 24) % (CANVAS_H - 120)) + 60;
    ctx.beginPath();
    ctx.arc(mx, my, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAntiqueCuckooClock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number
): void {
  ctx.save();
  // Swinging brass pendulum beneath clock
  const swing = Math.sin(time * 2.2) * 0.22;
  ctx.save();
  ctx.translate(cx, cy + 48);
  ctx.rotate(swing);
  ctx.strokeStyle = '#9C7134';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 78);
  ctx.stroke();

  const bobGrad = ctx.createRadialGradient(-3, 78, 2, 0, 80, 12);
  bobGrad.addColorStop(0, '#FDE68A');
  bobGrad.addColorStop(0.6, '#C98A32');
  bobGrad.addColorStop(1, '#784A14');
  ctx.fillStyle = bobGrad;
  ctx.beginPath();
  ctx.arc(0, 80, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4A2B0D';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Carved wooden chalet case
  ctx.fillStyle = '#3E2414';
  ctx.strokeStyle = '#73472A';
  ctx.lineWidth = 2;
  ctx.fillRect(cx - 28, cy - 10, 56, 62);
  ctx.strokeRect(cx - 28, cy - 10, 56, 62);

  // Peaked chalet roof
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy - 6);
  ctx.lineTo(cx, cy - 36);
  ctx.lineTo(cx + 38, cy - 6);
  ctx.closePath();
  ctx.fillStyle = '#4F2D18';
  ctx.fill();
  ctx.strokeStyle = '#9D673A';
  ctx.stroke();

  // Cuckoo bird loft door
  ctx.fillStyle = '#1D1008';
  ctx.fillRect(cx - 7, cy - 20, 14, 12);
  ctx.strokeStyle = '#B8833D';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 7, cy - 20, 14, 12);

  // Clock dial
  ctx.beginPath();
  ctx.arc(cx, cy + 20, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#F5E7CE';
  ctx.fill();
  ctx.strokeStyle = '#B68036';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Hands
  ctx.strokeStyle = '#2A180C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 20);
  ctx.lineTo(cx + Math.cos(time * 0.15) * 10, cy + 20 + Math.sin(time * 0.15) * 10);
  ctx.moveTo(cx, cy + 20);
  ctx.lineTo(cx + Math.cos(time * 1.1) * 13, cy + 20 + Math.sin(time * 1.1) * 13);
  ctx.stroke();

  ctx.restore();
}

function drawWindingTube(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const samples = engine.tubeSamples;
  if (samples.length < 2) return;
  const tubeR = engine.config.tubeRadius;
  const damperActive = engine.switches.some((s) => s.kind === 'DAMPER' && s.active);

  const traceTube = () => {
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i++) {
      ctx.lineTo(samples[i].x, samples[i].y);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Brass wall-mount shadow & casing rim
  traceTube();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.lineWidth = tubeR * 2 + 16;
  ctx.stroke();

  traceTube();
  ctx.strokeStyle = '#6E4B23';
  ctx.lineWidth = tubeR * 2 + 10;
  ctx.stroke();

  // Interior dark vacuum glass conduit
  traceTube();
  ctx.strokeStyle = damperActive ? '#0F2532' : '#121820';
  ctx.lineWidth = tubeR * 2;
  ctx.stroke();

  // Subtle plasma aura inside tube
  traceTube();
  ctx.strokeStyle = damperActive
    ? 'rgba(56, 189, 248, 0.16)'
    : 'rgba(245, 190, 95, 0.08)';
  ctx.lineWidth = tubeR * 1.25;
  ctx.stroke();

  // Centerline guide dashed track
  traceTube();
  ctx.setLineDash([7, 11]);
  ctx.lineDashOffset = -engine.time * 28;
  ctx.strokeStyle = damperActive
    ? 'rgba(125, 211, 252, 0.34)'
    : 'rgba(251, 191, 36, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);

  // Glossy specular glass reflection highlight along top edge
  ctx.save();
  ctx.translate(-3, -6);
  traceTube();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = Math.max(4, tubeR * 0.28);
  ctx.stroke();
  ctx.restore();

  // Machined Brass Collar Rings & Directional Flow Chevrons along spline
  const ringStep = Math.floor(samples.length / 8);
  for (let i = ringStep; i < samples.length - 6; i += ringStep) {
    const s = samples[i];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.ty, s.tx));

    // Brass collar flange
    ctx.fillStyle = '#B88438';
    ctx.strokeStyle = '#4B2F12';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-4, -tubeR - 5, 8, (tubeR + 5) * 2);
    ctx.strokeRect(-4, -tubeR - 5, 8, (tubeR + 5) * 2);

    // Subtle chevron arrow inside tube
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.lineTo(16, 0);
    ctx.lineTo(9, 6);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Emitter Injector Nozzle at start
  const start = samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(start.ty, start.tx));
  const injGrad = ctx.createLinearGradient(-22, -tubeR, 14, tubeR);
  injGrad.addColorStop(0, '#9A6B2F');
  injGrad.addColorStop(0.5, '#E3B25E');
  injGrad.addColorStop(1, '#6D4618');
  ctx.fillStyle = injGrad;
  ctx.strokeStyle = '#3B230B';
  ctx.lineWidth = 2;
  ctx.fillRect(-26, -tubeR - 6, 32, (tubeR + 6) * 2);
  ctx.strokeRect(-26, -tubeR - 6, 32, (tubeR + 6) * 2);

  // Pulsing emitter core lamp
  const pulse = 0.55 + 0.45 * Math.sin(engine.time * 4.5);
  ctx.beginPath();
  ctx.arc(-10, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.fill();
  ctx.restore();

  // Target Harmonic Chime Bell Collector at end
  const end = samples[samples.length - 1];
  ctx.save();
  ctx.translate(end.x, end.y);
  const bellGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, tubeR + 22);
  bellGlow.addColorStop(0, 'rgba(52, 211, 153, 0.45)');
  bellGlow.addColorStop(0.6, 'rgba(251, 191, 36, 0.22)');
  bellGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = bellGlow;
  ctx.beginPath();
  ctx.arc(0, 0, tubeR + 22, 0, Math.PI * 2);
  ctx.fill();

  const bellGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, tubeR + 4);
  bellGrad.addColorStop(0, '#FEF08A');
  bellGrad.addColorStop(0.55, '#D99B38');
  bellGrad.addColorStop(1, '#714714');
  ctx.fillStyle = bellGrad;
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, tubeR + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1B110B';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHIME', 0, 0);
  ctx.restore();

  ctx.restore();
}

function drawCuckooWeights(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const w of engine.weights) {
    drawSingleWeight(ctx, w, engine.time);
  }
}

function drawSingleWeight(ctx: CanvasRenderingContext2D, w: CuckooWeight, time: number): void {
  ctx.save();

  // Motion guide track (only for active weights)
  if (w.active) {
    ctx.strokeStyle = w.brakedTimer > 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(251, 113, 133, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(w.startX, w.startY);
    ctx.lineTo(w.endX, w.endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Brass ceiling pulley
    ctx.beginPath();
    ctx.arc(w.anchorX, w.anchorY, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#B88438';
    ctx.fill();
    ctx.strokeStyle = '#4B2F12';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Iron link chain from anchor to weight top
  ctx.strokeStyle = '#8F8A83';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.moveTo(w.anchorX, w.anchorY + 6);
  ctx.lineTo(w.x, w.y - w.height * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pinecone cast-iron weight body
  ctx.translate(w.x, w.y);

  if (w.active) {
    const dangerPulse = 0.22 + 0.14 * Math.sin(time * 6 + w.id);
    ctx.beginPath();
    ctx.ellipse(0, 0, w.width * 0.85, w.height * 0.65, 0, 0, Math.PI * 2);
    ctx.fillStyle =
      w.hitFlash > 0
        ? 'rgba(251, 113, 133, 0.45)'
        : w.brakedTimer > 0
          ? 'rgba(56, 189, 248, 0.18)'
          : `rgba(251, 113, 133, ${dangerPulse})`;
    ctx.fill();
  }

  const bodyGrad = ctx.createLinearGradient(-w.width * 0.5, 0, w.width * 0.5, 0);
  bodyGrad.addColorStop(0, '#2F2C2A');
  bodyGrad.addColorStop(0.45, w.hitFlash > 0 ? '#FB7185' : '#57524E');
  bodyGrad.addColorStop(1, '#1E1C1A');

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = w.active ? '#E11D48' : '#6B5A45';
  ctx.lineWidth = w.active ? 2 : 1.5;

  ctx.beginPath();
  ctx.moveTo(0, -w.height * 0.5);
  ctx.bezierCurveTo(
    w.width * 0.65,
    -w.height * 0.35,
    w.width * 0.58,
    w.height * 0.25,
    0,
    w.height * 0.5
  );
  ctx.bezierCurveTo(
    -w.width * 0.58,
    w.height * 0.25,
    -w.width * 0.65,
    -w.height * 0.35,
    0,
    -w.height * 0.5
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pinecone scales texture
  ctx.strokeStyle = 'rgba(255, 210, 150, 0.22)';
  ctx.lineWidth = 1;
  for (let row = -12; row <= 12; row += 8) {
    ctx.beginPath();
    ctx.arc(0, row, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Brass hanging eye at top
  ctx.beginPath();
  ctx.arc(0, -w.height * 0.5 - 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#D6A04A';
  ctx.fill();

  ctx.restore();
}

function drawSwitches(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const sw of engine.switches) {
    drawSingleSwitch(ctx, sw);
  }
}

function drawSingleSwitch(ctx: CanvasRenderingContext2D, sw: MechanicalSwitch): void {
  ctx.save();
  ctx.translate(sw.x, sw.y);

  // Outer brass mounting plate
  ctx.beginPath();
  ctx.arc(0, 0, sw.radius + 5, 0, Math.PI * 2);
  ctx.fillStyle = sw.hovered ? '#5C3D21' : '#3B2514';
  ctx.fill();
  ctx.strokeStyle = sw.hovered ? '#FDE68A' : '#B88438';
  ctx.lineWidth = sw.hovered ? 2.5 : 2;
  ctx.stroke();

  // Cooldown progress arc
  if (sw.cooldown > 0) {
    const ratio = sw.cooldown / sw.maxCooldown;
    ctx.beginPath();
    ctx.arc(0, 0, sw.radius + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, sw.radius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = sw.active ? '#34D399' : '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Inner switch lever icon
  ctx.beginPath();
  ctx.arc(0, 0, sw.radius - 4, 0, Math.PI * 2);
  ctx.fillStyle = sw.cooldown > 0 ? '#1F1712' : '#2D1D11';
  ctx.fill();

  ctx.fillStyle = sw.cooldown > 0 ? '#94A3B8' : sw.active ? '#34D399' : '#FDE68A';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shortTag = sw.kind === 'DYNAMO' ? '+BAT' : sw.kind === 'BRAKE' ? 'BRK' : 'DMP';
  ctx.fillText(sw.cooldown > 0 ? `${Math.ceil(sw.cooldown)}s` : shortTag, 0, 0);

  // Label plate below switch
  ctx.fillStyle = 'rgba(20, 12, 7, 0.86)';
  ctx.fillRect(-52, sw.radius + 9, 104, 18);
  ctx.strokeStyle = 'rgba(198, 146, 68, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-52, sw.radius + 9, 104, 18);

  ctx.fillStyle = '#F5E7CE';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sw.label, 0, sw.radius + 18);

  ctx.restore();
}

function drawQuadrupoleMachine(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const nodes = engine.nodes;
  if (nodes.length === 0) return;

  // 1. Articulated brass & copper linkage rods between connected nodes
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    ctx.save();

    // Outer brass conduit casing
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = '#9C6D2B';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Flowing magnetic pulse line inside linkage
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = -engine.time * 42;
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  // 2. Draw magnetic field projections first, then node hardware on top
  nodes.forEach((node, idx) => {
    drawNodeField(ctx, node, idx === engine.selectedNodeIndex, engine.time);
  });

  nodes.forEach((node, idx) => {
    drawNodeHardware(ctx, node, idx === engine.selectedNodeIndex, engine.time);
  });
}

function drawNodeField(
  ctx: CanvasRenderingContext2D,
  node: QuadrupoleNode,
  isSelected: boolean,
  time: number
): void {
  ctx.save();
  ctx.translate(node.x, node.y);

  const isH = node.fieldMode === 'HORIZONTAL';
  const primary = isH ? '56, 189, 248' : '52, 211, 153'; // Sky blue vs Emerald
  const r = node.fieldRadius + node.fieldPulse * 14;

  // Radial quadrupole field envelope
  const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
  grad.addColorStop(0, `rgba(${primary}, ${0.24 + node.fieldPulse * 0.2})`);
  grad.addColorStop(0.65, `rgba(${primary}, 0.1)`);
  grad.addColorStop(1, `rgba(${primary}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer boundary ring
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = (isH ? 1 : -1) * time * 18;
  ctx.strokeStyle = `rgba(${primary}, ${isSelected ? 0.68 : 0.36})`;
  ctx.lineWidth = isSelected ? 2 : 1.3;
  ctx.stroke();
  ctx.setLineDash([]);

  // Hyperbolic 4-pole magnetic field lines (visualizing squeeze direction clearly)
  ctx.strokeStyle = `rgba(${primary}, ${0.35 + node.fieldPulse * 0.3})`;
  ctx.lineWidth = 1.6;
  const curveSpan = r * 0.72;
  for (let q = 0; q < 4; q++) {
    ctx.save();
    ctx.rotate((q * Math.PI) / 2 + Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(18, -curveSpan * 0.62);
    ctx.quadraticCurveTo(14, 0, curveSpan * 0.62, -18);
    ctx.stroke();
    ctx.restore();
  }

  // Directional squeeze arrows showing H-Focus (left/right inward) vs V-Focus (top/bottom inward)
  ctx.strokeStyle = `rgba(${primary}, 0.85)`;
  ctx.lineWidth = 2.2;
  const arrowDist = r * 0.64;
  if (isH) {
    // Horizontal inward arrows (>  <)
    [-1, 1].forEach((dir) => {
      const ax = dir * arrowDist;
      ctx.beginPath();
      ctx.moveTo(ax + dir * 10, -6);
      ctx.lineTo(ax, 0);
      ctx.lineTo(ax + dir * 10, 6);
      ctx.stroke();
    });
  } else {
    // Vertical inward arrows (v  ^)
    [-1, 1].forEach((dir) => {
      const ay = dir * arrowDist;
      ctx.beginPath();
      ctx.moveTo(-6, ay + dir * 10);
      ctx.lineTo(0, ay);
      ctx.lineTo(6, ay + dir * 10);
      ctx.stroke();
    });
  }

  ctx.restore();
}

function drawNodeHardware(
  ctx: CanvasRenderingContext2D,
  node: QuadrupoleNode,
  isSelected: boolean,
  time: number
): void {
  ctx.save();
  ctx.translate(node.x, node.y);

  const isH = node.fieldMode === 'HORIZONTAL';
  const modeColor = isH ? '#38BDF8' : '#34D399';

  // Active selection halo
  if (isSelected) {
    const selPulse = 1 + 0.06 * Math.sin(time * 5);
    ctx.beginPath();
    ctx.arc(0, 0, (node.radius + 9) * selPulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // 4 Magnetic Poles (N - S - N - S) in cross formation
  for (let p = 0; p < 4; p++) {
    const ang = (p * Math.PI) / 2;
    const isNorth = p % 2 === 0;
    ctx.save();
    ctx.rotate(ang);

    // Pole copper/steel block
    ctx.fillStyle = isNorth ? '#B94A3E' : '#2C5E8A';
    ctx.strokeStyle = '#EAB364';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-7, -node.radius - 4, 14, 14);
    ctx.strokeRect(-7, -node.radius - 4, 14, 14);

    // Active polarity glow tip
    ctx.beginPath();
    ctx.arc(0, -node.radius + 6, 3, 0, Math.PI * 2);
    ctx.fillStyle = modeColor;
    ctx.fill();

    ctx.restore();
  }

  // Brass quadrupole chassis ring
  const ringGrad = ctx.createRadialGradient(-5, -5, 3, 0, 0, node.radius);
  ringGrad.addColorStop(0, '#F5D08A');
  ringGrad.addColorStop(0.55, '#B57B2C');
  ringGrad.addColorStop(1, '#583710');
  ctx.beginPath();
  ctx.arc(0, 0, node.radius - 3, 0, Math.PI * 2);
  ctx.fillStyle = node.hitFlash > 0 ? '#FB7185' : ringGrad;
  ctx.fill();
  ctx.strokeStyle = '#2A180B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner dark rotor dial
  ctx.beginPath();
  ctx.arc(0, 0, node.radius - 10, 0, Math.PI * 2);
  ctx.fillStyle = '#18110C';
  ctx.fill();
  ctx.strokeStyle = modeColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center mode & node ID label (H1 / V2)
  ctx.fillStyle = modeColor;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${isH ? 'H' : 'V'}${node.id}`, 0, 0.5);

  ctx.restore();
}

function drawIons(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const ion of engine.ions) {
    // Trail ribbon
    if (ion.trail.length > 1) {
      ctx.save();
      for (let i = 1; i < ion.trail.length; i++) {
        const alpha = (i / ion.trail.length) * 0.48;
        ctx.strokeStyle = ion.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / ion.trail.length) * ion.radius * 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ion.trail[i - 1].x, ion.trail[i - 1].y);
        ctx.lineTo(ion.trail[i].x, ion.trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ion.x, ion.y);

    // Outer plasma glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, ion.radius * 2.4);
    glow.addColorStop(0, ion.glowColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, ion.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Stability warning ring if below 65%
    if (ion.stability < 68) {
      ctx.beginPath();
      ctx.arc(0, 0, ion.radius + 4, 0, Math.PI * 2 * (ion.stability / 100));
      ctx.strokeStyle = ion.stability < 38 ? '#FB7185' : '#FBBF24';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Ion core sphere
    ctx.beginPath();
    ctx.arc(0, 0, ion.radius, 0, Math.PI * 2);
    ctx.fillStyle = ion.color;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner white spark
    ctx.beginPath();
    ctx.arc(-2.2, -2.2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.restore();
  }
}

function drawParticlesAndCallouts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  for (const p of engine.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const c of engine.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 10, 6, 0.85)';
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}

export function renderGameCanvas(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  ctx.save();

  if (engine.screenShake > 0.2) {
    const sx = (Math.random() - 0.5) * engine.screenShake;
    const sy = (Math.random() - 0.5) * engine.screenShake;
    ctx.translate(sx, sy);
  }

  drawClockmakerAttic(ctx, engine.time, engine.levelId);
  drawWindingTube(ctx, engine);
  drawSwitches(ctx, engine);
  drawCuckooWeights(ctx, engine);
  drawQuadrupoleMachine(ctx, engine);
  drawIons(ctx, engine);
  drawParticlesAndCallouts(ctx, engine);

  // Subtle red attic rim warning when total battery < 30%
  if (engine.phase === 'PLAYING' && engine.battery1 + engine.battery2 < 35) {
    const warnAlpha = 0.12 + 0.08 * Math.sin(engine.time * 8);
    ctx.strokeStyle = `rgba(251, 113, 133, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, CANVAS_W - 10, CANVAS_H - 10);
  }

  ctx.restore();
}
