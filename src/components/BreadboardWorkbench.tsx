import React, { useState } from 'react';
import {
  BreadboardPlacement,
  BufferBoardState,
  CircuitEvaluation,
  ComponentKind,
  ExperimentId,
  LabComponent,
  PowerSupplyState,
  ProbeConnections,
  WireConnection,
} from '../types/lab';
import { getBaseStripId } from '../engine/circuitValidator';
import { AlertTriangle, Cable, Cpu, Power, Trash2, Wand2 } from 'lucide-react';

type ActiveTool =
  | { type: 'COMPONENT'; componentId: ComponentKind }
  | { type: 'WIRE' }
  | { type: 'OSC_CH1_POS' }
  | { type: 'OSC_CH1_GND' }
  | { type: 'OSC_CH2_POS' }
  | { type: 'OSC_CH2_GND' }
  | { type: 'SIG_CH1_POS' }
  | { type: 'SIG_CH2_POS' };

interface BreadboardWorkbenchProps {
  components: Record<ComponentKind, LabComponent>;
  placements: BreadboardPlacement[];
  onPlacementsChange: React.Dispatch<React.SetStateAction<BreadboardPlacement[]>>;
  wires: WireConnection[];
  onWiresChange: React.Dispatch<React.SetStateAction<WireConnection[]>>;
  probes: ProbeConnections;
  onProbesChange: React.Dispatch<React.SetStateAction<ProbeConnections>>;
  psu: PowerSupplyState;
  onPsuChange: React.Dispatch<React.SetStateAction<PowerSupplyState>>;
  buffer: BufferBoardState;
  onBufferChange: React.Dispatch<React.SetStateAction<BufferBoardState>>;
  evaluation: CircuitEvaluation;
  isExamMode: boolean;
  activeExperimentId: ExperimentId;
}

const COLS = Array.from({ length: 16 }, (_, i) => i + 1);
const TOP_ROWS = ['A', 'B', 'C', 'D', 'E'];
const BOT_ROWS = ['F', 'G', 'H', 'I', 'J'];

const COMP_COLORS: Record<LabComponent['category'], string> = {
  R: 'bg-amber-600/80 border-amber-300 text-white',
  C: 'bg-sky-600/80 border-sky-300 text-white',
  L: 'bg-emerald-600/80 border-emerald-300 text-white',
  BLACKBOX: 'bg-purple-700/90 border-purple-300 text-white',
};

export const BreadboardWorkbench: React.FC<BreadboardWorkbenchProps> = ({
  components,
  placements,
  onPlacementsChange,
  wires,
  onWiresChange,
  probes,
  onProbesChange,
  psu,
  onPsuChange,
  buffer,
  onBufferChange,
  evaluation,
  isExamMode,
  activeExperimentId,
}) => {
  const [tool, setTool] = useState<ActiveTool>({ type: 'WIRE' });
  const [pendingPin, setPendingPin] = useState<string | null>(null);
  const [hoverStrip, setHoverStrip] = useState<string | null>(null);

  const handlePinClick = (pinId: string) => {
    if (tool.type === 'COMPONENT') {
      if (!pendingPin) {
        setPendingPin(pinId);
      } else if (pendingPin !== pinId) {
        onPlacementsChange((prev) => [
          ...prev.filter((p) => p.componentId !== tool.componentId),
          { componentId: tool.componentId, pinA: pendingPin, pinB: pinId },
        ]);
        setPendingPin(null);
      } else {
        setPendingPin(null);
      }
      return;
    }

    if (tool.type === 'WIRE') {
      if (!pendingPin) {
        setPendingPin(pinId);
      } else if (pendingPin !== pinId) {
        onWiresChange((prev) => [
          ...prev,
          { id: `${pendingPin}-${pinId}-${Date.now()}`, from: pendingPin, to: pinId, color: '#fb923c' },
        ]);
        setPendingPin(null);
      } else {
        setPendingPin(null);
      }
      return;
    }

    // Probe placement
    if (tool.type === 'OSC_CH1_POS') onProbesChange((p) => ({ ...p, oscCh1Pos: pinId }));
    if (tool.type === 'OSC_CH1_GND') onProbesChange((p) => ({ ...p, oscCh1Gnd: pinId }));
    if (tool.type === 'OSC_CH2_POS') onProbesChange((p) => ({ ...p, oscCh2Pos: pinId }));
    if (tool.type === 'OSC_CH2_GND') onProbesChange((p) => ({ ...p, oscCh2Gnd: pinId }));
    if (tool.type === 'SIG_CH1_POS') onProbesChange((p) => ({ ...p, sigGenCh1Pos: pinId, bufferVin1: false }));
    if (tool.type === 'SIG_CH2_POS') onProbesChange((p) => ({ ...p, sigGenCh2Pos: pinId, bufferVin1: false }));
  };

  const applyGuidedPreset = () => {
    if (isExamMode) return;
    setPendingPin(null);

    if (activeExperimentId === 'U3_1B') {
      onPlacementsChange([]);
      onWiresChange([]);
      onProbesChange({
        sigGenCh1Pos: 'A1',
        sigGenCh1Gnd: 'GND_TOP_1',
        sigGenCh2Pos: 'A8',
        sigGenCh2Gnd: 'GND_TOP_2',
        bufferVin1: false,
        oscCh1Pos: 'B1',
        oscCh1Gnd: 'GND_TOP_3',
        oscCh2Pos: 'B8',
        oscCh2Gnd: 'GND_TOP_4',
      });
      return;
    }

    onPsuChange({ enabled: true, voltageV: 15 });
    onBufferChange({ switchPos: 'VIN1' });

    if (activeExperimentId === 'U3_2A' || activeExperimentId === 'U3_2B') {
      onPlacementsChange([
        { componentId: 'C01U', pinA: 'A2', pinB: 'A7' },
        { componentId: 'R220', pinA: 'B7', pinB: 'GND_TOP_8' },
      ]);
      onWiresChange([{ id: 'w1', from: 'BUFFER_VOUT1', to: 'E2', color: '#fb923c' }]);
    } else if (activeExperimentId === 'U3_3A' || activeExperimentId === 'U3_3B') {
      onPlacementsChange([
        { componentId: 'L33M_A', pinA: 'A2', pinB: 'A6' },
        { componentId: 'L33M_B', pinA: 'B6', pinB: 'B10' },
        { componentId: 'R220', pinA: 'C10', pinB: 'GND_TOP_11' },
      ]);
      onWiresChange([{ id: 'w1', from: 'BUFFER_VOUT1', to: 'E2', color: '#fb923c' }]);
    } else if (activeExperimentId === 'U4_1A' || activeExperimentId === 'U4_1B') {
      onPlacementsChange([
        { componentId: 'L33M_A', pinA: 'A2', pinB: 'A5' },
        { componentId: 'L33M_B', pinA: 'B5', pinB: 'B8' },
        { componentId: 'C01U', pinA: 'C8', pinB: 'C11' },
        { componentId: 'R220', pinA: 'D11', pinB: 'GND_TOP_12' },
      ]);
      onWiresChange([{ id: 'w1', from: 'BUFFER_VOUT1', to: 'E2', color: '#fb923c' }]);
    } else if (activeExperimentId === 'U4_2') {
      onPlacementsChange([
        { componentId: 'R330', pinA: 'A2', pinB: 'A7' },
        { componentId: 'C1U', pinA: 'B7', pinB: 'GND_TOP_8' },
      ]);
      onWiresChange([{ id: 'w1', from: 'BUFFER_VOUT1', to: 'E2', color: '#fb923c' }]);
    } else if (activeExperimentId === 'U4_3') {
      onPlacementsChange([
        { componentId: 'BLACKBOX', pinA: 'A2', pinB: 'A7' },
        { componentId: 'RL1K', pinA: 'B7', pinB: 'GND_TOP_8' },
      ]);
      onWiresChange([{ id: 'w1', from: 'BUFFER_VOUT1', to: 'E2', color: '#fb923c' }]);
    }

    onProbesChange({
      sigGenCh1Pos: null,
      sigGenCh1Gnd: 'GND_TOP_1',
      sigGenCh2Pos: null,
      sigGenCh2Gnd: null,
      bufferVin1: true,
      oscCh1Pos: 'D2',
      oscCh1Gnd: 'GND_TOP_2',
      oscCh2Pos: activeExperimentId === 'U4_1A' || activeExperimentId === 'U4_1B' ? 'E11' : 'E7',
      oscCh2Gnd: 'GND_TOP_3',
    });
  };

  const clearBoard = () => {
    onPlacementsChange([]);
    onWiresChange([]);
    onProbesChange({
      sigGenCh1Pos: null,
      sigGenCh1Gnd: 'GND_TOP_1',
      sigGenCh2Pos: null,
      sigGenCh2Gnd: null,
      bufferVin1: true,
      oscCh1Pos: null,
      oscCh1Gnd: null,
      oscCh2Pos: null,
      oscCh2Gnd: null,
    });
    setPendingPin(null);
  };

  const getPinBadges = (pinId: string) => {
    const badges: { label: string; color: string }[] = [];
    if (probes.oscCh1Pos === pinId) badges.push({ label: '1+', color: 'bg-yellow-400 text-slate-950' });
    if (probes.oscCh1Gnd === pinId) badges.push({ label: '1G', color: 'bg-slate-950 text-yellow-300 border border-yellow-400' });
    if (probes.oscCh2Pos === pinId) badges.push({ label: '2+', color: 'bg-cyan-400 text-slate-950' });
    if (probes.oscCh2Gnd === pinId) badges.push({ label: '2G', color: 'bg-slate-950 text-cyan-300 border border-cyan-400' });
    if (probes.sigGenCh1Pos === pinId) badges.push({ label: 'S1', color: 'bg-amber-500 text-slate-950' });
    if (probes.sigGenCh2Pos === pinId) badges.push({ label: 'S2', color: 'bg-indigo-400 text-slate-950' });
    return badges;
  };

  const renderHole = (pinId: string, isGndRail = false) => {
    const strip = getBaseStripId(pinId);
    const isHighlighted = hoverStrip === strip;
    const isPending = pendingPin === pinId;
    const badges = getPinBadges(pinId);
    const hasComp = placements.some((p) => p.pinA === pinId || p.pinB === pinId);
    const hasWire = wires.some((w) => w.from === pinId || w.to === pinId);

    return (
      <button
        key={pinId}
        onClick={() => handlePinClick(pinId)}
        onMouseEnter={() => setHoverStrip(strip)}
        onMouseLeave={() => setHoverStrip(null)}
        title={`Lubang ${pinId} (${strip})`}
        className={`relative w-5 h-5 rounded-sm flex items-center justify-center text-[8px] font-bold cursor-pointer transition ${
          isPending
            ? 'ring-2 ring-emerald-400 bg-emerald-500/40'
            : isHighlighted
            ? isGndRail
              ? 'bg-sky-500/40 border border-sky-400'
              : 'bg-emerald-500/30 border border-emerald-400/70'
            : isGndRail
            ? 'bg-slate-800 border border-sky-900/60 hover:border-sky-400'
            : 'bg-slate-800 border border-slate-700 hover:border-slate-400'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            hasComp ? 'bg-amber-400' : hasWire ? 'bg-orange-400' : 'bg-slate-950'
          }`}
        />
        {badges.length > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 px-1 rounded text-[8px] leading-tight ${badges[0].color}`}
          >
            {badges[0].label}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col gap-2.5 shadow-lg">
      {/* Header & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-bold tracking-wide text-slate-100">
            BREADBOARD, BUFFER & POWER SUPPLY
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {!isExamMode && (
            <button
              onClick={applyGuidedPreset}
              className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Preset Rangkaian
            </button>
          )}
          <button
            onClick={clearBoard}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 border border-slate-700 text-xs flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Safety / Validation Banners */}
      {evaluation.shortCircuitError && (
        <div className="bg-rose-950/90 border border-rose-500 text-rose-200 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 animate-pulse">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{evaluation.shortCircuitError}</span>
        </div>
      )}
      {!evaluation.shortCircuitError && evaluation.warnings.length > 0 && (
        <div className="bg-amber-950/60 border border-amber-500/50 text-amber-200 px-3 py-1.5 rounded-lg text-[11px] flex flex-col gap-0.5">
          {evaluation.warnings.map((w, i) => (
            <div key={i}>• {w}</div>
          ))}
        </div>
      )}

      {/* PSU & Buffer Board Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
        {/* DC Power Supply */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200">DC POWER SUPPLY</span>
            <button
              onClick={() => onPsuChange((p) => ({ ...p, enabled: !p.enabled }))}
              className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                psu.enabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Power className="w-3 h-3" />
              {psu.enabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={psu.voltageV}
              onChange={(e) => onPsuChange((p) => ({ ...p, voltageV: Number(e.target.value) }))}
              className="flex-1 accent-emerald-400"
            />
            <span
              className={`font-mono font-bold px-2 py-0.5 rounded ${
                psu.enabled && Math.abs(psu.voltageV - 15) < 0.15
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-600/50'
                  : 'bg-amber-950 text-amber-300 border border-amber-600/50'
              }`}
            >
              {psu.voltageV.toFixed(1)} V
            </span>
          </div>
        </div>

        {/* Buffer Circuit Board */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200">BUFFER BOARD</span>
            <button
              onClick={() =>
                onProbesChange((p) => ({ ...p, bufferVin1: !p.bufferVin1 }))
              }
              className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                probes.bufferVin1
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              BNC VIN1: {probes.bufferVin1 ? 'Terhubung' : 'Putus'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {(['VIN1', 'VIN2'] as const).map((sw) => (
                <button
                  key={sw}
                  onClick={() => onBufferChange({ switchPos: sw })}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                    buffer.switchPos === sw
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  SW: {sw}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => handlePinClick('BUFFER_VOUT1')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer border ${
                  pendingPin === 'BUFFER_VOUT1'
                    ? 'bg-emerald-600 text-white border-emerald-300'
                    : 'bg-slate-800 text-amber-300 border-amber-500/40 hover:bg-slate-700'
                }`}
              >
                Vout 1
              </button>
              <button
                onClick={() => handlePinClick('BUFFER_GND')}
                className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-sky-300 border border-sky-500/40 hover:bg-slate-700 cursor-pointer"
              >
                GND
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tool & Component Tray */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <button
          onClick={() => {
            setTool({ type: 'WIRE' });
            setPendingPin(null);
          }}
          className={`px-2 py-1 rounded font-semibold flex items-center gap-1 cursor-pointer ${
            tool.type === 'WIRE'
              ? 'bg-orange-500 text-slate-950'
              : 'bg-slate-800 text-slate-300 border border-slate-700'
          }`}
        >
          <Cable className="w-3 h-3" />
          Jumper
        </button>

        {(
          [
            ['OSC_CH1_POS', 'CH1 (+)'],
            ['OSC_CH1_GND', 'CH1 GND'],
            ['OSC_CH2_POS', 'CH2 (+)'],
            ['OSC_CH2_GND', 'CH2 GND'],
          ] as const
        ).map(([tType, label]) => (
          <button
            key={tType}
            onClick={() => {
              setTool({ type: tType });
              setPendingPin(null);
            }}
            className={`px-2 py-1 rounded font-semibold cursor-pointer ${
              tool.type === tType
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            {label}
          </button>
        ))}

        <span className="text-slate-500 mx-1">|</span>

        {(Object.keys(components) as ComponentKind[]).map((id) => {
          const comp = components[id];
          const isPlaced = placements.some((p) => p.componentId === id);
          const selected = tool.type === 'COMPONENT' && tool.componentId === id;
          return (
            <button
              key={id}
              onClick={() => {
                setTool({ type: 'COMPONENT', componentId: id });
                setPendingPin(null);
              }}
              className={`px-2 py-1 rounded font-semibold cursor-pointer border transition ${
                selected
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : isPlaced
                  ? 'bg-slate-800/50 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {comp.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Status hint */}
      <div className="text-[11px] text-slate-400">
        {pendingPin ? (
          <span className="text-emerald-300 font-semibold">
            Pin awal dipilih: {pendingPin}. Klik lubang tujuan di breadboard...
          </span>
        ) : tool.type === 'COMPONENT' ? (
          <span>Klik 2 lubang di breadboard untuk memasang {components[tool.componentId].name}.</span>
        ) : tool.type === 'WIRE' ? (
          <span>Klik 2 titik (misal Vout 1 → E2) untuk menghubungkan kabel jumper.</span>
        ) : (
          <span>Klik lubang breadboard untuk menempelkan probe.</span>
        )}
      </div>

      {/* Breadboard Grid */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 overflow-x-auto">
        <div className="min-w-[420px] flex flex-col gap-1.5">
          {/* Top GND Rail */}
          <div className="flex items-center gap-1">
            <span className="w-8 text-[10px] font-mono text-sky-400 font-bold">GND-</span>
            <div className="flex gap-1">{COLS.map((c) => renderHole(`GND_TOP_${c}`, true))}</div>
          </div>

          <div className="border-t border-slate-800 my-0.5" />

          {/* Top 5-hole strips A-E */}
          {TOP_ROWS.map((row) => (
            <div key={row} className="flex items-center gap-1">
              <span className="w-8 text-[10px] font-mono text-slate-500">{row}</span>
              <div className="flex gap-1">{COLS.map((c) => renderHole(`${row}${c}`))}</div>
            </div>
          ))}

          {/* Center IC trench */}
          <div className="flex items-center gap-1 py-0.5">
            <span className="w-8" />
            <div className="flex gap-1 text-[9px] font-mono text-slate-500">
              {COLS.map((c) => (
                <span key={c} className="w-5 text-center">
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom 5-hole strips F-J */}
          {BOT_ROWS.map((row) => (
            <div key={row} className="flex items-center gap-1">
              <span className="w-8 text-[10px] font-mono text-slate-500">{row}</span>
              <div className="flex gap-1">{COLS.map((c) => renderHole(`${row}${c}`))}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Placements & Wires List */}
      {(placements.length > 0 || wires.length > 0) && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {placements.map((p) => (
            <span
              key={p.componentId}
              className={`px-2 py-0.5 rounded border flex items-center gap-1.5 ${
                COMP_COLORS[components[p.componentId].category]
              }`}
            >
              {components[p.componentId].shortLabel} ({p.pinA}–{p.pinB})
              <button
                onClick={() =>
                  onPlacementsChange((prev) => prev.filter((x) => x.componentId !== p.componentId))
                }
                className="hover:text-rose-200 font-bold cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
          {wires.map((w) => (
            <span
              key={w.id}
              className="px-2 py-0.5 rounded bg-orange-950/60 border border-orange-500/40 text-orange-200 flex items-center gap-1.5"
            >
              Wire ({w.from}→{w.to})
              <button
                onClick={() => onWiresChange((prev) => prev.filter((x) => x.id !== w.id))}
                className="hover:text-rose-200 font-bold cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
