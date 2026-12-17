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

          </div>
        </section>
      </main>
    </div>
  );
}
