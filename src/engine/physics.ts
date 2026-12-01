import { ComponentKind, LabComponent, WaveformParams } from '../types/lab';

function randInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Creates a fresh set of lab components with realistic tolerances & inductor R_int.
 */
export function createSessionComponents(seedBlackbox?: 'RC' | 'RL'): Record<ComponentKind, LabComponent> {
  const bbType: 'RC' | 'RL' = seedBlackbox ?? (Math.random() < 0.5 ? 'RC' : 'RL');
  const bbR = bbType === 'RC' ? 220 * (1 + randInRange(-0.015, 0.015)) : 330 * (1 + randInRange(-0.015, 0.015));
  const bbReactive = bbType === 'RC' ? 0.1e-6 * (1 + randInRange(-0.04, 0.04)) : 6.6e-3 * (1 + randInRange(-0.03, 0.03));

  return {
    R220: {
      id: 'R220',
      name: 'Resistor 220 Ω',
      shortLabel: '220 Ω',
      category: 'R',
      nominalValue: 220,
      actualValue: Number((220 * (1 + randInRange(-0.015, 0.015))).toFixed(2)),
      unit: 'Ω',
      toleranceText: '±1.5%',
    },
    R330: {
      id: 'R330',
      name: 'Resistor 330 Ω',
      shortLabel: '330 Ω',
      category: 'R',
      nominalValue: 330,
      actualValue: Number((330 * (1 + randInRange(-0.015, 0.015))).toFixed(2)),
      unit: 'Ω',
      toleranceText: '±1.5%',
    },
    RL1K: {
      id: 'RL1K',
      name: 'Resistor Beban RL 1 kΩ',
      shortLabel: 'RL 1 kΩ',
      category: 'R',
      nominalValue: 1000,
      actualValue: Number((1000 * (1 + randInRange(-0.01, 0.01))).toFixed(2)),
      unit: 'Ω',
      toleranceText: '±1%',
    },
    C01U: {
      id: 'C01U',
      name: 'Kapasitor 0,1 µF',
      shortLabel: '0,1 µF',
      category: 'C',
      nominalValue: 0.1e-6,
      actualValue: 0.1e-6 * (1 + randInRange(-0.045, 0.045)),
      unit: 'µF',
      toleranceText: '±5%',
    },
    C1U: {
      id: 'C1U',
      name: 'Kapasitor 1,0 µF',
      shortLabel: '1,0 µF',
      category: 'C',
      nominalValue: 1.0e-6,
      actualValue: 1.0e-6 * (1 + randInRange(-0.045, 0.045)),
      unit: 'µF',
      toleranceText: '±5%',
    },
    L33M_A: {
      id: 'L33M_A',
      name: 'Induktor L1 3,3 mH',
      shortLabel: '3,3 mH (L1)',
      category: 'L',
      nominalValue: 3.3e-3,
      actualValue: 3.3e-3 * (1 + randInRange(-0.02, 0.02)),
      rInt: Number(randInRange(16, 28).toFixed(1)),
      unit: 'mH',
      toleranceText: '±2%',
    },
    L33M_B: {
      id: 'L33M_B',
      name: 'Induktor L2 3,3 mH',
      shortLabel: '3,3 mH (L2)',
      category: 'L',
      nominalValue: 3.3e-3,
      actualValue: 3.3e-3 * (1 + randInRange(-0.02, 0.02)),
      rInt: Number(randInRange(16, 28).toFixed(1)),
      unit: 'mH',
      toleranceText: '±2%',
    },
    BLACKBOX: {
      id: 'BLACKBOX',
      name: 'Modul Blackbox Misterius',
      shortLabel: 'Blackbox',
      category: 'BLACKBOX',
      nominalValue: 0,
      actualValue: 0,
      unit: '?',
      toleranceText: 'RC / RL Tersembunyi',
      blackboxTopology: bbType,
      blackboxR: Number(bbR.toFixed(2)),
      blackboxReactive: bbReactive,
    },
  };
}

export interface SteadyStateResult {
  vOutVpp: number;
  iOutMa: number;
  phaseRad: number; // phase of V_R relative to V_IN
  phaseDeg: number;
  deltaTauUs: number;
  fcHz?: number;
  fresHz?: number;
  rTotalOhm: number;
}

export function solveRCSeries(vInVpp: number, freqHz: number, rOhm: number, cFarad: number): SteadyStateResult {
  const omega = 2 * Math.PI * freqHz;
  const xc = 1 / (omega * cFarad);
  const z = Math.sqrt(rOhm * rOhm + xc * xc);
  const vOutVpp = (rOhm / z) * vInVpp;
  const iOutMa = (vOutVpp / rOhm) * 1000;
  // RC series (output across R): V_R leads V_IN -> phi = +arctan(1 / (omega * R * C))
  const phaseRad = Math.atan(xc / rOhm);
  const phaseDeg = (phaseRad * 180) / Math.PI;
  const deltaTauUs = (phaseDeg / (360 * freqHz)) * 1e6;
  const fcHz = 1 / (2 * Math.PI * rOhm * cFarad);

  return { vOutVpp, iOutMa, phaseRad, phaseDeg, deltaTauUs, fcHz, rTotalOhm: rOhm };
}

export function solveRLSeries(
  vInVpp: number,
  freqHz: number,
  rOhm: number,
  lHenry: number,
  rIntOhm: number
): SteadyStateResult {
  const omega = 2 * Math.PI * freqHz;
  const rTotal = rOhm + rIntOhm;
  const xl = omega * lHenry;
  const z = Math.sqrt(rTotal * rTotal + xl * xl);
  const vOutVpp = (rOhm / z) * vInVpp;
  const iOutMa = (vOutVpp / rOhm) * 1000;
  // RL series (output across R): V_R lags V_IN -> phi = -arctan(omega * L / (R + R_int))
  const phaseRad = -Math.atan(xl / rTotal);
  const phaseDeg = (phaseRad * 180) / Math.PI;
  const deltaTauUs = (phaseDeg / (360 * freqHz)) * 1e6;
  const fcHz = rTotal / (2 * Math.PI * lHenry);

  return { vOutVpp, iOutMa, phaseRad, phaseDeg, deltaTauUs, fcHz, rTotalOhm: rTotal };
}

export function solveRLCSeries(
  vInVpp: number,
  freqHz: number,
  rOhm: number,
  lHenry: number,
  cFarad: number,
  rIntOhm: number
): SteadyStateResult {
  const omega = 2 * Math.PI * freqHz;
  const rTotal = rOhm + rIntOhm;
  const xl = omega * lHenry;
  const xc = 1 / (omega * cFarad);
  const netX = xl - xc;
  const z = Math.sqrt(rTotal * rTotal + netX * netX);
  const vOutVpp = (rOhm / z) * vInVpp;
  const iOutMa = (vOutVpp / rOhm) * 1000;
  const phaseRad = -Math.atan(netX / rTotal);
  const phaseDeg = (phaseRad * 180) / Math.PI;
  const deltaTauUs = (phaseDeg / (360 * freqHz)) * 1e6;
  const fresHz = 1 / (2 * Math.PI * Math.sqrt(lHenry * cFarad));

  return { vOutVpp, iOutMa, phaseRad, phaseDeg, deltaTauUs, fresHz, rTotalOhm: rTotal };
}

/**
 * Low-pass RC filter (output across C) for AM signal (Unit IV Exp 2).
 * AM signal: v_in(t) = A_c [1 + m * cos(2*pi*f_m*t)] * sin(2*pi*f_c*t)
 * Decomposes into f1 = fc (carrier), f2 = fc - fm (LSB), f3 = fc + fm (USB)
 * Each frequency component passes through H(f) = 1 / (1 + j * 2*pi*f*R*C)
 */
export function solveAMLowPass(
  vInVpp: number,
  fcHz: number,
  fmHz: number,
  modIndex: number,
  rOhm: number,
  cFarad: number
) {
  const f1 = fcHz;
  const f2 = Math.abs(fcHz - fmHz);
  const f3 = fcHz + fmHz;

  const evalLPF = (f: number) => {
    const wrc = 2 * Math.PI * f * rOhm * cFarad;
    const gain = 1 / Math.sqrt(1 + wrc * wrc);
    const phaseRad = -Math.atan(wrc);
    return { gain, phaseRad };
  };

  const h1 = evalLPF(f1);
  const h2 = evalLPF(Math.max(1, f2));
  const h3 = evalLPF(f3);

  // Carrier Vpp is vInVpp / (1 + m) when vInVpp is peak-to-peak envelope max,
  // or standard carrier amplitude vInVpp with sidebands at m/2 * carrierAmp.
  const carrierVpp = vInVpp;
  const sidebandVpp = (modIndex / 2) * carrierVpp;

  const carrierOutVpp = carrierVpp * h1.gain;
  const lowerOutVpp = sidebandVpp * h2.gain;
  const upperOutVpp = sidebandVpp * h3.gain;

  // Approximate peak-to-peak envelope output
  const vOutVpp = carrierOutVpp + lowerOutVpp + upperOutVpp;

  return {
    f1,
    f2,
    f3,
    vOutVpp,
    amComponents: {
      carrierAmpVpp: carrierOutVpp,
      carrierPhaseRad: h1.phaseRad,
      lowerAmpVpp: lowerOutVpp,
      lowerPhaseRad: h2.phaseRad,
      upperAmpVpp: upperOutVpp,
      upperPhaseRad: h3.phaseRad,
    },
  };
}

export function solveBlackboxLoad(
  vInVpp: number,
  freqHz: number,
  blackbox: LabComponent,
  rLoadOhm: number
): SteadyStateResult {
  const rInternal = blackbox.blackboxR ?? 220;
  const reactive = blackbox.blackboxReactive ?? 0.1e-6;
  const totalR = rInternal + rLoadOhm;
  const omega = 2 * Math.PI * freqHz;

  if (blackbox.blackboxTopology === 'RL') {
    const xl = omega * reactive;
    const z = Math.sqrt(totalR * totalR + xl * xl);
    const vOutVpp = (rLoadOhm / z) * vInVpp;
    const iOutMa = (vOutVpp / rLoadOhm) * 1000;
    const phaseRad = -Math.atan(xl / totalR);
    const phaseDeg = (phaseRad * 180) / Math.PI;
    return {
      vOutVpp,
      iOutMa,
      phaseRad,
      phaseDeg,
      deltaTauUs: (phaseDeg / (360 * freqHz)) * 1e6,
      rTotalOhm: totalR,
    };
  }

  // Default: RC
  const xc = 1 / (omega * reactive);
  const z = Math.sqrt(totalR * totalR + xc * xc);
  const vOutVpp = (rLoadOhm / z) * vInVpp;
  const iOutMa = (vOutVpp / rLoadOhm) * 1000;
  const phaseRad = Math.atan(xc / totalR);
  const phaseDeg = (phaseRad * 180) / Math.PI;
  return {
    vOutVpp,
    iOutMa,
    phaseRad,
    phaseDeg,
    deltaTauUs: (phaseDeg / (360 * freqHz)) * 1e6,
    rTotalOhm: totalR,
  };
}

/**
 * Evaluates instantaneous voltage v(t) for a waveform, respecting AC/DC/GND coupling.
 */
export function sampleWaveform(
  params: WaveformParams,
  tSec: number,
  coupling: 'AC' | 'DC' | 'GND'
): number {
  if (!params.active || coupling === 'GND') return 0;

  const dc = coupling === 'DC' ? params.dcOffsetV : 0;
  const ampPeak = params.amplitudeVpp / 2;

  if (params.amComponents) {
    const {
      carrierAmpVpp,
      carrierPhaseRad,
      lowerAmpVpp,
      lowerPhaseRad,
      upperAmpVpp,
      upperPhaseRad,
    } = params.amComponents;
    const fc = params.frequencyHz;
    const fm = params.amModFreqHz ?? 20000;
    const fLower = Math.abs(fc - fm);
    const fUpper = fc + fm;

    const vCarrier = (carrierAmpVpp / 2) * Math.sin(2 * Math.PI * fc * tSec + carrierPhaseRad);
    const vLower = (lowerAmpVpp / 2) * Math.sin(2 * Math.PI * fLower * tSec + lowerPhaseRad);
    const vUpper = (upperAmpVpp / 2) * Math.sin(2 * Math.PI * fUpper * tSec + upperPhaseRad);
    return dc + vCarrier + vLower + vUpper;
  }

  if (params.amEnabled) {
    const fc = params.frequencyHz;
    const fm = params.amModFreqHz ?? 20000;
    const m = params.amModIndex ?? 0.8;
    const envelope = 1 + m * Math.cos(2 * Math.PI * fm * tSec);
    return dc + ampPeak * envelope * Math.sin(2 * Math.PI * fc * tSec + params.phaseRad);
  }

  return dc + ampPeak * Math.sin(2 * Math.PI * params.frequencyHz * tSec + params.phaseRad);
}

export interface RegressionResult {
  slopeM: number;
  interceptC: number;
  rSquared: number;
}

export function computeLinearRegression(points: { x: number; y: number }[]): RegressionResult {
  const n = points.length;
  if (n < 2) return { slopeM: 0, interceptC: 0, rSquared: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumXX += p.x * p.x;
  }

  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-30) return { slopeM: 0, interceptC: 0, rSquared: 0 };

  const slopeM = (n * sumXY - sumX * sumY) / denom;
  const interceptC = (sumY - slopeM * sumX) / n;

  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of points) {
    const pred = slopeM * p.x + interceptC;
    ssTot += (p.y - meanY) ** 2;
    ssRes += (p.y - pred) ** 2;
  }
  const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 1;

  return { slopeM, interceptC, rSquared };
}
