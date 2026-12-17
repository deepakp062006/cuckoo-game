import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameEngine } from './game/engine';
import { CANVAS_H, CANVAS_W, LEVELS } from './game/levels';
import { renderGameCanvas } from './game/renderer';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new GameEngine();
  }

  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current!.getHudSnapshot());

  useEffect(() => {
    const engine = engineRef.current!;
    // Re-attach HUD callback cleanly
    const syncEngine = engine as unknown as {
      onHudChange?: (s: HudSnapshot) => void;
    };
    syncEngine.onHudChange = (snapshot: HudSnapshot) => {
      setHud(snapshot);
    };
    setHud(engine.getHudSnapshot());

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      engine.step(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(CANVAS_W * dpr);
        const targetH = Math.round(CANVAS_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          renderGameCanvas(ctx, engine);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      engine.setHudListener(undefined);
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current!;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.code === 'Space' ||
        e.key === 'Tab'
      ) {
        e.preventDefault();
      }

      if (e.key === 'ArrowUp' || key === 'w') engine.input.up = true;
      if (e.key === 'ArrowDown' || key === 's') engine.input.down = true;
      if (e.key === 'ArrowLeft' || key === 'a') engine.input.left = true;
      if (e.key === 'ArrowRight' || key === 'd') engine.input.right = true;
      if (e.key === 'Shift') engine.input.shift = true;

      if (e.repeat) return;

      if (e.code === 'Space') {
        if (engine.phase === 'TITLE_MENU') {
          engine.startGame(1);
        } else {
          engine.alternateField();
        }
      } else if (key === 'r') {
        engine.restartLevel();
      } else if (key === 'p' || e.key === 'Escape') {
        engine.togglePause();
      } else if (e.key === 'Tab') {
        engine.cycleNode();
      } else if (e.key === '1') {
        engine.selectNode(0);
      } else if (e.key === '2') {
        engine.selectNode(1);
      } else if (e.key === '3') {
        engine.selectNode(2);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || key === 'w') engine.input.up = false;
      if (e.key === 'ArrowDown' || key === 's') engine.input.down = false;
      if (e.key === 'ArrowLeft' || key === 'a') engine.input.left = false;
      if (e.key === 'ArrowRight' || key === 'd') engine.input.right = false;
      if (e.key === 'Shift') engine.input.shift = false;
    };

    const onBlur = () => {
      engine.input.up = false;
      engine.input.down = false;
      engine.input.left = false;
      engine.input.right = false;
      engine.input.shift = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const toCanvasCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    engineRef.current?.handleCanvasClick(pt.x, pt.y);
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    engineRef.current?.handlePointerMove(pt.x, pt.y);
  };

  const engine = engineRef.current!;
  const levelConfig = LEVELS[hud.levelId];
  const remainingLives = Math.max(0, hud.maxLostIons - hud.ionsLost);
  const lowEnergy = hud.battery1 + hud.battery2 < 35;

  return (
    <div className="min-h-screen bg-[#150E09] text-[#F5ECD9] flex flex-col">
      {/* Compact Top HUD Strip */}
      <header className="border-b border-[#3F2A1A] bg-[#1C120C]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-4 min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F6DFB0] whitespace-nowrap shrink-0">
              Cuckoo Quadrupole
            </h1>
            <div className="hidden md:flex items-center gap-2 text-xs text-[#C8B290]">
              <span>{hud.levelSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#F5ECD9]">
                Score {hud.score}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Best {hud.bestScore}</span>
            </div>
          </div>

          {/* Segmented Level Switcher & Essential Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#261911] border border-[#47301E]">
              <button
                type="button"
                onClick={() => engine.startGame(1)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.levelId === 1
                    ? 'bg-[#D99126] text-[#18100A]'
                    : 'text-[#D6C2A3] hover:text-[#FFF4DE]'
                }`}
              >
                Level 1
              </button>
              <button
                type="button"
                onClick={() => engine.startGame(2)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.levelId === 2
                    ? 'bg-[#D99126] text-[#18100A]'
                    : 'text-[#D6C2A3] hover:text-[#FFF4DE]'
                }`}
              >
                Level 2
              </button>
            </div>

            <button
              type="button"
              onClick={() => engine.togglePause()}
              disabled={hud.phase !== 'PLAYING' && hud.phase !== 'PAUSED'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#2A1C13] border border-[#4B321F] text-[#F2DFBE] hover:bg-[#362418] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hud.phase === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{hud.phase === 'PAUSED' ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => engine.restartLevel()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#2A1C13] border border-[#4B321F] text-[#F2DFBE] hover:bg-[#362418] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Restart Level (R)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={() => engine.toggleMute()}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center justify-center p-2 rounded-lg bg-[#2A1C13] border border-[#4B321F] text-[#F2DFBE] hover:bg-[#362418] transition-colors shrink-0 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Single-Screen Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row gap-5 items-start">
        {/* Dominant Focal Anchor: Clockmaker Attic Canvas */}
        <section className="flex-1 w-full min-w-0">
          {/* Compact Inline Telemetry Strip Above Canvas */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#D8C3A5]">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-semibold text-[#F6DFB0]">{hud.levelName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                Ions Guided:{' '}
                <strong className="text-emerald-400">
                  {hud.ionsGuided}/{hud.ionTarget}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                Tube Integrity:{' '}
                <strong className={remainingLives <= 1 ? 'text-rose-400' : 'text-amber-300'}>
                  {remainingLives}/{hud.maxLostIons}
                </strong>
              </span>
            </div>
            <div className="font-mono-tabular text-xs text-[#C6B08E]">
              Active Field:{' '}
              <strong
                className={
                  hud.activeFieldMode === 'HORIZONTAL' ? 'text-sky-400' : 'text-emerald-400'
                }
              >
                {hud.activeFieldMode === 'HORIZONTAL' ? 'Horizontal Focus' : 'Vertical Focus'}
              </strong>
            </div>
          </div>

          <div className="relative w-full aspect-[960/560] rounded-xl overflow-hidden border border-[#5C3D24] bg-[#160E09] shadow-2xl">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMove}
              className="w-full h-full block cursor-crosshair select-none"
            />

            {/* Title Menu Overlay */}
            {hud.phase === 'TITLE_MENU' && (
              <div className="absolute inset-0 bg-[#120B07]/85 backdrop-blur-xs flex items-center justify-center p-6">
                <div className="max-w-lg w-full bg-[#22160F] border border-[#6E492A] rounded-xl p-6 sm:p-8 text-center shadow-2xl">
                  <p className="text-xs font-medium text-[#D99B38] mb-2">
                    Clockmaker Strategy · 2D Field Control
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FCE9C3] mb-3 text-balance">
                    Cuckoo Quadrupole
                  </h2>
                  <p className="text-sm text-[#DAC6A6] leading-relaxed mb-6">
                    Position the linked brass quadrupole nodes along the glass winding tube and
                    alternate between Horizontal and Vertical magnetic fields to steer drifting ions
                    into the chime collector.
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-left text-xs text-[#D5C09E] bg-[#1A100A] border border-[#452D1B] rounded-lg p-4 mb-6">
                    <div>
                      <strong className="text-[#F6DFB0] block mb-1">Move & Dash</strong>
                      <span>Arrow Keys / WASD + Shift</span>
                    </div>
                    <div>
                      <strong className="text-[#F6DFB0] block mb-1">Alternate Field</strong>
                      <span>Spacebar or Click Active Node</span>
                    </div>
                    <div>
                      <strong className="text-[#F6DFB0] block mb-1">Select Node</strong>
                      <span>Click Node or Keys 1 / 2 / 3</span>
                    </div>
                    <div>
                      <strong className="text-[#F6DFB0] block mb-1">Mechanical Switches</strong>
                      <span>Click Wall Cranks & Brakes</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => engine.startGame(1)}
                      className="px-6 py-2.5 rounded-lg bg-[#D99126] hover:bg-[#EA9F30] text-[#170F09] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Start Level 1
                    </button>
                    <button
                      type="button"
                      onClick={() => engine.startGame(2)}
                      className="px-5 py-2.5 rounded-lg bg-[#322116] hover:bg-[#412B1D] border border-[#6C472A] text-[#F5E7CE] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Play Level 2
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {hud.phase === 'PAUSED' && (
              <div className="absolute inset-0 bg-[#120B07]/75 backdrop-blur-xs flex items-center justify-center p-6">
                <div className="max-w-sm w-full bg-[#22160F] border border-[#6E492A] rounded-xl p-6 text-center shadow-2xl">
                  <h2 className="font-display text-2xl font-bold text-[#FCE9C3] mb-2">
                    Clockwork Paused
                  </h2>
                  <p className="text-sm text-[#D6C2A3] mb-5">
                    {hud.levelName} · Score {hud.score}
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => engine.togglePause()}
                      className="px-5 py-2 rounded-lg bg-[#D99126] hover:bg-[#EA9F30] text-[#170F09] font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => engine.restartLevel()}
                      className="px-5 py-2 rounded-lg bg-[#322116] hover:bg-[#412B1D] border border-[#6C472A] text-[#F5E7CE] font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Restart
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Victory Overlay */}
            {hud.phase === 'VICTORY' && (
              <div className="absolute inset-0 bg-[#120B07]/82 backdrop-blur-xs flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#22160F] border border-emerald-600/60 rounded-xl p-6 sm:p-7 text-center shadow-2xl">
                  <p className="text-xs font-semibold text-emerald-400 mb-1">
                    Harmonic Calibration Complete
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#FCE9C3] mb-2">
                    {hud.levelId === 1 ? 'Level 1 Cleared' : 'Attic Mastered'}
                  </h2>
                  <p className="text-sm text-[#DAC6A6] mb-5">
                    All {hud.ionTarget} ions resonated cleanly through the winding glass conduit.
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-xs bg-[#18100A] border border-[#47301E] rounded-lg p-3 mb-6 font-mono-tabular">
                    <div>
                      <span className="block text-[#A99272]">Score</span>
                      <strong className="text-base text-[#F6DFB0]">{hud.score}</strong>
                    </div>
                    <div>
                      <span className="block text-[#A99272]">Guided</span>
                      <strong className="text-base text-emerald-400">
                        {hud.ionsGuided}/{hud.ionTarget}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[#A99272]">Battery</span>
                      <strong className="text-base text-sky-400">
                        {Math.round((hud.battery1 + hud.battery2) / 2)}%
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {hud.levelId === 1 ? (
                      <button
                        type="button"
                        onClick={() => engine.startGame(2)}
                        className="px-6 py-2.5 rounded-lg bg-[#D99126] hover:bg-[#EA9F30] text-[#170F09] font-semibold text-sm transition-colors cursor-pointer"
                      >
                        Advance to Level 2
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => engine.startGame(1)}
                        className="px-6 py-2.5 rounded-lg bg-[#D99126] hover:bg-[#EA9F30] text-[#170F09] font-semibold text-sm transition-colors cursor-pointer"
                      >
                        Play Level 1 Again
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => engine.restartLevel()}
                      className="px-5 py-2.5 rounded-lg bg-[#322116] hover:bg-[#412B1D] border border-[#6C472A] text-[#F5E7CE] font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Play Again
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {hud.phase === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-[#120B07]/85 backdrop-blur-xs flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#22160F] border border-rose-600/60 rounded-xl p-6 sm:p-7 text-center shadow-2xl">
                  <p className="text-xs font-semibold text-rose-400 mb-1">
                    {hud.loseReason === 'ENERGY_DEPLETED'
                      ? 'Energy System Depleted'
                      : 'Ion Routing Failed'}
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#FCE9C3] mb-2">
                    Calibration Lost
                  </h2>
                  <p className="text-sm text-[#DAC6A6] mb-5">{hud.statusBanner}</p>
                  <div className="grid grid-cols-3 gap-2 text-xs bg-[#18100A] border border-[#47301E] rounded-lg p-3 mb-6 font-mono-tabular">
                    <div>
                      <span className="block text-[#A99272]">Score</span>
                      <strong className="text-base text-[#F6DFB0]">{hud.score}</strong>
                    </div>
                    <div>
                      <span className="block text-[#A99272]">Guided</span>
                      <strong className="text-base text-amber-300">
                        {hud.ionsGuided}/{hud.ionTarget}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[#A99272]">Losses</span>
                      <strong className="text-base text-rose-400">
                        {hud.ionsLost}/{hud.maxLostIons}
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => engine.restartLevel()}
                      className="px-6 py-2.5 rounded-lg bg-[#D99126] hover:bg-[#EA9F30] text-[#170F09] font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Play Again
                    </button>
                    {hud.levelId === 2 && (
                      <button
                        type="button"
                        onClick={() => engine.startGame(1)}
                        className="px-5 py-2.5 rounded-lg bg-[#322116] hover:bg-[#412B1D] border border-[#6C472A] text-[#F5E7CE] font-semibold text-sm transition-colors cursor-pointer"
                      >
                        Return to Level 1
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Status Feedback Strip */}
          <div
            className={`mt-2.5 px-4 py-2.5 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-3 ${
              hud.dashBlockedMessage || lowEnergy
                ? 'bg-rose-950/40 border-rose-700/60 text-rose-200'
                : 'bg-[#21160F] border-[#442E1D] text-[#E6D3B5]'
            }`}
          >
            <span className="truncate">
              {hud.dashBlockedMessage ? hud.dashBlockedMessage : hud.statusBanner}
            </span>
            <span className="font-mono-tabular text-xs text-[#BDA684] shrink-0">
              Combo x{Math.max(1, hud.combo)}
            </span>
          </div>
        </section>

        {/* Side Control & Instrumentation Panel */}
        <aside className="w-full lg:w-[330px] shrink-0 bg-[#20150E] border border-[#47301E] rounded-xl p-4 sm:p-5 flex flex-col gap-5">
          {/* Dual-Battery Gauges */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#F6DFB0] flex items-center gap-2">
                <BatteryCharging className="w-4 h-4 text-[#D99126]" />
                <span>Dual-Battery Reserve</span>
              </h2>
              <span
                className={`text-xs font-mono-tabular font-semibold ${
                  lowEnergy
                    ? 'text-rose-400'
                    : hud.isDashing
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {lowEnergy ? 'Low Power' : hud.isDashing ? 'Dashing' : 'Charging'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#D4BF9D]">Battery 1 · Primary Coil</span>
                  <span className="font-mono-tabular font-semibold text-[#F5ECD9]">
                    {hud.battery1}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#130C08] border border-[#3E2A1A] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.battery1 < 25 ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                    style={{ width: `${hud.battery1}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#D4BF9D]">Battery 2 · Auxiliary Cell</span>
                  <span className="font-mono-tabular font-semibold text-[#F5ECD9]">
                    {hud.battery2}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#130C08] border border-[#3E2A1A] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.battery2 < 25 ? 'bg-rose-500' : 'bg-sky-400'
                    }`}
                    style={{ width: `${hud.battery2}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <hr className="border-[#3A2618]" />

          {/* Quadrupole Node & Field Controls */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-sm font-semibold text-[#F6DFB0]">Quadrupole Rig</h2>
              <span className="text-xs text-[#C6B08E] font-mono-tabular">
                Node {hud.selectedNodeIndex + 1} of {hud.nodesCount}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              {Array.from({ length: hud.nodesCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => engine.selectNode(idx)}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    hud.selectedNodeIndex === idx
                      ? 'bg-[#D99126] text-[#18100A] border-[#F6C46A]'
                      : 'bg-[#2A1C13] text-[#DFCBA8] border-[#4B321F] hover:bg-[#382519]'
                  }`}
                >
                  Node {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => engine.alternateField()}
              className="w-full py-2.5 px-4 rounded-lg bg-[#2A1C13] hover:bg-[#382519] border border-[#5D3F26] text-sm font-semibold text-[#FCE9C3] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Zap
                  className={`w-4 h-4 ${
                    hud.activeFieldMode === 'HORIZONTAL' ? 'text-sky-400' : 'text-emerald-400'
                  }`}
                />
                <span>
                  {hud.activeFieldMode === 'HORIZONTAL'
                    ? 'Horizontal Focus'
                    : 'Vertical Focus'}
                </span>
              </span>
              <span className="text-xs font-mono-tabular text-[#C6B08E]">Space</span>
            </button>
          </div>

          <hr className="border-[#3A2618]" />

          {/* Attic Mechanical Switches (Mouse-Interactive) */}
          <div>
            <h2 className="text-sm font-semibold text-[#F6DFB0] mb-2.5">
              Mechanical Switches
            </h2>
            <div className="space-y-2">
              {hud.switches.map((sw) => {
                const ready = sw.cooldown <= 0;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    disabled={!ready || hud.phase !== 'PLAYING'}
                    onClick={() => engine.triggerSwitch(sw.id)}
                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                      ready && hud.phase === 'PLAYING'
                        ? 'bg-[#2A1C13] hover:bg-[#382519] border-[#5D3F26] cursor-pointer'
                        : 'bg-[#19100B] border-[#382518] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5ECD9] truncate">
                        {sw.label}
                      </div>
                      <div className="text-[11px] text-[#BCA684] truncate">{sw.shortDesc}</div>
                    </div>
                    <span
                      className={`text-xs font-mono-tabular font-semibold shrink-0 ${
                        sw.active
                          ? 'text-emerald-400'
                          : ready
                            ? 'text-amber-300'
                            : 'text-[#9B876B]'
                      }`}
                    >
                      {sw.active
                        ? 'Active'
                        : ready
                          ? 'Ready'
                          : `${Math.ceil(sw.cooldown)}s`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-[#3A2618]" />

          {/* Concise Controls & Level Brief */}
          <div className="text-xs text-[#CBB695] space-y-2">
            <h2 className="text-sm font-semibold text-[#F6DFB0]">Controls & Briefing</h2>
            <p className="leading-relaxed text-[#BCA684]">{levelConfig.description}</p>
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 pt-1 font-mono-tabular text-[11px]">
              <span className="text-[#F5ECD9]">Arrows / WASD</span>
              <span className="text-[#A99272]">Move Node</span>
              <span className="text-[#F5ECD9]">Spacebar</span>
              <span className="text-[#A99272]">Alternate H / V</span>
              <span className="text-[#F5ECD9]">Shift + Move</span>
              <span className="text-[#A99272]">High-Speed Dash</span>
              <span className="text-[#F5ECD9]">1 / 2 / 3 / Click</span>
              <span className="text-[#A99272]">Select / Switch</span>
              <span className="text-[#F5ECD9]">R / P</span>
              <span className="text-[#A99272]">Restart / Pause</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
