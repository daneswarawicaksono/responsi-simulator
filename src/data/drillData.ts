export interface FlashcardItem {
  id: string;
  category: string;
  front: string;
  formula: string;
  back: string;
}

export const FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-rc',
    category: 'RC Seri',
    front: 'Frekuensi Cut-Off & Beda Fasa RC Seri (Output di R)',
    formula: 'f_c = 1 / (2π R C)   |   φ = +arctan(1 / (ωRC))',
    back: 'Pada RC seri dengan output di R, tegangan V_R mendahului (leading) V_IN sebesar φ > 0°. Pada f = f_c, V_R = V_IN / √2 dan φ = +45°.',
  },
  {
    id: 'fc-rl',
    category: 'RL Seri',
    front: 'Frekuensi Cut-Off & Beda Fasa RL Seri (Wajib R_int!)',
    formula: 'f_c = (R + R_int) / (2π L)   |   φ = -arctan(ωL / (R + R_int))',
    back: 'Pada RL seri dengan output di R, tegangan V_R tertinggal (lagging) V_IN sebesar φ < 0°. Resistansi internal induktor R_int (~15–30 Ω) wajib dijumlahkan ke R.',
  },
  {
    id: 'fres-rlc',
    category: 'RLC Seri',
    front: 'Frekuensi Resonansi & Beda Fasa RLC Seri',
    formula: 'f_res = 1 / (2π √(LC))   |   φ = -arctan((X_L - X_C) / R_tot)',
    back: 'Saat f = f_res, X_L = X_C sehingga impedansi minimum (Z = R_tot), arus I_OUT maksimum, dan φ = 0°. f < f_res bersifat kapasitif (leading); f > f_res bersifat induktif (lagging).',
  },
  {
    id: 'phase-tau',
    category: 'Osiloskop',
    front: 'Hubungan Beda Fasa φ dengan Selisih Waktu Δτ',
    formula: 'φ = Δτ × f × 360°',
    back: 'Ukur Δτ (dalam detik) antar puncak/zero-crossing CH1 & CH2. Jika CH2 muncul lebih kiri dari CH1 maka CH2 leading (φ > 0°).',
  },
  {
    id: 'blackbox-reg',
    category: 'Blackbox',
    front: 'Regresi Linear Identifikasi Blackbox (y = mx + c)',
    formula: 'y = (V_IN / I_RL)²  |  RC: x = 1/ω², C = 1/√m  |  RL: x = ω², L = √m',
    back: 'Dari intercept c pada kedua kasus, resistansi internal Blackbox dihitung dengan R = √c - R_L (dimana R_L = 1 kΩ).',
  },
  {
    id: 'am-filter',
    category: 'AM Filtering',
    front: 'Spektrum Sinyal AM & Low-Pass Filter',
    formula: 'f₁ = f_c ,   f₂ = |f_c - f_mod| ,   f₃ = f_c + f_mod',
    back: 'LPF RC (330 Ω, 1 µF, f_cut-off ≈ 482 Hz) meredam carrier f₁ dan sideband atas f₃, lalu meloloskan frekuensi rendah f₂.',
  },
];

export interface WaveQuizScenario {
  id: string;
  title: string;
  timePerDivUs: number;
  voltsPerDiv: number;
  freqHz: number;
  ch1AmpVpp: number;
  ch2AmpVpp: number;
  phaseDeg: number; // + = CH2 leading, - = CH2 lagging
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const WAVE_QUIZ_SCENARIOS: WaveQuizScenario[] = [
  {
    id: 'wq1',
    title: 'Sinyal 1: f = 5 kHz, Time/Div = 50 µs',
    timePerDivUs: 50,
    voltsPerDiv: 1,
    freqHz: 5000,
    ch1AmpVpp: 2.8,
    ch2AmpVpp: 1.98,
    phaseDeg: 45,
    question: 'CH2 (Cyan) muncul lebih kiri sebesar 0,5 div (25 µs) dari CH1 (Kuning). Rangkaian apa ini & berapa φ?',
    options: [
      'RC Seri (CH2 leading +45°)',
      'RL Seri (CH2 lagging -45°)',
      'RLC saat resonansi (φ = 0°)',
      'RC Seri (CH2 leading +90°)',
    ],
    correctIndex: 0,
    explanation:
      'CH2 lebih kiri berarti leading (sifat kapasitif / RC seri). φ = 25 µs × 5000 Hz × 360° = +45°.',
  },
  {
    id: 'wq2',
    title: 'Sinyal 2: f = 10 kHz, Time/Div = 25 µs',
    timePerDivUs: 25,
    voltsPerDiv: 1,
    freqHz: 10000,
    ch1AmpVpp: 2.2,
    ch2AmpVpp: 1.1,
    phaseDeg: -60,
    question: 'CH2 (Cyan) muncul lebih kanan sebesar 0,67 div (~16,7 µs) dari CH1. Kondisi apa yang ditunjukkan?',
    options: [
      'RL Seri atau RLC pada f > f_res (CH2 lagging -60°)',
      'RC Seri (CH2 leading +60°)',
      'RLC pada f < f_res (CH2 leading +60°)',
      'RLC tepat saat f = f_res',
    ],
    correctIndex: 0,
    explanation:
      'CH2 lebih kanan berarti lagging (sifat induktif), terjadi pada RL seri atau RLC saat f > f_res. φ = -16,67 µs × 10 kHz × 360° = -60°.',
  },
  {
    id: 'wq3',
    title: 'Sinyal 3: f = 6,2 kHz, Time/Div = 50 µs',
    timePerDivUs: 50,
    voltsPerDiv: 1,
    freqHz: 6200,
    ch1AmpVpp: 2.0,
    ch2AmpVpp: 1.65,
    phaseDeg: 0,
    question: 'Puncak CH1 dan CH2 tepat sejajar (Δτ = 0 µs). Pada rangkaian RLC seri, kondisi apa ini?',
    options: [
      'Frekuensi Resonansi (f = f_res, X_L = X_C, φ = 0°)',
      'Frekuensi di bawah resonansi (f < f_res)',
      'Frekuensi di atas resonansi (f > f_res)',
      'Rangkaian mengalami Open Circuit',
    ],
    correctIndex: 0,
    explanation:
      'Ketika Δτ = 0 dan φ = 0°, reaktansi induktif dan kapasitif saling meniadakan (X_L = X_C), menandakan kondisi resonansi f = f_res.',
  },
];
