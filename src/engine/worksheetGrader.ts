import {
  CircuitEvaluation,
  ComponentKind,
  ExamScoreBreakdown,
  ExperimentDefinition,
  LabComponent,
  OscilloscopeState,
  PowerSupplyState,
  BufferBoardState,
} from '../types/lab';
import {
  solveAMLowPass,
  solveBlackboxLoad,
  solveRCSeries,
  solveRLCSeries,
  solveRLSeries,
} from './physics';
import { validateNumericCell } from './sigFigs';

export interface CellFeedback {
  status: 'empty' | 'ok' | 'warn' | 'error';
  message?: string;
}

export interface WorksheetGradeResult {
  cellFeedback: Record<string, CellFeedback>; // key: `${rowIdx}_${colKey}`
  correctCells: number;
  totalCells: number;
  specialFeedback: string[];
}

export function gradeWorksheet(
  exp: ExperimentDefinition,
  rows: Record<string, string>[],
  components: Record<ComponentKind, LabComponent>
): WorksheetGradeResult {
  const cellFeedback: Record<string, CellFeedback> = {};
  const specialFeedback: string[] = [];
  let correctCells = 0;
  let totalCells = 0;

  const r220 = components.R220.actualValue;
  const r330 = components.R330.actualValue;
  const rLoad = components.RL1K.actualValue;
  const c01 = components.C01U.actualValue;
  const c1 = components.C1U.actualValue;
  const l1 = components.L33M_A.actualValue;
  const l2 = components.L33M_B.actualValue;
  const rInt1 = components.L33M_A.rInt ?? 20;
  const rInt2 = components.L33M_B.rInt ?? 20;

  const checkCell = (
    rowIdx: number,
    colKey: string,
    raw: string,
    expected: number,
    tolPct: number,
    req3Sig = false
  ) => {
    totalCells++;
    const key = `${rowIdx}_${colKey}`;
    if (!raw || !raw.trim()) {
      cellFeedback[key] = { status: 'empty' };
      return;
    }
    const res = validateNumericCell(raw, expected, tolPct, req3Sig);
    if (res.isValid) {
      correctCells++;
      cellFeedback[key] = { status: 'ok' };
    } else {
      cellFeedback[key] = {
        status: res.isSigFigValid ? 'error' : 'warn',
        message: res.message,
      };
    }
  };

  rows.forEach((row, idx) => {
    if (exp.id === 'U3_1A') {
      const mapR: Record<number, number> = { 0: r220, 1: r330, 2: rInt1, 3: rInt2 };
      if (idx in mapR) checkCell(idx, 'rUkur', row.rUkur, mapR[idx], 3);
      if (idx === 4) checkCell(idx, 'cUkur', row.cUkur, c01 * 1e6, 3);
      if (idx === 5) checkCell(idx, 'cUkur', row.cUkur, c1 * 1e6, 3);
    } else if (exp.id === 'U3_1B') {
      const fHz = Number(row.freq) * 1000;
      const phi = Number(row.phiSet);
      const tauUs = (phi / (360 * fHz)) * 1e6;
      checkCell(idx, 'deltaTau', row.deltaTau, tauUs, 6);
      checkCell(idx, 'phiHitung', row.phiHitung, phi, 5);
    } else if (exp.id === 'U3_2A') {
      const fHz = Number(row.freq) * 1000;
      const res = solveRCSeries(2.2, fHz, r220, c01);
      checkCell(idx, 'vR', row.vR, res.vOutVpp, 6);
      checkCell(idx, 'iOut', row.iOut, res.iOutMa, 6);
      checkCell(idx, 'deltaTau', row.deltaTau, res.deltaTauUs, 8);
      checkCell(idx, 'phi', row.phi, res.phaseDeg, 8);
    } else if (exp.id === 'U3_2B') {
      const combos = [
        [r220, c01],
        [r330, c01],
        [r220, c1],
        [r330, c1],
      ];
      const [r, c] = combos[idx];
      const fcKHz = 1 / (2 * Math.PI * r * c) / 1000;
      const res = solveRCSeries(2.8, fcKHz * 1000, r, c);
      checkCell(idx, 'fcTeori', row.fcTeori, fcKHz, 2);
      checkCell(idx, 'fcExp', row.fcExp, fcKHz, 5, true);
      checkCell(idx, 'vR', row.vR, res.vOutVpp, 6);
      checkCell(idx, 'iOut', row.iOut, res.iOutMa, 6);
      checkCell(idx, 'phi', row.phi, res.phaseDeg, 8);
      if (row.fcTeori && row.fcExp && row.errorPct) {
        const err =
          (Math.abs(Number(row.fcExp) - Number(row.fcTeori)) / Math.max(1e-6, Number(row.fcTeori))) *
          100;
        checkCell(idx, 'errorPct', row.errorPct, err, 5);
      } else {
        totalCells++;
        cellFeedback[`${idx}_errorPct`] = { status: row.errorPct ? 'ok' : 'empty' };
        if (row.errorPct) correctCells++;
      }
    } else if (exp.id === 'U3_3A') {
      const fHz = Number(row.freq) * 1000;
      const res = solveRLSeries(2.2, fHz, r220, l1 + l2, rInt1 + rInt2);
      checkCell(idx, 'vR', row.vR, res.vOutVpp, 6);
      checkCell(idx, 'iOut', row.iOut, res.iOutMa, 6);
      checkCell(idx, 'deltaTau', row.deltaTau, res.deltaTauUs, 8);
      checkCell(idx, 'phi', row.phi, res.phaseDeg, 8);
    } else if (exp.id === 'U3_3B') {
      const combos: [number, number, number][] = [
        [r220, l1, rInt1],
        [r330, l1, rInt1],
        [r220, l1 + l2, rInt1 + rInt2],
        [r330, l1 + l2, rInt1 + rInt2],
      ];
      const [r, l, rInt] = combos[idx];
      const fcWithRint = (r + rInt) / (2 * Math.PI * l) / 1000;
      const fcWithoutRint = r / (2 * Math.PI * l) / 1000;

      // Detect if user forgot R_int!
      const rawTheory = Number((row.fcTeori || '').replace(',', '.'));
      if (
        !Number.isNaN(rawTheory) &&
        rawTheory > 0 &&
        Math.abs(rawTheory - fcWithoutRint) / fcWithoutRint < 0.03 &&
        Math.abs(rawTheory - fcWithRint) / fcWithRint > 0.04
      ) {
        const msg =
          'Jangan lupa tambahkan resistansi internal induktor hasil ukur Multimeter ke dalam R_total!';
        if (!specialFeedback.includes(msg)) specialFeedback.push(msg);
      }

      const res = solveRLSeries(2.8, fcWithRint * 1000, r, l, rInt);
      checkCell(idx, 'fcTeori', row.fcTeori, fcWithRint, 2.5);
      checkCell(idx, 'fcExp', row.fcExp, fcWithRint, 5, true);
      checkCell(idx, 'vR', row.vR, res.vOutVpp, 6);
      checkCell(idx, 'iOut', row.iOut, res.iOutMa, 6);
      checkCell(idx, 'phi', row.phi, res.phaseDeg, 8);
      if (row.fcTeori && row.fcExp && row.errorPct) {
        const err =
          (Math.abs(Number(row.fcExp) - Number(row.fcTeori)) / Math.max(1e-6, Number(row.fcTeori))) *
          100;
        checkCell(idx, 'errorPct', row.errorPct, err, 5);
      } else {
        totalCells++;
        cellFeedback[`${idx}_errorPct`] = { status: row.errorPct ? 'ok' : 'empty' };
        if (row.errorPct) correctCells++;
      }
    } else if (exp.id === 'U4_1A') {
      const fHz = Number(row.freq) * 1000;
      const res220 = solveRLCSeries(2.0, fHz, r220, l1 + l2, c01, rInt1 + rInt2);
      const res330 = solveRLCSeries(2.0, fHz, r330, l1 + l2, c01, rInt1 + rInt2);
      checkCell(idx, 'iOut220', row.iOut220, res220.iOutMa, 6);
      checkCell(idx, 'phi220', row.phi220, res220.phaseDeg, 8);
      checkCell(idx, 'iOut330', row.iOut330, res330.iOutMa, 6);
      checkCell(idx, 'phi330', row.phi330, res330.phaseDeg, 8);
    } else if (exp.id === 'U4_1B') {
      const combos: [number, number, number, number][] = [
        [r220, l1, rInt1, c01],
        [r330, l1, rInt1, c01],
        [r220, l1 + l2, rInt1 + rInt2, c01],
        [r330, l1 + l2, rInt1 + rInt2, c01],
        [r220, l1, rInt1, c1],
        [r330, l1, rInt1, c1],
        [r220, l1 + l2, rInt1 + rInt2, c1],
        [r330, l1 + l2, rInt1 + rInt2, c1],
      ];
      const [r, l, rInt, c] = combos[idx];
      const fresKHz = 1 / (2 * Math.PI * Math.sqrt(l * c)) / 1000;
      const res = solveRLCSeries(2.0, fresKHz * 1000, r, l, c, rInt);
      checkCell(idx, 'fresTeori', row.fresTeori, fresKHz, 2.5);
      checkCell(idx, 'fresExp', row.fresExp, fresKHz, 5, true);
      checkCell(idx, 'vIn', row.vIn, 2.0, 5);
      checkCell(idx, 'vR', row.vR, res.vOutVpp, 6);
      checkCell(idx, 'iOut', row.iOut, res.iOutMa, 6);
      checkCell(idx, 'phi', row.phi, 0, 5);
    } else if (exp.id === 'U4_2') {
      const fcKHz = Number(row.freq);
      const am = solveAMLowPass(2.0, fcKHz * 1000, 20000, 0.8, r330, c1);
      checkCell(idx, 'f1', row.f1, am.f1 / 1000, 2);
      checkCell(idx, 'f2', row.f2, am.f2 / 1000, 2);
      checkCell(idx, 'f3', row.f3, am.f3 / 1000, 2);
      checkCell(idx, 'vOut', row.vOut, am.vOutVpp, 8);
    } else if (exp.id === 'U4_3') {
      const fHz = Number(row.freq) * 1000;
      const res = solveBlackboxLoad(1.0, fHz, components.BLACKBOX, rLoad);
      const omega = 2 * Math.PI * fHz;
      const expectedX =
        components.BLACKBOX.blackboxTopology === 'RL' ? omega * omega : 1 / (omega * omega);
      const iAmp = res.iOutMa / 1000;
      const expectedY = (1.0 / iAmp) ** 2;
      checkCell(idx, 'vRL', row.vRL, res.vOutVpp, 6);
      checkCell(idx, 'iRL', row.iRL, res.iOutMa, 6);
      checkCell(idx, 'xVal', row.xVal, expectedX, 6);
      checkCell(idx, 'yVal', row.yVal, expectedY, 8);
    }
  });

  return { cellFeedback, correctCells, totalCells, specialFeedback };
}

export function computeExamScore(params: {
  exp: ExperimentDefinition;
  evaluation: CircuitEvaluation;
  psu: PowerSupplyState;
  buffer: BufferBoardState;
  scope: OscilloscopeState;
  worksheetGrade: WorksheetGradeResult;
  questionAnswers: Record<string, string>;
}): ExamScoreBreakdown {
  const { exp, evaluation, psu, buffer, scope, worksheetGrade, questionAnswers } = params;
  const feedback: string[] = [];

  // 1. Wiring Score (20%)
  let wiringScore = 0;
  if (evaluation.shortCircuitError) {
    feedback.push('Pengkabelan: Terdeteksi Short Circuit / Ground Loop (0/20).');
  } else if (evaluation.valid) {
    wiringScore = 20;
    feedback.push('Pengkabelan: Rangkaian & Common Ground benar (20/20).');
  } else {
    wiringScore = 5;
    feedback.push('Pengkabelan: Rangkaian belum lengkap / Open Circuit (5/20).');
  }

  // 2. Instrument Setup (15%)
  let instrumentScore = 0;
  const needsBuffer = exp.id !== 'U3_1A' && exp.id !== 'U3_1B';
  if (!needsBuffer || (psu.enabled && Math.abs(psu.voltageV - 15) < 0.2)) {
    instrumentScore += 6;
  } else {
    feedback.push('Alat: Power Supply DC belum diatur tepat ke 15,0 V.');
  }
  if (!needsBuffer || buffer.switchPos === 'VIN1') {
    instrumentScore += 4;
  } else {
    feedback.push('Alat: Sakelar Buffer Board harus di posisi VIN1.');
  }
  const hasOffset = (exp.defaultSigGen.dcOffsetV ?? 0) >= 4;
  if (!hasOffset || (scope.ch1.coupling === 'AC' && scope.ch2.coupling === 'AC')) {
    instrumentScore += 5;
  } else {
    feedback.push('Alat: Gunakan AC Coupling pada CH1 & CH2 saat V_offset = 4–5 V.');
  }

  // 3. Worksheet & 3-AP Score (35%)
  const ratio =
    worksheetGrade.totalCells > 0
      ? worksheetGrade.correctCells / worksheetGrade.totalCells
      : 0;
  const worksheetScore = Math.round(ratio * 35);
  feedback.push(
    `Lembar Kerja: ${worksheetGrade.correctCells}/${worksheetGrade.totalCells} sel benar & sesuai 3 AP (${worksheetScore}/35).`
  );
  if (worksheetGrade.specialFeedback.length > 0) {
    feedback.push(...worksheetGrade.specialFeedback);
  }

  // 4. Concept Quiz (30%)
  let qCorrect = 0;
  exp.questions.forEach((q) => {
    const ans = (questionAnswers[q.id] ?? '').trim();
    if (q.type === 'mcq' && ans === q.correctAnswer) qCorrect++;
    if (q.type === 'short') {
      const val = Number(ans.replace(',', '.'));
      const expVal = Number(q.correctAnswer);
      if (!Number.isNaN(val) && Math.abs(val - expVal) / Math.max(1, expVal) <= 0.05) {
        qCorrect++;
      }
    }
  });
  const conceptScore =
    exp.questions.length > 0 ? Math.round((qCorrect / exp.questions.length) * 30) : 30;
  feedback.push(
    `Analisis Konsep: ${qCorrect}/${exp.questions.length} soal benar (${conceptScore}/30).`
  );

  return {
    wiringScore,
    instrumentScore,
    worksheetScore,
    conceptScore,
    totalScore: wiringScore + instrumentScore + worksheetScore + conceptScore,
    feedback,
  };
}
