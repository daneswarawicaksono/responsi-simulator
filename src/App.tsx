import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AppMode,
  BreadboardPlacement,
  BufferBoardState,
  DmmState,
  ExamScoreBreakdown,
  ExperimentId,
  OscilloscopeState,
  PowerSupplyState,
  ProbeConnections,
  SignalGeneratorState,
  WireConnection,
} from './types/lab';
import { EXPERIMENT_LIST, EXPERIMENTS } from './data/experiments';
import { createSessionComponents } from './engine/physics';
import { evaluateCircuit } from './engine/circuitValidator';
import { computeExamScore, gradeWorksheet } from './engine/worksheetGrader';
import { BreadboardWorkbench } from './components/BreadboardWorkbench';
import { Oscilloscope } from './components/Oscilloscope';
import { SignalGenerator } from './components/SignalGenerator';
import { Multimeter } from './components/Multimeter';
import { WorksheetPanel } from './components/WorksheetPanel';
const DrillView = lazy(() =>
  import('./components/DrillView').then((m) => ({ default: m.DrillView }))
);
import { Award, Clock, FlaskConical, GraduationCap, Play, Zap } from 'lucide-react';

const EXAM_DURATION_SEC = 45 * 60;
const STORAGE_KEY = 'ac_lab_sim_state_v1';

const DEFAULT_SCOPE: OscilloscopeState = {
  ch1: { enabled: true, voltsPerDiv: 1, positionDiv: 0, coupling: 'DC' },
  ch2: { enabled: true, voltsPerDiv: 1, positionDiv: 0, coupling: 'DC' },
  timePerDivSec: 2e-4,
  horizPosDiv: 0,
  triggerSource: 'CH1',
  triggerSlope: 'RISING',
  triggerLevelV: 0,
  cursorsEnabled: false,
  cursorX1Div: -1,
  cursorX2Div: 1,
  cursorY1Div: -1.4,
  cursorY2Div: 1.4,
};

const EXAM_POOL: ExperimentId[] = ['U3_2B', 'U3_3B', 'U4_1A', 'U4_1B', 'U4_2', 'U4_3'];

export function App() {
  const [mode, setMode] = useState<AppMode>('guided');
  const [experimentId, setExperimentId] = useState<ExperimentId>('U3_2A');
  const [components, setComponents] = useState(() => createSessionComponents());

  // Workbench Hardware State
  const [placements, setPlacements] = useState<BreadboardPlacement[]>([]);
  const [wires, setWires] = useState<WireConnection[]>([]);
  const [probes, setProbes] = useState<ProbeConnections>({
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
  const [psu, setPsu] = useState<PowerSupplyState>({ enabled: false, voltageV: 12 });
  const [buffer, setBuffer] = useState<BufferBoardState>({ switchPos: 'VIN2' });
  const [dmm, setDmm] = useState<DmmState>({ mode: 'OHM', selectedComponent: null });
  const [scope, setScope] = useState<OscilloscopeState>(DEFAULT_SCOPE);

  const activeExp = EXPERIMENTS[experimentId];

  const [sigGen, setSigGen] = useState<SignalGeneratorState>({
    ch1On: true,
    ch2On: false,
    frequencyHz: 1000,
    amplitudeVpp: 2.2,
    dcOffsetV: 4,
    phaseDeg: 0,
    amEnabled: false,
    amModIndex: 0.8,
    amModFreqHz: 20000,
  });

  // Worksheet & Quiz State keyed by ExperimentId
  const [worksheets, setWorksheets] = useState<Record<string, Record<string, string>[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.worksheets) return parsed.worksheets;
      }
    } catch {
      // ignore storage parse error
    }
    return {};
  });
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  // Exam Mode State
  const [examTimeLeft, setExamTimeLeft] = useState(EXAM_DURATION_SEC);
  const [examRunning, setExamRunning] = useState(false);
  const [examResult, setExamResult] = useState<ExamScoreBreakdown | null>(null);
  const [examHistory, setExamHistory] = useState<{ date: string; exp: string; score: number }[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).examHistory ?? [];
    } catch {
      // ignore
    }
    return [];
  });

  // Persist worksheets & examHistory
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ worksheets, examHistory }));
    } catch {
      // ignore quota errors
    }
  }, [worksheets, examHistory]);

  const currentRows = worksheets[experimentId] ?? activeExp.initialRows;

  const selectExperiment = (id: ExperimentId) => {
    setExperimentId(id);
    const def = EXPERIMENTS[id].defaultSigGen;
    setSigGen((prev) => ({
      ...prev,
      ...def,
    }));
  };

  // Real-time Circuit Physics Evaluation
  const evaluation = useMemo(
    () =>
      evaluateCircuit({
        placements,
        wires,
        probes,
        components,
        sigGen,
        psu,
        buffer,
      }),
    [placements, wires, probes, components, sigGen, psu, buffer]
  );

  // Exam Countdown Timer
  useEffect(() => {
    if (mode !== 'exam' || !examRunning) return;
    if (examTimeLeft <= 0) {
      finishExam();
      return;
    }
    const timer = setInterval(() => {
      setExamTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, examRunning, examTimeLeft]);

  const startExamMode = () => {
    const randomId = EXAM_POOL[Math.floor(Math.random() * EXAM_POOL.length)];
    setMode('exam');
    setComponents(createSessionComponents());
    setPlacements([]);
    setWires([]);
    setProbes({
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
    setPsu({ enabled: false, voltageV: 0 });
    setBuffer({ switchPos: 'VIN2' });
    setScope(DEFAULT_SCOPE);
    setWorksheets((prev) => ({
      ...prev,
      [randomId]: EXPERIMENTS[randomId].initialRows,
    }));
    setQuizAnswers({});
    selectExperiment(randomId);
    setExamTimeLeft(EXAM_DURATION_SEC);
    setExamResult(null);
    setExamRunning(true);
  };

  const finishExam = () => {
    setExamRunning(false);
    const wsGrade = gradeWorksheet(activeExp, currentRows, components);
    const breakdown = computeExamScore({
      exp: activeExp,
      evaluation,
      psu,
      buffer,
      scope,
      worksheetGrade: wsGrade,
      questionAnswers: quizAnswers,
    });
    setExamResult(breakdown);
    setExamHistory((prev) => [
      {
        date: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        exp: `${activeExp.unit} ${activeExp.code}`,
        score: breakdown.totalScore,
      },
      ...prev.slice(0, 9),
    ]);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-900/95 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-wide text-white leading-tight">
              AC-Lab Sim
            </h1>
            <p className="text-[11px] text-slate-400">
              Simulator Praktikum Elektronika AC (Unit III & IV)
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              setMode('guided');
              setExamRunning(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
              mode === 'guided'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Latihan Terpandu
          </button>

          <button
            onClick={startExamMode}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
              mode === 'exam'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Simulasi Responsi (45m)
          </button>

          <button
            onClick={() => {
              setMode('drill');
              setExamRunning(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
              mode === 'drill'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Drill Rumus & Gelombang
          </button>
        </div>

        {/* Right Controls: Experiment Selector or Exam Timer */}
        <div className="flex items-center gap-2">
          {mode === 'guided' && (
            <select
              value={experimentId}
              onChange={(e) => selectExperiment(e.target.value as ExperimentId)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-medium"
            >
              {EXPERIMENT_LIST.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.unit} {exp.code}: {exp.title}
                </option>
              ))}
            </select>
          )}

          {mode === 'exam' && (
            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-lg bg-rose-950/70 border border-rose-500/50 font-mono text-sm font-bold text-rose-300">
                ⏱ {formatTimer(examTimeLeft)}
              </div>
              {examRunning && (
                <button
                  onClick={finishExam}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Selesai & Nilai
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      {mode === 'drill' ? (
        <Suspense fallback={<div className="p-6 text-center text-slate-400 text-sm">Memuat mode Drill...</div>}>
          <DrillView />
        </Suspense>
      ) : (
        <main className="flex-1 p-3 grid grid-cols-1 xl:grid-cols-12 gap-3 max-w-[1600px] w-full mx-auto">
          {/* Top-Left: Breadboard, Buffer, PSU */}
          <div className="xl:col-span-6">
            <BreadboardWorkbench
              components={components}
              placements={placements}
              onPlacementsChange={setPlacements}
              wires={wires}
              onWiresChange={setWires}
              probes={probes}
              onProbesChange={setProbes}
              psu={psu}
              onPsuChange={setPsu}
              buffer={buffer}
              onBufferChange={setBuffer}
              evaluation={evaluation}
              isExamMode={mode === 'exam'}
              activeExperimentId={experimentId}
            />
          </div>

          {/* Top-Right: Oscilloscope */}
          <div className="xl:col-span-6">
            <Oscilloscope
              scope={scope}
              onChange={setScope}
              evaluation={evaluation}
              isExamMode={mode === 'exam'}
            />
          </div>

          {/* Bottom-Left: Signal Generator + DMM */}
          <div className="xl:col-span-5 flex flex-col gap-3">
            <SignalGenerator sigGen={sigGen} onChange={setSigGen} />
            <Multimeter dmm={dmm} onChange={setDmm} components={components} />
          </div>

          {/* Bottom-Right: Worksheet + Plots + Guide */}
          <div className="xl:col-span-7">
            <WorksheetPanel
              experiment={activeExp}
              rows={currentRows}
              onRowsChange={(nextRows) =>
                setWorksheets((prev) => ({ ...prev, [experimentId]: nextRows }))
              }
              questionAnswers={quizAnswers}
              onQuestionAnswersChange={setQuizAnswers}
              components={components}
              isExamMode={mode === 'exam'}
            />
          </div>
        </main>
      )}

      {/* Exam Result Modal */}
      {examResult && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-6 h-6 text-amber-400" />
                <h2 className="text-lg font-bold text-white">Hasil Simulasi Responsi</h2>
              </div>
              <span className="text-2xl font-extrabold font-mono text-emerald-400">
                {examResult.totalScore} / 100
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400">Pengkabelan & Ground</div>
                <div className="text-base font-bold font-mono text-sky-300">
                  {examResult.wiringScore} / 20
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400">Setting Alat (15V / AC)</div>
                <div className="text-base font-bold font-mono text-amber-300">
                  {examResult.instrumentScore} / 15
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400">Lembar Kerja & 3 AP</div>
                <div className="text-base font-bold font-mono text-emerald-300">
                  {examResult.worksheetScore} / 35
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400">Analisis Konsep</div>
                <div className="text-base font-bold font-mono text-purple-300">
                  {examResult.conceptScore} / 30
                </div>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 flex flex-col gap-1 max-h-40 overflow-y-auto">
              {examResult.feedback.map((f, i) => (
                <div key={i}>• {f}</div>
              ))}
            </div>

            {examHistory.length > 0 && (
              <div className="text-[11px] text-slate-400">
                Riwayat terakhir:{' '}
                {examHistory
                  .slice(0, 3)
                  .map((h) => `${h.exp} (${h.score})`)
                  .join(' • ')}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setExamResult(null);
                  setMode('guided');
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
              >
                Kembali ke Latihan
              </button>
              <button
                onClick={startExamMode}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                Coba Responsi Lagi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
