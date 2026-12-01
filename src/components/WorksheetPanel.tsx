import React, { Suspense, lazy, useState } from 'react';
import {
  ComponentKind,
  ExperimentDefinition,
  LabComponent,
} from '../types/lab';
import { FLASHCARDS } from '../data/drillData';
import { gradeWorksheet, WorksheetGradeResult } from '../engine/worksheetGrader';
import {
  BookOpen,
  ClipboardCheck,
  LineChart as LineChartIcon,
  Lock,
  Sparkles,
} from 'lucide-react';

const PlotsPanel = lazy(() => import('./PlotsPanel'));

interface WorksheetPanelProps {
  experiment: ExperimentDefinition;
  rows: Record<string, string>[];
  onRowsChange: (rows: Record<string, string>[]) => void;
  questionAnswers: Record<string, string>;
  onQuestionAnswersChange: (answers: Record<string, string>) => void;
  components: Record<ComponentKind, LabComponent>;
  isExamMode: boolean;
}

export const WorksheetPanel: React.FC<WorksheetPanelProps> = ({
  experiment,
  rows,
  onRowsChange,
  questionAnswers,
  onQuestionAnswersChange,
  components,
  isExamMode,
}) => {
  const [activeTab, setActiveTab] = useState<'worksheet' | 'plots' | 'guide'>('worksheet');
  const [checkedGrade, setCheckedGrade] = useState<WorksheetGradeResult | null>(null);
  const [showQuizFeedback, setShowQuizFeedback] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const handleCellChange = (rowIdx: number, colKey: string, value: string) => {
    const next = rows.map((r, i) => (i === rowIdx ? { ...r, [colKey]: value } : r));
    onRowsChange(next);
    setCheckedGrade(null);
  };

  const handleCheckWorksheet = () => {
    const res = gradeWorksheet(experiment, rows, components);
    setCheckedGrade(res);
    setShowQuizFeedback(true);
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col gap-2.5 shadow-lg h-full">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex gap-1.5">
          <button
            onClick={() => setActiveTab('worksheet')}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'worksheet'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Lembar Kerja & Soal
          </button>

          <button
            onClick={() => setActiveTab('plots')}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'plots'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <LineChartIcon className="w-3.5 h-3.5" />
            Grafik Overlay / Regresi
          </button>

          <button
            onClick={() => !isExamMode && setActiveTab('guide')}
            disabled={isExamMode}
            title={isExamMode ? 'Panduan & Rumus dikunci pada Exam Mode' : 'Panduan & Rumus'}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 ${
              isExamMode
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : activeTab === 'guide'
                ? 'bg-amber-500 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer'
            }`}
          >
            {isExamMode ? <Lock className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
            Panduan & Rumus
          </button>
        </div>

        {!isExamMode && activeTab === 'worksheet' && (
          <button
            onClick={handleCheckWorksheet}
            className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Cek Jawaban & 3 AP
          </button>
        )}
      </div>

      {/* Tab 1: Worksheet & Concept Quiz */}
      {activeTab === 'worksheet' && (
        <div className="flex flex-col gap-3 overflow-y-auto max-h-[520px] pr-1">
          <div>
            <div className="text-xs font-bold text-emerald-300">
              {experiment.unit} — Percobaan {experiment.code}: {experiment.title}
            </div>
            <div className="text-[11px] text-slate-400">{experiment.subtitle}</div>
          </div>

          {checkedGrade && (
            <div className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs flex flex-col gap-1">
              <div className="font-bold text-slate-200">
                Hasil Cek: {checkedGrade.correctCells} / {checkedGrade.totalCells} sel valid
              </div>
              {checkedGrade.specialFeedback.map((msg, i) => (
                <div key={i} className="text-amber-300 font-semibold">
                  ⚠ {msg}
                </div>
              ))}
            </div>
          )}

          {/* Data Table */}
          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-300">
                <tr>
                  {experiment.columns.map((col) => (
                    <th key={col.key} className="px-2 py-1.5 border-b border-slate-800 whitespace-nowrap">
                      {col.label}
                      {col.unit ? <span className="text-slate-500 ml-1">({col.unit})</span> : null}
                      {col.require3SigFigs && (
                        <span className="ml-1 text-[10px] text-amber-400">[3 AP]</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                    {experiment.columns.map((col) => {
                      const fb = checkedGrade?.cellFeedback[`${rIdx}_${col.key}`];
                      const borderStyle =
                        fb?.status === 'ok'
                          ? 'border-emerald-500 bg-emerald-950/30'
                          : fb?.status === 'warn'
                          ? 'border-amber-500 bg-amber-950/30'
                          : fb?.status === 'error'
                          ? 'border-rose-500 bg-rose-950/30'
                          : 'border-slate-700 bg-slate-950';

                      return (
                        <td key={col.key} className="px-1.5 py-1">
                          {col.readOnly ? (
                            <span className="font-mono text-slate-300 px-1">{row[col.key]}</span>
                          ) : (
                            <input
                              type="text"
                              value={row[col.key] ?? ''}
                              onChange={(e) => handleCellChange(rIdx, col.key, e.target.value)}
                              title={fb?.message}
                              placeholder={col.require3SigFigs ? '3 AP' : '...'}
                              className={`w-full min-w-[68px] px-1.5 py-1 rounded border text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-400 ${borderStyle}`}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Concept & Essay Quiz */}
          <div className="flex flex-col gap-2.5 mt-1">
            <h4 className="text-xs font-bold text-sky-300 uppercase tracking-wider">
              Soal Analisis Konsep (Sesuai Lembar Kerja)
            </h4>
            {experiment.questions.map((q, idx) => {
              const userAns = questionAnswers[q.id] ?? '';
              const isCorrect =
                q.type === 'mcq'
                  ? userAns === q.correctAnswer
                  : userAns.trim() !== '' &&
                    Math.abs(Number(userAns.replace(',', '.')) - Number(q.correctAnswer)) /
                      Math.max(1, Number(q.correctAnswer)) <=
                      (q.tolerancePct ?? 5) / 100;

              return (
                <div
                  key={q.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-1.5 text-xs"
                >
                  <div className="font-semibold text-slate-200">
                    {idx + 1}. {q.prompt}
                  </div>
                  {q.type === 'mcq' && q.options ? (
                    <div className="flex flex-col gap-1">
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className={`flex items-start gap-2 px-2 py-1 rounded cursor-pointer border ${
                            userAns === String(oIdx)
                              ? 'bg-sky-950/50 border-sky-500/60 text-sky-100'
                              : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={userAns === String(oIdx)}
                            onChange={() =>
                              onQuestionAnswersChange({ ...questionAnswers, [q.id]: String(oIdx) })
                            }
                            className="mt-0.5 accent-sky-400"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={userAns}
                      onChange={(e) =>
                        onQuestionAnswersChange({ ...questionAnswers, [q.id]: e.target.value })
                      }
                      placeholder="Ketik jawaban numerik..."
                      className="w-40 px-2 py-1 rounded bg-slate-900 border border-slate-700 font-mono text-slate-100"
                    />
                  )}

                  {showQuizFeedback && !isExamMode && (
                    <div
                      className={`text-[11px] px-2 py-1 rounded ${
                        isCorrect
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : 'bg-rose-950/60 text-rose-300'
                      }`}
                    >
                      {isCorrect ? '✓ Benar! ' : '✗ Kurang tepat. '}
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Overlay Bode Plot & Linear Regression */}
      {activeTab === 'plots' && (
        <div className="flex flex-col gap-3 overflow-y-auto max-h-[520px] pr-1 text-xs">
          <Suspense fallback={<div className="p-4 text-slate-400">Memuat grafik...</div>}>
            <PlotsPanel
              experimentId={experiment.id}
              rows={rows}
              components={components}
            />
          </Suspense>
        </div>
      )}

      {/* Tab 3: Guided Practice Checklist, Hints & Formula Drawer */}
      {activeTab === 'guide' && !isExamMode && (
        <div className="flex flex-col gap-3 overflow-y-auto max-h-[520px] pr-1 text-xs">
          <div>
            <h4 className="font-bold text-amber-300 mb-1.5">Checklist Langkah Kerja</h4>
            <div className="flex flex-col gap-1.5">
              {experiment.steps.map((step, i) => (
                <label
                  key={i}
                  className="flex items-start gap-2 bg-slate-950/70 border border-slate-800 rounded p-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedSteps[i])}
                    onChange={() =>
                      setCheckedSteps((p) => ({ ...p, [i]: !p[i] }))
                    }
                    className="mt-0.5 accent-emerald-400"
                  />
                  <span className={checkedSteps[i] ? 'line-through text-slate-500' : 'text-slate-200'}>
                    {step}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-sky-300 mb-1.5">Petunjuk (Hints)</h4>
            <div className="flex flex-col gap-1 bg-sky-950/30 border border-sky-800/50 rounded p-2 text-sky-200">
              {experiment.hints.map((h, i) => (
                <div key={i}>• {h}</div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-emerald-300 mb-1.5">Formula Cheat-Sheet</h4>
            <div className="grid grid-cols-1 gap-1.5">
              {FLASHCARDS.map((fc) => (
                <div key={fc.id} className="bg-slate-950 border border-slate-800 rounded p-2">
                  <div className="font-bold text-slate-200">{fc.front}</div>
                  <div className="font-mono text-emerald-400 mt-0.5">{fc.formula}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
