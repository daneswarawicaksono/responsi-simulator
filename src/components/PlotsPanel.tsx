import React, { useMemo, useState } from 'react';
import { ComponentKind, ExperimentId, LabComponent } from '../types/lab';
import { computeLinearRegression } from '../engine/physics';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface PlotsPanelProps {
  experimentId: ExperimentId;
  rows: Record<string, string>[];
  components: Record<ComponentKind, LabComponent>;
}

const PlotsPanel: React.FC<PlotsPanelProps> = ({ experimentId, rows, components }) => {
  const [bbTypeGuess, setBbTypeGuess] = useState<'RC' | 'RL'>('RC');

  const overlayData = useMemo(() => {
    if (experimentId !== 'U4_1A') return [];
    return rows.map((r) => ({
      logF: Number(r.logF) || 0,
      iOut220: r.iOut220 ? Number(r.iOut220.replace(',', '.')) : null,
      iOut330: r.iOut330 ? Number(r.iOut330.replace(',', '.')) : null,
      phi220: r.phi220 ? Number(r.phi220.replace(',', '.')) : null,
      phi330: r.phi330 ? Number(r.phi330.replace(',', '.')) : null,
    }));
  }, [experimentId, rows]);

  const regressionData = useMemo(() => {
    if (experimentId !== 'U4_3') return null;
    const pts = rows
      .map((r) => ({
        x: Number((r.xVal || '').replace(',', '.')),
        y: Number((r.yVal || '').replace(',', '.')),
      }))
      .filter((p) => !Number.isNaN(p.x) && !Number.isNaN(p.y) && p.y > 0);

    if (pts.length < 2) return { pts, reg: null, estR: 0, estReactive: 0, bestFit: [] };
    const reg = computeLinearRegression(pts);
    const rLoad = components.RL1K.actualValue;
    const estR = Math.max(0, Math.sqrt(Math.max(0, reg.interceptC)) - rLoad);
    const estReactive =
      bbTypeGuess === 'RC'
        ? reg.slopeM > 0
          ? 1 / Math.sqrt(reg.slopeM)
          : 0
        : reg.slopeM > 0
        ? Math.sqrt(reg.slopeM)
        : 0;

    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const bestFit = [
      { x: minX, y: reg.slopeM * minX + reg.interceptC },
      { x: maxX, y: reg.slopeM * maxX + reg.interceptC },
    ];
    return { pts, reg, estR, estReactive, bestFit };
  }, [experimentId, rows, components.RL1K.actualValue, bbTypeGuess]);

  if (experimentId === 'U4_1A') {
    return (
      <>
        <div className="text-slate-300 font-semibold">
          Overlay Bode Plot RLC Seri: I_OUT vs log₁₀(f) & φ vs log₁₀(f)
        </div>
        <div className="h-52 bg-slate-950 border border-slate-800 rounded-lg p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={overlayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="logF" stroke="#94a3b8" fontSize={10} />
              <YAxis stroke="#94a3b8" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
              <Legend />
              <Line type="monotone" dataKey="iOut220" name="IOUT (220Ω)" stroke="#facc15" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="iOut330" name="IOUT (330Ω)" stroke="#22d3ee" strokeWidth={2} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="h-52 bg-slate-950 border border-slate-800 rounded-lg p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={overlayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="logF" stroke="#94a3b8" fontSize={10} />
              <YAxis stroke="#94a3b8" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
              <Legend />
              <Line type="monotone" dataKey="phi220" name="φ (220Ω)" stroke="#f472b6" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="phi330" name="φ (330Ω)" stroke="#34d399" strokeWidth={2} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </>
    );
  }

  if (experimentId === 'U4_3' && regressionData) {
    return (
      <>
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-200">
            Regresi Linear Blackbox: y = (V_IN / I_RL)² vs x
          </span>
          <div className="flex gap-1">
            {(['RC', 'RL'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setBbTypeGuess(t)}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                  bbTypeGuess === t ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Asumsi {t}
              </button>
            ))}
          </div>
        </div>
        <div className="h-56 bg-slate-950 border border-slate-800 rounded-lg p-2">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" dataKey="x" name="x" stroke="#94a3b8" fontSize={10} />
              <YAxis type="number" dataKey="y" name="y" stroke="#94a3b8" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
              <Scatter name="Data Eksperimen" data={regressionData.pts} fill="#22d3ee" />
              <Scatter name="Best-Fit" data={regressionData.bestFit} line={{ stroke: '#facc15', strokeWidth: 2 }} fill="#facc15" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        {regressionData.reg ? (
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 font-mono grid grid-cols-2 gap-2">
            <div>Slope m = {regressionData.reg.slopeM.toExponential(3)}</div>
            <div>Intercept c = {regressionData.reg.interceptC.toExponential(3)}</div>
            <div className="text-emerald-300">Est. R = {regressionData.estR.toFixed(1)} Ω</div>
            <div className="text-amber-300">
              {bbTypeGuess === 'RC'
                ? `Est. C = ${(regressionData.estReactive * 1e6).toFixed(3)} µF`
                : `Est. L = ${(regressionData.estReactive * 1e3).toFixed(2)} mH`}
            </div>
          </div>
        ) : (
          <div className="text-slate-400">
            Isi minimal 2 baris kolom x dan y pada Lembar Kerja untuk menghitung regresi linear.
          </div>
        )}
      </>
    );
  }

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 text-slate-400">
      Grafik Overlay Bode Plot tersedia khusus pada <strong>Unit IV Percobaan 1A</strong>, dan Grafik Regresi Linear tersedia pada <strong>Unit IV Percobaan 3 (Blackbox)</strong>.
    </div>
  );
};

export default PlotsPanel;
