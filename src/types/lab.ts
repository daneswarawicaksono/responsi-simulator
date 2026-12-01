export type AppMode = 'guided' | 'exam' | 'drill';

export type ExperimentId =
  | 'U3_1A'
  | 'U3_1B'
  | 'U3_2A'
  | 'U3_2B'
  | 'U3_3A'
  | 'U3_3B'
  | 'U4_1A'
  | 'U4_1B'
  | 'U4_2'
  | 'U4_3';

export type ComponentKind =
  | 'R220'
  | 'R330'
  | 'RL1K'
  | 'C01U'
  | 'C1U'
  | 'L33M_A'
  | 'L33M_B'
  | 'BLACKBOX';

export interface LabComponent {
  id: ComponentKind;
  name: string;
  shortLabel: string;
  category: 'R' | 'C' | 'L' | 'BLACKBOX';
  nominalValue: number; // Ohms, Farads, or Henries
  actualValue: number; // Randomized with realistic tolerance
  rInt?: number; // Inductor internal DC resistance (Ohms)
  unit: 'Ω' | 'µF' | 'mH' | '?';
  toleranceText: string;
  blackboxTopology?: 'RC' | 'RL';
  blackboxR?: number; // Hidden R (Ohms)
  blackboxReactive?: number; // Hidden C (Farads) or L (Henries)
}

export interface BreadboardPlacement {
  componentId: ComponentKind;
  pinA: string; // e.g. 'A5', 'GND_TOP', 'VOUT1'
  pinB: string;
}

export interface WireConnection {
  id: string;
  from: string;
  to: string;
  color: string;
}

export interface ProbeConnections {
  sigGenCh1Pos: string | null;
  sigGenCh1Gnd: string | null;
  sigGenCh2Pos: string | null;
  sigGenCh2Gnd: string | null;
  bufferVin1: boolean; // BNC cable connected from SigGen CH1 to Buffer VIN1
  oscCh1Pos: string | null;
  oscCh1Gnd: string | null;
  oscCh2Pos: string | null;
  oscCh2Gnd: string | null;
}

export interface SignalGeneratorState {
  ch1On: boolean;
  ch2On: boolean;
  frequencyHz: number; // 100 - 100000
  amplitudeVpp: number; // 0.1 - 10
  dcOffsetV: number; // -5 to +5
  phaseDeg: number; // -180 to +180 (for CH2 vs CH1 in Exp 1B)
  amEnabled: boolean;
  amModIndex: number; // e.g. 0.80 (80%)
  amModFreqHz: number; // e.g. 20000 (20 kHz)
}

export type CouplingMode = 'AC' | 'DC' | 'GND';
export type TriggerSlope = 'RISING' | 'FALLING';

export interface OscilloscopeChannelState {
  enabled: boolean;
  voltsPerDiv: number; // 0.01 to 5
  positionDiv: number; // -4 to +4
  coupling: CouplingMode;
}

export interface OscilloscopeState {
  ch1: OscilloscopeChannelState;
  ch2: OscilloscopeChannelState;
  timePerDivSec: number; // 1e-6 to 1e-3
  horizPosDiv: number; // -5 to +5
  triggerSource: 'CH1' | 'CH2';
  triggerSlope: TriggerSlope;
  triggerLevelV: number;
  cursorsEnabled: boolean;
  cursorX1Div: number; // -5 to +5
  cursorX2Div: number;
  cursorY1Div: number; // -4 to +4
  cursorY2Div: number;
}

export interface PowerSupplyState {
  enabled: boolean;
  voltageV: number; // Must be 15V
}

export interface BufferBoardState {
  switchPos: 'VIN1' | 'VIN2';
}

export type DmmMode = 'OHM' | 'CAP' | 'OFF';

export interface DmmState {
  mode: DmmMode;
  selectedComponent: ComponentKind | null;
}

export interface WaveformParams {
  active: boolean;
  amplitudeVpp: number;
  dcOffsetV: number;
  frequencyHz: number;
  phaseRad: number;
  amEnabled?: boolean;
  amModIndex?: number;
  amModFreqHz?: number;
  /** For filtered AM output: individual amplitudes & phases of carrier and sidebands */
  amComponents?: {
    carrierAmpVpp: number;
    carrierPhaseRad: number;
    lowerAmpVpp: number;
    lowerPhaseRad: number;
    upperAmpVpp: number;
    upperPhaseRad: number;
  };
}

export interface CircuitEvaluation {
  valid: boolean;
  shortCircuitError: string | null;
  warnings: string[];
  detectedTopology:
    | 'NONE'
    | 'DIRECT_DUAL_SIGGEN'
    | 'RC_SERIES'
    | 'RL_SERIES'
    | 'RLC_SERIES'
    | 'AM_RC_FILTER'
    | 'BLACKBOX_LOAD';
  ch1: WaveformParams;
  ch2: WaveformParams;
  metrics: {
    vInVpp: number;
    vOutVpp: number;
    iOutMa: number;
    phaseDeg: number;
    deltaTauUs: number;
    fcHz?: number;
    fresHz?: number;
    rTotalOhm?: number;
  };
}

export interface ConceptQuestion {
  id: string;
  prompt: string;
  type: 'mcq' | 'short';
  options?: string[];
  correctAnswer: string; // option index as string for mcq, or expected value/keyword for short
  tolerancePct?: number;
  explanation: string;
}

export interface WorksheetColumn {
  key: string;
  label: string;
  unit?: string;
  readOnly?: boolean;
  require3SigFigs?: boolean;
  isTheory?: boolean;
}

export interface ExperimentDefinition {
  id: ExperimentId;
  unit: 'Unit III' | 'Unit IV';
  code: string;
  title: string;
  subtitle: string;
  defaultSigGen: Partial<SignalGeneratorState>;
  steps: string[];
  hints: string[];
  columns: WorksheetColumn[];
  initialRows: Record<string, string>[];
  questions: ConceptQuestion[];
}

export interface ExamScoreBreakdown {
  wiringScore: number; // /20
  instrumentScore: number; // /15
  worksheetScore: number; // /35
  conceptScore: number; // /30
  totalScore: number; // /100
  feedback: string[];
}
