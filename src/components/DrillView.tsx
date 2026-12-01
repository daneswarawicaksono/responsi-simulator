import React, { useEffect, useRef, useState } from 'react';
import { FLASHCARDS, WAVE_QUIZ_SCENARIOS } from '../data/drillData';
import { Layers, RotateCw, Waves } from 'lucide-react';

export const DrillView: React.FC = () => {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const scenario = WAVE_QUIZ_SCENARIOS[quizIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cols = 10;
    const rows = 8;
    const divW = w / cols;
    const divH = h / rows;

    ctx.fillStyle = '#060c14';
    ctx.fillRect(0, 0, w, h);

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

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const drawSine = (ampVpp: number, phaseDeg: number, color: string) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const omega = 2 * Math.PI * scenario.freqHz;
      const phaseRad = (phaseDeg * Math.PI) / 180;
      const timePerDivSec = scenario.timePerDivUs * 1e-6;
      for (let i = 0; i <= 400; i++) {
        const px = (i / 400) * w;
        const t = ((px / w - 0.5) * cols) * timePerDivSec;
        const v = (ampVpp / 2) * Math.sin(omega * t + phaseRad);
        const py = h / 2 - (v / scenario.voltsPerDiv) * divH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawSine(scenario.ch1AmpVpp, 0, '#facc15');
    drawSine(scenario.ch2AmpVpp, scenario.phaseDeg, '#22d3ee');
  }, [scenario]);

  return (
    <div className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Left: Flashcards */}
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold text-slate-100">
            FLASHCARDS RUMUS & KONSEP (KLIK UNTUK BALIK)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FLASHCARDS.map((card) => {
            const isFlipped = Boolean(flipped[card.id]);
            return (
              <button
                key={card.id}
                onClick={() => setFlipped((p) => ({ ...p, [card.id]: !p[card.id] }))}
                className="text-left bg-slate-950 border border-slate-800 hover:border-amber-500/60 rounded-lg p-3 flex flex-col justify-between min-h-[130px] cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                  <span>{card.category}</span>
                  <RotateCw className="w-3 h-3 text-slate-500" />
                </div>

                {!isFlipped ? (
                  <div className="text-xs font-semibold text-slate-100 my-2">{card.front}</div>
                ) : (
                  <div className="flex flex-col gap-1 my-1">
                    <div className="font-mono text-[11px] text-emerald-400 font-bold">
                      {card.formula}
                    </div>
                    <div className="text-[11px] text-slate-300">{card.back}</div>
                  </div>
                )}

                <div className="text-[10px] text-slate-500">
                  {isFlipped ? 'Klik untuk soal' : 'Klik untuk lihat rumus'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Visual Wave Recall Quiz */}
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Waves className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-slate-100">KUIS VISUAL GELOMBANG OSILOSKOP</h2>
          </div>
          <div className="flex gap-1">
            {WAVE_QUIZ_SCENARIOS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => {
                  setQuizIdx(idx);
                  setSelectedOpt(null);
                }}
                className={`px-2 py-0.5 rounded text-xs font-bold cursor-pointer ${
                  quizIdx === idx ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-mono text-amber-300">{scenario.title}</div>
        <canvas
          ref={canvasRef}
          width={520}
          height={240}
          className="w-full h-auto rounded-lg border border-slate-800"
        />

        <div className="text-xs font-semibold text-slate-200">{scenario.question}</div>

        <div className="flex flex-col gap-1.5 text-xs">
          {scenario.options.map((opt, idx) => {
            const isChosen = selectedOpt === idx;
            const isCorrect = idx === scenario.correctIndex;
            let style = 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800';
            if (selectedOpt !== null) {
              if (isCorrect) style = 'bg-emerald-950/60 border-emerald-500 text-emerald-200';
              else if (isChosen) style = 'bg-rose-950/60 border-rose-500 text-rose-200';
            }
            return (
              <button
                key={idx}
                onClick={() => setSelectedOpt(idx)}
                className={`text-left px-3 py-2 rounded-lg border cursor-pointer transition ${style}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selectedOpt !== null && (
          <div className="bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-300">
            <strong className="text-cyan-300">Pembahasan: </strong>
            {scenario.explanation}
          </div>
        )}
      </div>
    </div>
  );
};
