import {
  BreadboardPlacement,
  BufferBoardState,
  CircuitEvaluation,
  ComponentKind,
  LabComponent,
  PowerSupplyState,
  ProbeConnections,
  SignalGeneratorState,
  WaveformParams,
} from '../types/lab';
import {
  solveAMLowPass,
  solveBlackboxLoad,
  solveRCSeries,
  solveRLCSeries,
  solveRLSeries,
} from './physics';

/**
 * Maps a breadboard hole or board pin to its base electrical strip ID.
 */
export function getBaseStripId(pinId: string): string {
  if (pinId.startsWith('GND_TOP')) return 'RAIL_GND_TOP';
  if (pinId.startsWith('GND_BOT')) return 'RAIL_GND_BOT';

  // Format: e.g. "A12", "E5", "F12", "J1"
  const match = /^([A-J])(\d+)$/.exec(pinId);
  if (match) {
    const row = match[1];
    const col = match[2];
    const half = row <= 'E' ? 'TOP' : 'BOT';
    return `STRIP_${half}_${col}`;
  }

  return pinId;
}

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    const root = this.parent.get(x);
    if (!root) {
      this.parent.set(x, x);
      return x;
    }
    if (root === x) return x;
    const compressed = this.find(root);
    this.parent.set(x, compressed);
    return compressed;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }
}

const FLAT_WAVE: WaveformParams = {
  active: false,
  amplitudeVpp: 0,
  dcOffsetV: 0,
  frequencyHz: 1000,
  phaseRad: 0,
};

export interface EvaluateCircuitInput {
  placements: BreadboardPlacement[];
  wires: { from: string; to: string }[];
  probes: ProbeConnections;
  components: Record<ComponentKind, LabComponent>;
  sigGen: SignalGeneratorState;
  psu: PowerSupplyState;
  buffer: BufferBoardState;
}

export function evaluateCircuit(input: EvaluateCircuitInput): CircuitEvaluation {
  const { placements, wires, probes, components, sigGen, psu, buffer } = input;
  const warnings: string[] = [];

  const uf = new UnionFind();
  for (const w of wires) {
    uf.union(getBaseStripId(w.from), getBaseStripId(w.to));
  }

  // Determine active source (Buffer Vout1 vs Direct SigGen CH1)
  const useBuffer = probes.bufferVin1;
  const bufferPowered = psu.enabled && Math.abs(psu.voltageV - 15) < 0.15;
  const bufferSwitchOk = buffer.switchPos === 'VIN1';

  let sourceActive = sigGen.ch1On;
  let sourcePosPin: string | null = probes.sigGenCh1Pos;
  let sourceGndPin: string | null = probes.sigGenCh1Gnd;

  if (useBuffer) {
    sourcePosPin = 'BUFFER_VOUT1';
    sourceGndPin = probes.sigGenCh1Gnd ?? 'BUFFER_GND';
    if (!psu.enabled) {
      warnings.push('Power Supply DC belum dinyalakan (harus 15 V). Sinyal Vout 1 = 0 V.');
      sourceActive = false;
    } else if (!bufferPowered) {
      warnings.push(`Power Supply diatur ke ${psu.voltageV.toFixed(1)} V (wajib 15,0 V). Sinyal Vout 1 = 0 V.`);
      sourceActive = false;
    }
    if (!bufferSwitchOk) {
      warnings.push('Sakelar Buffer Board berada di posisi VIN2 (wajib VIN1). Sinyal Vout 1 = 0 V.');
      sourceActive = false;
    }
  }

  // 1. Common Ground Check (Critical Lab Safety Rule)
  const connectedGrounds: { label: string; net: string }[] = [];
  if (sourceGndPin) {
    connectedGrounds.push({ label: 'Source GND', net: uf.find(getBaseStripId(sourceGndPin)) });
  }
  if (probes.oscCh1Gnd) {
    connectedGrounds.push({ label: 'CH1 GND', net: uf.find(getBaseStripId(probes.oscCh1Gnd)) });
  }
  if (probes.oscCh2Gnd) {
    connectedGrounds.push({ label: 'CH2 GND', net: uf.find(getBaseStripId(probes.oscCh2Gnd)) });
  }

  if (connectedGrounds.length >= 2) {
    const firstNet = connectedGrounds[0].net;
    const mismatch = connectedGrounds.find((g) => g.net !== firstNet);
    if (mismatch) {
      return {
        valid: false,
        shortCircuitError:
          'SHORT CIRCUIT / GROUND LOOP DETECTED! Klip hitam (GND) Buffer/Signal Generator, CH1, dan CH2 terhubung ke node berbeda. Pastikan semua klip GND berada pada jalur referensi GND yang sama.',
        warnings,
        detectedTopology: 'NONE',
        ch1: FLAT_WAVE,
        ch2: FLAT_WAVE,
        metrics: { vInVpp: 0, vOutVpp: 0, iOutMa: 0, phaseDeg: 0, deltaTauUs: 0 },
      };
    }
  }

  // Direct Dual-Channel Signal Generator check (Unit III Exp 1B)
  if (
    !useBuffer &&
    probes.sigGenCh1Pos &&
    probes.sigGenCh2Pos &&
    probes.oscCh1Pos &&
    probes.oscCh2Pos &&
    uf.find(getBaseStripId(probes.oscCh1Pos)) === uf.find(getBaseStripId(probes.sigGenCh1Pos)) &&
    uf.find(getBaseStripId(probes.oscCh2Pos)) === uf.find(getBaseStripId(probes.sigGenCh2Pos)) &&
    placements.length === 0
  ) {
    const ch1Wave: WaveformParams = {
      active: sigGen.ch1On,
      amplitudeVpp: sigGen.ch1On ? sigGen.amplitudeVpp : 0,
      dcOffsetV: sigGen.dcOffsetV,
      frequencyHz: sigGen.frequencyHz,
      phaseRad: 0,
    };
    const phaseRad = (sigGen.phaseDeg * Math.PI) / 180;
    const ch2Wave: WaveformParams = {
      active: sigGen.ch2On,
      amplitudeVpp: sigGen.ch2On ? sigGen.amplitudeVpp : 0,
      dcOffsetV: sigGen.dcOffsetV,
      frequencyHz: sigGen.frequencyHz,
      phaseRad,
    };
    const deltaTauUs = (sigGen.phaseDeg / (360 * sigGen.frequencyHz)) * 1e6;

    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'DIRECT_DUAL_SIGGEN',
      ch1: ch1Wave,
      ch2: ch2Wave,
      metrics: {
        vInVpp: sigGen.ch1On ? sigGen.amplitudeVpp : 0,
        vOutVpp: sigGen.ch2On ? sigGen.amplitudeVpp : 0,
        iOutMa: 0,
        phaseDeg: sigGen.phaseDeg,
        deltaTauUs,
      },
    };
  }

  // CH1 Waveform (measures input at sourcePosPin)
  const ch1Connected =
    Boolean(probes.oscCh1Pos && probes.oscCh1Gnd && sourcePosPin && sourceGndPin) &&
    uf.find(getBaseStripId(probes.oscCh1Pos!)) === uf.find(getBaseStripId(sourcePosPin!));

  if (!probes.oscCh1Pos || !probes.oscCh1Gnd) {
    warnings.push('Probe CH1 Osiloskop belum terhubung lengkap (Positif & GND).');
  }

  const ch1Wave: WaveformParams =
    ch1Connected && sourceActive
      ? {
          active: true,
          amplitudeVpp: sigGen.amplitudeVpp,
          dcOffsetV: sigGen.dcOffsetV,
          frequencyHz: sigGen.frequencyHz,
          phaseRad: 0,
          amEnabled: sigGen.amEnabled,
          amModIndex: sigGen.amModIndex,
          amModFreqHz: sigGen.amModFreqHz,
        }
      : { ...FLAT_WAVE, active: false };

  // Build component graph between sourcePosNet and sourceGndNet
  if (!sourcePosPin || !sourceGndPin || placements.length === 0) {
    if (placements.length === 0) {
      warnings.push('Belum ada komponen terpasang di breadboard.');
    }
    return {
      valid: false,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'NONE',
      ch1: ch1Wave,
      ch2: FLAT_WAVE,
      metrics: { vInVpp: ch1Wave.amplitudeVpp, vOutVpp: 0, iOutMa: 0, phaseDeg: 0, deltaTauUs: 0 },
    };
  }

  const startNet = uf.find(getBaseStripId(sourcePosPin));
  const gndNet = uf.find(getBaseStripId(sourceGndPin));

  if (startNet === gndNet) {
    return {
      valid: false,
      shortCircuitError: 'SHORT CIRCUIT! Output sumber sinyal terhubung langsung ke GND.',
      warnings,
      detectedTopology: 'NONE',
      ch1: FLAT_WAVE,
      ch2: FLAT_WAVE,
      metrics: { vInVpp: 0, vOutVpp: 0, iOutMa: 0, phaseDeg: 0, deltaTauUs: 0 },
    };
  }

  // Find simple series path from startNet to gndNet through placed components
  interface Edge {
    comp: LabComponent;
    toNet: string;
  }
  const adj = new Map<string, Edge[]>();
  const addEdge = (u: string, v: string, comp: LabComponent) => {
    if (!adj.has(u)) adj.set(u, []);
    adj.get(u)!.push({ comp, toNet: v });
  };

  for (const p of placements) {
    const netA = uf.find(getBaseStripId(p.pinA));
    const netB = uf.find(getBaseStripId(p.pinB));
    const comp = components[p.componentId];
    if (netA !== netB) {
      addEdge(netA, netB, comp);
      addEdge(netB, netA, comp);
    }
  }

  // BFS/DFS to find path from startNet to gndNet
  const visited = new Set<string>();
  const pathComps: { comp: LabComponent; fromNet: string; toNet: string }[] = [];

  function findPath(curr: string): boolean {
    if (curr === gndNet) return true;
    visited.add(curr);
    for (const edge of adj.get(curr) ?? []) {
      if (!visited.has(edge.toNet)) {
        pathComps.push({ comp: edge.comp, fromNet: curr, toNet: edge.toNet });
        if (findPath(edge.toNet)) return true;
        pathComps.pop();
      }
    }
    return false;
  }

  const closedLoop = findPath(startNet);
  if (!closedLoop || pathComps.length === 0) {
    warnings.push('Rangkaian terbuka (Open Circuit): jalur dari sumber sinyal ke GND belum tersambung lengkap.');
    return {
      valid: false,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'NONE',
      ch1: ch1Wave,
      ch2: FLAT_WAVE,
      metrics: { vInVpp: ch1Wave.amplitudeVpp, vOutVpp: 0, iOutMa: 0, phaseDeg: 0, deltaTauUs: 0 },
    };
  }

  // Check CH2 probe connection
  const ch2PosNet = probes.oscCh2Pos ? uf.find(getBaseStripId(probes.oscCh2Pos)) : null;
  const ch2ConnectedToGnd = Boolean(probes.oscCh2Gnd && uf.find(getBaseStripId(probes.oscCh2Gnd)) === gndNet);

  if (!probes.oscCh2Pos || !probes.oscCh2Gnd) {
    warnings.push('Probe CH2 Osiloskop belum terhubung lengkap.');
  }

  // Aggregate R, L, C, Blackbox along the closed series loop
  const resistors = pathComps.filter((e) => e.comp.category === 'R');
  const capacitors = pathComps.filter((e) => e.comp.category === 'C');
  const inductors = pathComps.filter((e) => e.comp.category === 'L');
  const blackboxes = pathComps.filter((e) => e.comp.category === 'BLACKBOX');

  const lastComp = pathComps[pathComps.length - 1];
  const ch2OnOutputNode = Boolean(ch2PosNet && ch2PosNet === lastComp.fromNet && ch2ConnectedToGnd);

  if (!ch2OnOutputNode && probes.oscCh2Pos) {
    warnings.push(
      'Probe CH2 tidak berada pada node output komponen terakhir sebelum GND (pastikan mengukur V_R atau V_out terhadap GND).'
    );
  }

  // Case 1: Blackbox + RL1K
  if (blackboxes.length === 1 && resistors.length >= 1) {
    const bb = blackboxes[0].comp;
    const rLoad = resistors[0].comp.actualValue;
    const res = solveBlackboxLoad(sigGen.amplitudeVpp, sigGen.frequencyHz, bb, rLoad);
    const ch2Active = sourceActive && ch2OnOutputNode;
    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'BLACKBOX_LOAD',
      ch1: ch1Wave,
      ch2: ch2Active
        ? {
            active: true,
            amplitudeVpp: res.vOutVpp,
            dcOffsetV: sigGen.dcOffsetV,
            frequencyHz: sigGen.frequencyHz,
            phaseRad: res.phaseRad,
          }
        : FLAT_WAVE,
      metrics: {
        vInVpp: ch1Wave.amplitudeVpp,
        vOutVpp: ch2Active ? res.vOutVpp : 0,
        iOutMa: ch2Active ? res.iOutMa : 0,
        phaseDeg: res.phaseDeg,
        deltaTauUs: res.deltaTauUs,
        rTotalOhm: res.rTotalOhm,
      },
    };
  }

  const rOhm = resistors.reduce((acc, e) => acc + e.comp.actualValue, 0);
  const cFarad = capacitors.reduce((acc, e) => acc + e.comp.actualValue, 0);
  const lHenry = inductors.reduce((acc, e) => acc + e.comp.actualValue, 0);
  const rIntOhm = inductors.reduce((acc, e) => acc + (e.comp.rInt ?? 0), 0);

  // Case 2: AM Low-Pass RC Filter (Unit IV Exp 2)
  if (sigGen.amEnabled && resistors.length === 1 && capacitors.length === 1) {
    const amRes = solveAMLowPass(
      sigGen.amplitudeVpp,
      sigGen.frequencyHz,
      sigGen.amModFreqHz,
      sigGen.amModIndex,
      rOhm,
      cFarad
    );
    const ch2Active = sourceActive && ch2OnOutputNode;
    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'AM_RC_FILTER',
      ch1: ch1Wave,
      ch2: ch2Active
        ? {
            active: true,
            amplitudeVpp: amRes.vOutVpp,
            dcOffsetV: sigGen.dcOffsetV,
            frequencyHz: sigGen.frequencyHz,
            phaseRad: 0,
            amEnabled: true,
            amModIndex: sigGen.amModIndex,
            amModFreqHz: sigGen.amModFreqHz,
            amComponents: amRes.amComponents,
          }
        : FLAT_WAVE,
      metrics: {
        vInVpp: ch1Wave.amplitudeVpp,
        vOutVpp: ch2Active ? amRes.vOutVpp : 0,
        iOutMa: 0,
        phaseDeg: 0,
        deltaTauUs: 0,
      },
    };
  }

  // Case 3: RLC Series
  if (resistors.length >= 1 && inductors.length >= 1 && capacitors.length >= 1) {
    const res = solveRLCSeries(sigGen.amplitudeVpp, sigGen.frequencyHz, rOhm, lHenry, cFarad, rIntOhm);
    const ch2Active = sourceActive && ch2OnOutputNode;
    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'RLC_SERIES',
      ch1: ch1Wave,
      ch2: ch2Active
        ? {
            active: true,
            amplitudeVpp: res.vOutVpp,
            dcOffsetV: sigGen.dcOffsetV,
            frequencyHz: sigGen.frequencyHz,
            phaseRad: res.phaseRad,
          }
        : FLAT_WAVE,
      metrics: {
        vInVpp: ch1Wave.amplitudeVpp,
        vOutVpp: ch2Active ? res.vOutVpp : 0,
        iOutMa: ch2Active ? res.iOutMa : 0,
        phaseDeg: res.phaseDeg,
        deltaTauUs: res.deltaTauUs,
        fresHz: res.fresHz,
        rTotalOhm: res.rTotalOhm,
      },
    };
  }

  // Case 4: RC Series
  if (resistors.length >= 1 && capacitors.length >= 1 && inductors.length === 0) {
    const res = solveRCSeries(sigGen.amplitudeVpp, sigGen.frequencyHz, rOhm, cFarad);
    const ch2Active = sourceActive && ch2OnOutputNode;
    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'RC_SERIES',
      ch1: ch1Wave,
      ch2: ch2Active
        ? {
            active: true,
            amplitudeVpp: res.vOutVpp,
            dcOffsetV: sigGen.dcOffsetV,
            frequencyHz: sigGen.frequencyHz,
            phaseRad: res.phaseRad,
          }
        : FLAT_WAVE,
      metrics: {
        vInVpp: ch1Wave.amplitudeVpp,
        vOutVpp: ch2Active ? res.vOutVpp : 0,
        iOutMa: ch2Active ? res.iOutMa : 0,
        phaseDeg: res.phaseDeg,
        deltaTauUs: res.deltaTauUs,
        fcHz: res.fcHz,
        rTotalOhm: res.rTotalOhm,
      },
    };
  }

  // Case 5: RL Series
  if (resistors.length >= 1 && inductors.length >= 1 && capacitors.length === 0) {
    const res = solveRLSeries(sigGen.amplitudeVpp, sigGen.frequencyHz, rOhm, lHenry, rIntOhm);
    const ch2Active = sourceActive && ch2OnOutputNode;
    return {
      valid: true,
      shortCircuitError: null,
      warnings,
      detectedTopology: 'RL_SERIES',
      ch1: ch1Wave,
      ch2: ch2Active
        ? {
            active: true,
            amplitudeVpp: res.vOutVpp,
            dcOffsetV: sigGen.dcOffsetV,
            frequencyHz: sigGen.frequencyHz,
            phaseRad: res.phaseRad,
          }
        : FLAT_WAVE,
      metrics: {
        vInVpp: ch1Wave.amplitudeVpp,
        vOutVpp: ch2Active ? res.vOutVpp : 0,
        iOutMa: ch2Active ? res.iOutMa : 0,
        phaseDeg: res.phaseDeg,
        deltaTauUs: res.deltaTauUs,
        fcHz: res.fcHz,
        rTotalOhm: res.rTotalOhm,
      },
    };
  }

  warnings.push('Kombinasi komponen belum membentuk rangkaian RC, RL, RLC, atau Blackbox yang valid.');
  return {
    valid: false,
    shortCircuitError: null,
    warnings,
    detectedTopology: 'NONE',
    ch1: ch1Wave,
    ch2: FLAT_WAVE,
    metrics: { vInVpp: ch1Wave.amplitudeVpp, vOutVpp: 0, iOutMa: 0, phaseDeg: 0, deltaTauUs: 0 },
  };
}
