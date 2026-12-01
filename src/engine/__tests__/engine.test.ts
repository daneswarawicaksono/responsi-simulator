import { describe, expect, it } from 'vitest';
import { countSigFigs, validateNumericCell } from '../sigFigs';
import {
  computeLinearRegression,
  createSessionComponents,
  solveAMLowPass,
  solveRCSeries,
  solveRLCSeries,
  solveRLSeries,
} from '../physics';
import { evaluateCircuit } from '../circuitValidator';
import {
  BufferBoardState,
  PowerSupplyState,
  ProbeConnections,
  SignalGeneratorState,
} from '../../types/lab';

describe('Significant Figures Validator', () => {
  it('counts 3 significant figures accurately', () => {
    expect(countSigFigs('7.23')).toBe(3);
    expect(countSigFigs('0.0723')).toBe(3);
    expect(countSigFigs('7230')).toBe(3);
    expect(countSigFigs('7.20')).toBe(3);
    expect(countSigFigs('7.2')).toBe(2);
    expect(countSigFigs('7.234')).toBe(4);
  });

  it('validates 3 sig figs and tolerance', () => {
    expect(validateNumericCell('7.23', 7.23, 5, true).isValid).toBe(true);
    expect(validateNumericCell('7.2', 7.23, 5, true).isValid).toBe(false);
    expect(validateNumericCell('7.234', 7.23, 5, true).isValid).toBe(false);
  });
});

describe('Physics Engine', () => {
  it('calculates RC series cut-off and phase', () => {
    // R = 220, C = 0.1 uF -> fc = 1 / (2*pi*220*0.1e-6) = 7234.3 Hz
    const res = solveRCSeries(2.8, 7234.3156, 220, 0.1e-6);
    expect(res.fcHz).toBeCloseTo(7234.3156, 1);
    expect(res.vOutVpp).toBeCloseTo(2.8 / Math.SQRT2, 2);
    expect(res.phaseDeg).toBeCloseTo(45, 1);
  });

  it('includes inductor R_int in RL series cut-off', () => {
    // R = 220, R_int = 20 -> R_tot = 240, L = 6.6 mH -> fc = 240 / (2*pi*6.6e-3) = 5787.45 Hz
    const res = solveRLSeries(2.8, 5787.45, 220, 6.6e-3, 20);
    expect(res.rTotalOhm).toBe(240);
    expect(res.fcHz).toBeCloseTo(5787.45, 1);
    expect(res.phaseDeg).toBeCloseTo(-45, 1);
  });

  it('calculates RLC series resonance at phi = 0', () => {
    // L = 6.6 mH, C = 0.1 uF -> fres = 1 / (2*pi*sqrt(6.6e-3 * 0.1e-6)) = 6195.2 Hz
    const fres = 1 / (2 * Math.PI * Math.sqrt(6.6e-3 * 0.1e-6));
    const res = solveRLCSeries(2.0, fres, 220, 6.6e-3, 0.1e-6, 40);
    expect(res.fresHz).toBeCloseTo(fres, 1);
    expect(res.phaseDeg).toBeCloseTo(0, 2);
  });

  it('decomposes AM signal through RC low-pass filter', () => {
    const am = solveAMLowPass(2.0, 20000, 20000, 0.8, 330, 1e-6);
    expect(am.f1).toBe(20000);
    expect(am.f2).toBe(0);
    expect(am.f3).toBe(40000);
    expect(am.vOutVpp).toBeGreaterThan(0);
  });

  it('computes linear regression for Blackbox', () => {
    const pts = [
      { x: 1, y: 5 },
      { x: 2, y: 8 },
      { x: 3, y: 11 },
    ];
    const reg = computeLinearRegression(pts);
    expect(reg.slopeM).toBeCloseTo(3, 5);
    expect(reg.interceptC).toBeCloseTo(2, 5);
    expect(reg.rSquared).toBeCloseTo(1, 5);
  });
});

describe('Circuit Validator & Ground Loop Check', () => {
  const baseSigGen: SignalGeneratorState = {
    ch1On: true,
    ch2On: false,
    frequencyHz: 1000,
    amplitudeVpp: 2.2,
    dcOffsetV: 4,
    phaseDeg: 0,
    amEnabled: false,
    amModIndex: 0.8,
    amModFreqHz: 20000,
  };
  const psuOk: PowerSupplyState = { enabled: true, voltageV: 15 };
  const bufferOk: BufferBoardState = { switchPos: 'VIN1' };

  it('detects ground loop / short circuit when CH2 GND is not on common GND', () => {
    const comps = createSessionComponents('RC');
    const probes: ProbeConnections = {
      sigGenCh1Pos: null,
      sigGenCh1Gnd: 'GND_TOP_1',
      sigGenCh2Pos: null,
      sigGenCh2Gnd: null,
      bufferVin1: true,
      oscCh1Pos: 'A1',
      oscCh1Gnd: 'GND_TOP_2',
      oscCh2Pos: 'A5',
      oscCh2Gnd: 'A3', // Wrong! Not on GND rail
    };
    const res = evaluateCircuit({
      placements: [
        { componentId: 'C01U', pinA: 'A1', pinB: 'A5' },
        { componentId: 'R220', pinA: 'B5', pinB: 'GND_TOP_3' },
      ],
      wires: [{ from: 'BUFFER_VOUT1', to: 'E1' }],
      probes,
      components: comps,
      sigGen: baseSigGen,
      psu: psuOk,
      buffer: bufferOk,
    });
    expect(res.valid).toBe(false);
    expect(res.shortCircuitError).toContain('SHORT CIRCUIT / GROUND LOOP DETECTED!');
  });

  it('outputs 0 V when PSU is not 15V or Buffer switch is VIN2', () => {
    const comps = createSessionComponents('RC');
    const probes: ProbeConnections = {
      sigGenCh1Pos: null,
      sigGenCh1Gnd: 'GND_TOP_1',
      sigGenCh2Pos: null,
      sigGenCh2Gnd: null,
      bufferVin1: true,
      oscCh1Pos: 'A1',
      oscCh1Gnd: 'GND_TOP_2',
      oscCh2Pos: 'A5',
      oscCh2Gnd: 'GND_TOP_3',
    };
    const res = evaluateCircuit({
      placements: [
        { componentId: 'C01U', pinA: 'A1', pinB: 'A5' },
        { componentId: 'R220', pinA: 'B5', pinB: 'GND_TOP_4' },
      ],
      wires: [{ from: 'BUFFER_VOUT1', to: 'E1' }],
      probes,
      components: comps,
      sigGen: baseSigGen,
      psu: { enabled: true, voltageV: 12 },
      buffer: bufferOk,
    });
    expect(res.ch1.active).toBe(false);
    expect(res.ch2.active).toBe(false);
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('solves valid RC series circuit on breadboard', () => {
    const comps = createSessionComponents('RC');
    const probes: ProbeConnections = {
      sigGenCh1Pos: null,
      sigGenCh1Gnd: 'GND_TOP_1',
      sigGenCh2Pos: null,
      sigGenCh2Gnd: null,
      bufferVin1: true,
      oscCh1Pos: 'A1',
      oscCh1Gnd: 'GND_TOP_2',
      oscCh2Pos: 'A5',
      oscCh2Gnd: 'GND_TOP_3',
    };
    const res = evaluateCircuit({
      placements: [
        { componentId: 'C01U', pinA: 'A1', pinB: 'A5' },
        { componentId: 'R220', pinA: 'B5', pinB: 'GND_TOP_4' },
      ],
      wires: [{ from: 'BUFFER_VOUT1', to: 'E1' }],
      probes,
      components: comps,
      sigGen: baseSigGen,
      psu: psuOk,
      buffer: bufferOk,
    });
    expect(res.valid).toBe(true);
    expect(res.detectedTopology).toBe('RC_SERIES');
    expect(res.ch1.active).toBe(true);
    expect(res.ch2.active).toBe(true);
    expect(res.metrics.vOutVpp).toBeGreaterThan(0);
  });
});
