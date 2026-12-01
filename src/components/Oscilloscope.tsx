import React, { useEffect, useRef } from 'react';
import {
  CircuitEvaluation,
  CouplingMode,
  OscilloscopeState,
} from '../types/lab';
import { sampleWaveform } from '../engine/physics';
import { Lock, RotateCcw, Crosshair, Zap } from 'lucide-react';

export const VOLTS_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
export const TIME_STEPS = [1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3];

function formatStep(val: number, unit: string): string {
  if (unit === 'V') {
    return val < 1 ? `${Math.round(val * 1000)} mV` : `${val} V`;
  }
  if (val < 1e-3) return `${Math.round(val * 1e6)} µs`;
  return `${Math.round(val * 1e3)} ms`;
}

interface OscilloscopeProps {
  scope: OscilloscopeState;
  onChange: React.Dispatch<React.SetStateAction<OscilloscopeState>>;
  evaluation: CircuitEvaluation;
  isExamMode: boolean;
}

export const Oscilloscope: React.FC<OscilloscopeProps> = ({
  scope,
  onChange,
  evaluation,
  isExamMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const driftPhaseRef = useRef<number>(0);

  // 60 FPS Canvas Rendering
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cols = 10;
      const rows = 8;
      const divW = w / cols;
      const divH = h / rows;

      // Background
      ctx.fillStyle = '#060c14';
      ctx.fillRect(0, 0, w, h);

      // Sub-grid ticks on center axes
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let i = 1; i < cols; i++) {
        ctx.beginPath();
        ctx.moveTo(i * divW, 0);
        ctx.lineTo(i * divW, h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * divH);
        ctx.lineTo(w, j * divH);
        ctx.stroke();
      }

      // Center axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Determine trigger stability
      const trigWave = scope.triggerSource === 'CH1' ? evaluation.ch1 : evaluation.ch2;
      const trigCoupling =
        scope.triggerSource === 'CH1' ? scope.ch1.coupling : scope.ch2.coupling;
      const trigDc = trigCoupling === 'DC' ? trigWave.dcOffsetV : 0;
      const trigMin = trigDc - trigWave.amplitudeVpp / 2;
      const trigMax = trigDc + trigWave.amplitudeVpp / 2;

      const isTriggered =
        trigWave.active &&
        trigCoupling !== 'GND' &&
        trigWave.amplitudeVpp > 0.01 &&
        scope.triggerLevelV >= trigMin &&
        scope.triggerLevelV <= trigMax;

      let triggerTimeOffset = 0;
      if (isTriggered) {
        // Compute exact t0 where trigger source crosses triggerLevelV
        const amp = trigWave.amplitudeVpp / 2;
        const norm = Math.max(-1, Math.min(1, (scope.triggerLevelV - trigDc) / amp));
        let angle = Math.asin(norm);
        if (scope.triggerSlope === 'FALLING') {
          angle = Math.PI - angle;
        }
        const omega = 2 * Math.PI * trigWave.frequencyHz;
        triggerTimeOffset = (angle - trigWave.phaseRad) / omega;
        driftPhaseRef.current = 0;
      } else {
        // Unstable trigger -> waveform drifts horizontally
        driftPhaseRef.current += dt * 1.8;
        triggerTimeOffset = driftPhaseRef.current * scope.timePerDivSec;
      }

      const totalTimeSpan = cols * scope.timePerDivSec;
      const horizOffsetSec = scope.horizPosDiv * scope.timePerDivSec;

      const drawTrace = (
        wave: typeof evaluation.ch1,
        chState: typeof scope.ch1,
        color: string
      ) => {
        if (!chState.enabled) return;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;
        ctx.beginPath();

        const samples = 500;
        for (let i = 0; i <= samples; i++) {
          const px = (i / samples) * w;
          const divFromCenter = (px / w - 0.5) * cols;
          const t = divFromCenter * scope.timePerDivSec + triggerTimeOffset - horizOffsetSec;
          const v = sampleWaveform(wave, t, chState.coupling);
          const py = h / 2 - (v / chState.voltsPerDiv + chState.positionDiv) * divH;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };

      drawTrace(evaluation.ch1, scope.ch1, '#facc15');
      drawTrace(evaluation.ch2, scope.ch2, '#22d3ee');

      // Trigger level indicator line (subtle orange dashed)
      const trigCh = scope.triggerSource === 'CH1' ? scope.ch1 : scope.ch2;
      const trigPy = h / 2 - (scope.triggerLevelV / trigCh.voltsPerDiv + trigCh.positionDiv) * divH;
      if (trigPy >= 0 && trigPy <= h) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, trigPy);
        ctx.lineTo(w, trigPy);
        ctx.stroke();
        ctx.restore();
      }

      // Manual Cursors (X1, X2, Y1, Y2)
      if (scope.cursorsEnabled) {
        ctx.save();
        ctx.setLineDash([5, 3]);
        ctx.lineWidth = 1.25;

        const x1Px = ((scope.cursorX1Div + 5) / 10) * w;
        const x2Px = ((scope.cursorX2Div + 5) / 10) * w;
        const y1Py = ((4 - scope.cursorY1Div) / 8) * h;
        const y2Py = ((4 - scope.cursorY2Div) / 8) * h;

        ctx.strokeStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(x1Px, 0);
        ctx.lineTo(x1Px, h);
        ctx.moveTo(x2Px, 0);
        ctx.lineTo(x2Px, h);
        ctx.stroke();

        ctx.strokeStyle = '#a78bfa';
        ctx.beginPath();
        ctx.moveTo(0, y1Py);
        ctx.lineTo(w, y1Py);
        ctx.moveTo(0, y2Py);
        ctx.lineTo(w, y2Py);
        ctx.stroke();
        ctx.restore();
      }

      // Trigger status badge
      ctx.fillStyle = isTriggered ? 'rgba(16, 185, 129, 0.85)' : 'rgba(245, 158, 11, 0.85)';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(isTriggered ? 'TRIG: LOCKED' : 'TRIG: AUTO/UNSTABLE', 10, 18);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.fillText(`Span: ${(totalTimeSpan * 1e3).toFixed(2)} ms`, w - 125, 18);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [scope, evaluation]);

  const handleAutoSet = () => {
    if (isExamMode) return;
    const freq = Math.max(100, evaluation.ch1.frequencyHz || 1000);
    const idealTimePerDiv = (2 / freq) / 10; // ~2 cycles across 10 divs
    const bestTime =
      TIME_STEPS.find((s) => s >= idealTimePerDiv) ?? TIME_STEPS[TIME_STEPS.length - 1];

    const pickVolts = (vpp: number) => {
      const ideal = Math.max(0.01, vpp / 4);
      return VOLTS_STEPS.find((s) => s >= ideal) ?? 5;
    };

    onChange((prev) => ({
      ...prev,
      timePerDivSec: bestTime,
      horizPosDiv: 0,
      triggerSource: 'CH1',
      triggerLevelV: 0,
      ch1: {
        ...prev.ch1,
        enabled: true,
        coupling: Math.abs(evaluation.ch1.dcOffsetV) > 0.5 ? 'AC' : prev.ch1.coupling,
        voltsPerDiv: pickVolts(evaluation.ch1.amplitudeVpp || 2),
        positionDiv: 0,
      },
      ch2: {
        ...prev.ch2,
        enabled: true,
        coupling: Math.abs(evaluation.ch2.dcOffsetV) > 0.5 ? 'AC' : prev.ch2.coupling,
        voltsPerDiv: pickVolts(evaluation.ch2.amplitudeVpp || 2),
        positionDiv: 0,
      },
    }));
  };

  const stepIndex = (arr: number[], current: number, delta: number) => {
    let idx = arr.findIndex((v) => Math.abs(v - current) < 1e-9);
    if (idx === -1) idx = 0;
    const next = Math.max(0, Math.min(arr.length - 1, idx + delta));
    return arr[next];
  };

  const deltaTauSec = Math.abs(scope.cursorX2Div - scope.cursorX1Div) * scope.timePerDivSec;
  const deltaVCh1 = Math.abs(scope.cursorY2Div - scope.cursorY1Div) * scope.ch1.voltsPerDiv;
  const deltaVCh2 = Math.abs(scope.cursorY2Div - scope.cursorY1Div) * scope.ch2.voltsPerDiv;

  return (
    <div className="flex flex-col gap-2 bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-sm font-bold tracking-wide text-slate-100">
            DIGITAL STORAGE OSCILLOSCOPE (60 FPS)
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onChange((p) => ({ ...p, cursorsEnabled: !p.cursorsEnabled }))}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
              scope.cursorsEnabled
                ? 'bg-pink-600/30 text-pink-300 border border-pink-500/50'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Cursors
          </button>

          <button
            onClick={handleAutoSet}
            disabled={isExamMode}
            title={isExamMode ? 'Auto-Set dikunci pada Mode Simulasi Responsi' : 'Auto-Set skala osiloskop'}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition ${
              isExamMode
                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
            }`}
          >
            {isExamMode ? <Lock className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
            Auto-Set
          </button>
        </div>
      </div>

      {/* Canvas Screen */}
      <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={600}
          height={320}
          className="w-full h-auto block"
        />
        {scope.cursorsEnabled && (
          <div className="bg-slate-900/90 border-t border-slate-800 px-3 py-1.5 flex flex-wrap gap-4 text-[11px] font-mono">
            <span className="text-pink-300">
              Δτ = {(deltaTauSec * 1e6).toFixed(2)} µs ({(deltaTauSec * 1e3).toFixed(3)} ms)
            </span>
            <span className="text-yellow-300">ΔV(CH1) = {deltaVCh1.toFixed(3)} V</span>
            <span className="text-cyan-300">ΔV(CH2) = {deltaVCh2.toFixed(3)} V</span>
          </div>
        )}
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
        {/* CH1 Controls */}
        <ChannelControlBox
          label="CH1 (Input)"
          colorClass="border-yellow-500/40 text-yellow-300"
          ch={scope.ch1}
          onUpdate={(patch) =>
            onChange((p) => ({ ...p, ch1: { ...p.ch1, ...patch } }))
          }
          onStepVolts={(d) =>
            onChange((p) => ({
              ...p,
              ch1: { ...p.ch1, voltsPerDiv: stepIndex(VOLTS_STEPS, p.ch1.voltsPerDiv, d) },
            }))
          }
        />

        {/* CH2 Controls */}
        <ChannelControlBox
          label="CH2 (Output)"
          colorClass="border-cyan-500/40 text-cyan-300"
          ch={scope.ch2}
          onUpdate={(patch) =>
            onChange((p) => ({ ...p, ch2: { ...p.ch2, ...patch } }))
          }
          onStepVolts={(d) =>
            onChange((p) => ({
              ...p,
              ch2: { ...p.ch2, voltsPerDiv: stepIndex(VOLTS_STEPS, p.ch2.voltsPerDiv, d) },
            }))
          }
        />

        {/* Horizontal & Trigger */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-bold text-slate-300">
            <span>TIMEBASE & TRIGGER</span>
            <button
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  horizPosDiv: 0,
                  triggerLevelV: 0,
                }))
              }
              className="text-slate-400 hover:text-white cursor-pointer"
              title="Reset Position & Trigger"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center justify-between bg-slate-900 rounded px-2 py-1">
            <span className="text-slate-400">Time/Div</span>
            <div className="flex items-center gap-1.5 font-mono">
              <button
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    timePerDivSec: stepIndex(TIME_STEPS, p.timePerDivSec, -1),
                  }))
                }
                className="px-1.5 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
              >
                -
              </button>
              <span className="w-12 text-center text-slate-100">
                {formatStep(scope.timePerDivSec, 's')}
              </span>
              <button
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    timePerDivSec: stepIndex(TIME_STEPS, p.timePerDivSec, 1),
                  }))
                }
                className="px-1.5 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Src</span>
            <div className="flex gap-1">
              {(['CH1', 'CH2'] as const).map((src) => (
                <button
                  key={src}
                  onClick={() => onChange((p) => ({ ...p, triggerSource: src }))}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                    scope.triggerSource === src
                      ? 'bg-orange-500/30 text-orange-300 border border-orange-500/50'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {src}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  triggerSlope: p.triggerSlope === 'RISING' ? 'FALLING' : 'RISING',
                }))
              }
              className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px] cursor-pointer"
            >
              {scope.triggerSlope === 'RISING' ? '↗ Rise' : '↘ Fall'}
            </button>
          </div>

          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Trig Lvl</span>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.1}
              value={scope.triggerLevelV}
              onChange={(e) =>
                onChange((p) => ({ ...p, triggerLevelV: Number(e.target.value) }))
              }
              className="w-24 accent-orange-400"
            />
            <span className="font-mono w-11 text-right">{scope.triggerLevelV.toFixed(1)}V</span>
          </label>
        </div>
      </div>

      {/* Cursor Sliders when active */}
      {scope.cursorsEnabled && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-slate-950/80 border border-slate-800 rounded-lg p-2 text-[11px]">
          <label className="flex flex-col gap-0.5">
            <span className="text-pink-300 font-mono">X1: {scope.cursorX1Div.toFixed(2)} div</span>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.05}
              value={scope.cursorX1Div}
              onChange={(e) =>
                onChange((p) => ({ ...p, cursorX1Div: Number(e.target.value) }))
              }
              className="accent-pink-400"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-pink-300 font-mono">X2: {scope.cursorX2Div.toFixed(2)} div</span>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.05}
              value={scope.cursorX2Div}
              onChange={(e) =>
                onChange((p) => ({ ...p, cursorX2Div: Number(e.target.value) }))
              }
              className="accent-pink-400"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-violet-300 font-mono">Y1: {scope.cursorY1Div.toFixed(2)} div</span>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.05}
              value={scope.cursorY1Div}
              onChange={(e) =>
                onChange((p) => ({ ...p, cursorY1Div: Number(e.target.value) }))
              }
              className="accent-violet-400"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-violet-300 font-mono">Y2: {scope.cursorY2Div.toFixed(2)} div</span>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.05}
              value={scope.cursorY2Div}
              onChange={(e) =>
                onChange((p) => ({ ...p, cursorY2Div: Number(e.target.value) }))
              }
              className="accent-violet-400"
            />
          </label>
        </div>
      )}
    </div>
  );
};

interface ChannelBoxProps {
  label: string;
  colorClass: string;
  ch: OscilloscopeState['ch1'];
  onUpdate: (patch: Partial<OscilloscopeState['ch1']>) => void;
  onStepVolts: (delta: number) => void;
}

const ChannelControlBox: React.FC<ChannelBoxProps> = ({
  label,
  colorClass,
  ch,
  onUpdate,
  onStepVolts,
}) => {
  return (
    <div className={`bg-slate-950/70 border ${colorClass} rounded-lg p-2 flex flex-col gap-1.5`}>
      <div className="flex items-center justify-between">
        <span className="font-bold">{label}</span>
        <button
          onClick={() => onUpdate({ enabled: !ch.enabled })}
          className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
            ch.enabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {ch.enabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="flex items-center justify-between bg-slate-900 rounded px-2 py-1">
        <span className="text-slate-400">Volts/Div</span>
        <div className="flex items-center gap-1.5 font-mono">
          <button
            onClick={() => onStepVolts(-1)}
            className="px-1.5 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
          >
            -
          </button>
          <span className="w-12 text-center text-slate-100">
            {formatStep(ch.voltsPerDiv, 'V')}
          </span>
          <button
            onClick={() => onStepVolts(1)}
            className="px-1.5 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1">
        <span className="text-slate-400">Coupling</span>
        <div className="flex gap-1">
          {(['AC', 'DC', 'GND'] as CouplingMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onUpdate({ coupling: mode })}
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                ch.coupling === mode
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center justify-between gap-2">
        <span className="text-slate-400">Pos</span>
        <input
          type="range"
          min={-4}
          max={4}
          step={0.1}
          value={ch.positionDiv}
          onChange={(e) => onUpdate({ positionDiv: Number(e.target.value) })}
          className="w-24 accent-sky-400"
        />
        <span className="font-mono w-10 text-right">{ch.positionDiv.toFixed(1)}</span>
      </label>
    </div>
  );
};
