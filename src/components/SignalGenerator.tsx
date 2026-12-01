import React from 'react';
import { SignalGeneratorState } from '../types/lab';
import { Radio } from 'lucide-react';

interface SignalGeneratorProps {
  sigGen: SignalGeneratorState;
  onChange: React.Dispatch<React.SetStateAction<SignalGeneratorState>>;
}

export const SignalGenerator: React.FC<SignalGeneratorProps> = ({ sigGen, onChange }) => {
  // Coarse step changes by 100 Hz / 1 kHz, Fine step changes by 10 Hz / 1 Hz
  const nudgeFreq = (deltaHz: number) => {
    onChange((p) => ({
      ...p,
      frequencyHz: Math.max(100, Math.min(100000, Math.round(p.frequencyHz + deltaHz))),
    }));
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col gap-2.5 shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-bold tracking-wide text-slate-100">
            SIGNAL GENERATOR (DUAL-CH + AM)
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onChange((p) => ({ ...p, ch1On: !p.ch1On }))}
            className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
              sigGen.ch1On ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            CH1 {sigGen.ch1On ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => onChange((p) => ({ ...p, ch2On: !p.ch2On }))}
            className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
              sigGen.ch2On ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            CH2 {sigGen.ch2On ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => onChange((p) => ({ ...p, amEnabled: !p.amEnabled }))}
            className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
              sigGen.amEnabled
                ? 'bg-purple-500 text-white'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            AM {sigGen.amEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Digital Readout */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between font-mono">
        <div>
          <div className="text-[10px] text-slate-500 uppercase">Frequency</div>
          <div className="text-lg font-bold text-emerald-400">
            {sigGen.frequencyHz >= 1000
              ? `${(sigGen.frequencyHz / 1000).toPrecision(4)} kHz`
              : `${sigGen.frequencyHz} Hz`}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-slate-500 uppercase">Vpp / Offset</div>
          <div className="text-sm font-semibold text-amber-300">
            {sigGen.amplitudeVpp.toFixed(2)} Vpp | {sigGen.dcOffsetV >= 0 ? '+' : ''}
            {sigGen.dcOffsetV.toFixed(1)} V
          </div>
        </div>
      </div>

      {/* Frequency Coarse + Fine */}
      <div className="flex flex-col gap-1 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-400">Coarse (Log)</span>
          <input
            type="range"
            min={Math.log10(100)}
            max={Math.log10(100000)}
            step={0.005}
            value={Math.log10(sigGen.frequencyHz)}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                frequencyHz: Math.round(Math.pow(10, Number(e.target.value))),
              }))
            }
            className="flex-1 accent-emerald-400"
          />
          <input
            type="number"
            min={100}
            max={100000}
            value={sigGen.frequencyHz}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                frequencyHz: Math.max(100, Math.min(100000, Number(e.target.value) || 100)),
              }))
            }
            className="w-20 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-emerald-300"
          />
        </div>

        <div className="flex items-center justify-between gap-1 text-[11px]">
          <span className="text-slate-400">Fine Tune:</span>
          <div className="flex gap-1 font-mono">
            {[-500, -50, -10, 10, 50, 500].map((d) => (
              <button
                key={d}
                onClick={() => nudgeFreq(d)}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Amplitude, Offset, Phase */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <label className="bg-slate-950/70 border border-slate-800 rounded p-1.5 flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="text-slate-400">Amp (Vpp)</span>
            <span className="font-mono text-amber-300">{sigGen.amplitudeVpp.toFixed(1)}V</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={10}
            step={0.1}
            value={sigGen.amplitudeVpp}
            onChange={(e) =>
              onChange((p) => ({ ...p, amplitudeVpp: Number(e.target.value) }))
            }
            className="accent-amber-400"
          />
        </label>

        <label className="bg-slate-950/70 border border-slate-800 rounded p-1.5 flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="text-slate-400">DC Offset</span>
            <span className="font-mono text-sky-300">{sigGen.dcOffsetV.toFixed(1)}V</span>
          </div>
          <input
            type="range"
            min={-5}
            max={5}
            step={0.5}
            value={sigGen.dcOffsetV}
            onChange={(e) =>
              onChange((p) => ({ ...p, dcOffsetV: Number(e.target.value) }))
            }
            className="accent-sky-400"
          />
        </label>

        <label className="bg-slate-950/70 border border-slate-800 rounded p-1.5 flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="text-slate-400">Phase CH2</span>
            <span className="font-mono text-cyan-300">{sigGen.phaseDeg}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={15}
            value={sigGen.phaseDeg}
            onChange={(e) =>
              onChange((p) => ({ ...p, phaseDeg: Number(e.target.value) }))
            }
            className="accent-cyan-400"
          />
        </label>
      </div>

      {sigGen.amEnabled && (
        <div className="bg-purple-950/30 border border-purple-500/40 rounded px-2.5 py-1.5 flex items-center justify-between text-[11px] text-purple-200">
          <span>Modulasi AM Aktif:</span>
          <span className="font-mono">
            m_ind = {(sigGen.amModIndex * 100).toFixed(0)}% | f_mod ={' '}
            {(sigGen.amModFreqHz / 1000).toFixed(1)} kHz
          </span>
        </div>
      )}
    </div>
  );
};
