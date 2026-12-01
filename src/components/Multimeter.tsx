import React from 'react';
import { ComponentKind, DmmMode, DmmState, LabComponent } from '../types/lab';
import { Gauge } from 'lucide-react';

interface MultimeterProps {
  dmm: DmmState;
  onChange: React.Dispatch<React.SetStateAction<DmmState>>;
  components: Record<ComponentKind, LabComponent>;
}

const MEASURABLE_IDS: ComponentKind[] = [
  'R220',
  'R330',
  'RL1K',
  'L33M_A',
  'L33M_B',
  'C01U',
  'C1U',
];

export const Multimeter: React.FC<MultimeterProps> = ({
  dmm,
  onChange,
  components,
}) => {
  const getReadout = (): { value: string; unit: string; note?: string } => {
    if (dmm.mode === 'OFF') return { value: 'OFF', unit: '' };
    if (!dmm.selectedComponent) return { value: '----', unit: dmm.mode === 'OHM' ? 'Ω' : 'µF' };

    const comp = components[dmm.selectedComponent];
    if (dmm.mode === 'OHM') {
      if (comp.category === 'R') {
        return { value: comp.actualValue.toFixed(1), unit: 'Ω' };
      }
      if (comp.category === 'L') {
        return {
          value: (comp.rInt ?? 20).toFixed(1),
          unit: 'Ω',
          note: 'Resistansi internal DC induktor (R_int)',
        };
      }
      if (comp.category === 'C') {
        return { value: 'OL', unit: 'MΩ', note: 'Dielektrik isolator (tak hingga)' };
      }
    }

    if (dmm.mode === 'CAP') {
      if (comp.category === 'C') {
        return { value: (comp.actualValue * 1e6).toFixed(3), unit: 'µF' };
      }
      return { value: '---', unit: 'µF', note: 'Bukan kapasitor' };
    }

    return { value: '----', unit: '' };
  };

  const readout = getReadout();

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col gap-2.5 shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-yellow-400" />
          <h3 className="text-xs font-bold tracking-wide text-slate-100">
            DIGITAL MULTIMETER (DMM)
          </h3>
        </div>
        <div className="flex gap-1">
          {(['OFF', 'OHM', 'CAP'] as DmmMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onChange((p) => ({ ...p, mode: m }))}
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                dmm.mode === m
                  ? 'bg-yellow-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {m === 'OHM' ? 'Ω (Ohm)' : m === 'CAP' ? 'µF (Cap)' : 'OFF'}
            </button>
          ))}
        </div>
      </div>

      {/* LCD Display */}
      <div className="bg-lime-950/60 border border-lime-700/50 rounded-lg px-3 py-2 font-mono flex items-baseline justify-between">
        <div>
          <span className="text-2xl font-bold text-lime-300 tracking-wider">
            {readout.value}
          </span>
          <span className="ml-2 text-sm text-lime-400">{readout.unit}</span>
        </div>
        {readout.note && (
          <span className="text-[10px] text-lime-200/80 text-right max-w-[55%]">
            {readout.note}
          </span>
        )}
      </div>

      {/* Component Probe Selector */}
      <div className="flex flex-col gap-1">
        <span className="text-[11px] text-slate-400">Sentuh Probe DMM ke Komponen:</span>
        <div className="flex flex-wrap gap-1.5">
          {MEASURABLE_IDS.map((id) => {
            const comp = components[id];
            const active = dmm.selectedComponent === id;
            return (
              <button
                key={id}
                onClick={() => onChange((p) => ({ ...p, selectedComponent: id }))}
                className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition ${
                  active
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-400'
                    : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                }`}
              >
                {comp.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
