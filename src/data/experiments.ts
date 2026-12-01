import { ExperimentDefinition, ExperimentId } from '../types/lab';

export const EXPERIMENTS: Record<ExperimentId, ExperimentDefinition> = {
  U3_1A: {
    id: 'U3_1A',
    unit: 'Unit III',
    code: '1A',
    title: 'Pengukuran Nilai Komponen',
    subtitle: 'Ukur resistansi 6 komponen (R, L, C) & kapasitansi 2 kapasitor menggunakan Digital Multimeter.',
    defaultSigGen: { ch1On: false, ch2On: false, frequencyHz: 1000, amplitudeVpp: 2.0, dcOffsetV: 0, amEnabled: false },
    steps: [
      'Pilih mode Ohmmeter (Ω) pada Digital Multimeter (DMM).',
      'Ukur resistansi R 220 Ω, R 330 Ω, R 1 kΩ, Induktor L1 & L2 (3,3 mH), serta Kapasitor (perhatikan tampilan OL).',
      'Pindahkan mode DMM ke Capacitance Meter (µF) untuk mengukur kapasitor 0,1 µF dan 1,0 µF.',
      'Catat seluruh hasil ukur ke tabel dan jawab soal analisis di bawah.',
    ],
    hints: [
      'Induktor riil memiliki kawat lilitan tembaga yang panjang sehingga memiliki resistansi DC internal (R_int ≈ 15–30 Ω).',
      'Kapasitor ideal memiliki dielektrik isolator di antara pelatnya sehingga resistansi DC-nya tak hingga (OL pada Ohmmeter).',
    ],
    columns: [
      { key: 'komponen', label: 'Komponen', readOnly: true },
      { key: 'nominal', label: 'Nilai Nominal', readOnly: true },
      { key: 'rUkur', label: 'R Ukur', unit: 'Ω' },
      { key: 'cUkur', label: 'C Ukur', unit: 'µF' },
    ],
    initialRows: [
      { komponen: 'R220', nominal: '220 Ω', rUkur: '', cUkur: '-' },
      { komponen: 'R330', nominal: '330 Ω', rUkur: '', cUkur: '-' },
      { komponen: 'L1 (3,3 mH)', nominal: '3,3 mH', rUkur: '', cUkur: '-' },
      { komponen: 'L2 (3,3 mH)', nominal: '3,3 mH', rUkur: '', cUkur: '-' },
      { komponen: 'C1 (0,1 µF)', nominal: '0,1 µF', rUkur: 'OL', cUkur: '' },
      { komponen: 'C2 (1,0 µF)', nominal: '1,0 µF', rUkur: 'OL', cUkur: '' },
    ],
    questions: [
      {
        id: 'u3_1a_q1',
        type: 'mcq',
        prompt: 'Berapa nilai resistansi DC ideal untuk induktor dan kapasitor secara berturut-turut?',
        options: [
          'Induktor = 0 Ω, Kapasitor = ∞ (OL)',
          'Induktor = ∞ (OL), Kapasitor = 0 Ω',
          'Keduanya = 0 Ω',
          'Keduanya = ∞ (OL)',
        ],
        correctAnswer: '0',
        explanation:
          'Induktor ideal hanyalah kawat konduktor tanpa hambatan (0 Ω terhadap DC), sedangkan kapasitor ideal memiliki celah dielektrik isolator (∞ Ω / OL terhadap DC).',
      },
      {
        id: 'u3_1a_q2',
        type: 'mcq',
        prompt: 'Dari mana asal resistansi internal riil (R_int ≈ 15–30 Ω) yang terbaca saat mengukur induktor dengan Ohmmeter?',
        options: [
          'Hambatan kawat lilitan tembaga panjang di dalam induktor',
          'Kebocoran arus pada inti udara',
          'Efek kapasitansi parasitik antar lilitan',
          'Tegangan bias dari baterai multimeter',
        ],
        correctAnswer: '0',
        explanation:
          'Lilitan kawat tembaga yang sangat panjang dan tipis pada induktor memiliki resistansi ohmik R = ρL/A yang terukur sebagai R_int.',
      },
    ],
  },

  U3_1B: {
    id: 'U3_1B',
    unit: 'Unit III',
    code: '1B',
    title: 'Pengukuran Beda Fasa 2 Isyarat',
    subtitle: 'Ukur selisih waktu Δτ (μs) pada Osiloskop untuk variasi φ ∈ [-180°, +180°] pada f = 1 kHz dan 10 kHz.',
    defaultSigGen: { ch1On: true, ch2On: true, frequencyHz: 1000, amplitudeVpp: 2.0, dcOffsetV: 0, phaseDeg: 45, amEnabled: false },
    steps: [
      'Hubungkan Signal Generator CH1 ke Osiloskop CH1 dan Signal Generator CH2 ke Osiloskop CH2 (tanpa Buffer/Breadboard), pastikan semua GND terhubung bersama.',
      'Aktifkan CH1 & CH2 pada Signal Generator, atur f = 1 kHz dan 10 kHz.',
      'Variasikan Phase (φ) dari -180° hingga +180° (step 45°) lalu ukur Δτ menggunakan kursor X1 & X2 pada Osiloskop.',
    ],
    hints: [
      'Gunakan tombol Preset "Wiring 1B (Dual SigGen)" jika ingin cepat melihat pengkabelan langsung.',
      'Rumus hubungan beda fasa: φ = Δτ × f × 360°.',
    ],
    columns: [
      { key: 'freq', label: 'f', unit: 'kHz', readOnly: true },
      { key: 'phiSet', label: 'φ Set', unit: '°', readOnly: true },
      { key: 'deltaTau', label: 'Δτ Ukur', unit: 'µs' },
      { key: 'phiHitung', label: 'φ Hitung', unit: '°' },
    ],
    initialRows: [
      { freq: '1', phiSet: '-90', deltaTau: '', phiHitung: '' },
      { freq: '1', phiSet: '-45', deltaTau: '', phiHitung: '' },
      { freq: '1', phiSet: '45', deltaTau: '', phiHitung: '' },
      { freq: '1', phiSet: '90', deltaTau: '', phiHitung: '' },
      { freq: '10', phiSet: '-90', deltaTau: '', phiHitung: '' },
      { freq: '10', phiSet: '45', deltaTau: '', phiHitung: '' },
      { freq: '10', phiSet: '90', deltaTau: '', phiHitung: '' },
      { freq: '10', phiSet: '180', deltaTau: '', phiHitung: '' },
    ],
    questions: [
      {
        id: 'u3_1b_q1',
        type: 'mcq',
        prompt: 'Bagaimana konvensi tanda Δτ jika gelombang CH2 mendahului (leading) gelombang CH1 di layar osiloskop?',
        options: [
          'Puncak CH2 muncul lebih kiri (waktu lebih awal), sehingga φ > 0° (positif)',
          'Puncak CH2 muncul lebih kanan (waktu lebih lambat), sehingga φ > 0° (positif)',
          'Puncak CH2 selalu berimpit dengan CH1',
          'Beda fasa tidak bergantung pada posisi kiri/kanan puncak',
        ],
        correctAnswer: '0',
        explanation:
          'Pada sumbu waktu horizontal (kiri ke kanan = waktu bertambah), sinyal yang mendahului (leading) mencapai puncaknya lebih dulu (di sebelah kiri sinyal referensi).',
      },
      {
        id: 'u3_1b_q2',
        type: 'short',
        prompt: 'Jika f = 10 kHz dan Δτ = 25 µs (CH2 leading), berapakah beda fasa φ dalam derajat (°)?',
        correctAnswer: '90',
        tolerancePct: 2,
        explanation: 'φ = Δτ × f × 360° = (25 × 10⁻⁶ s) × (10 × 10³ Hz) × 360° = 90°.',
      },
    ],
  },

  U3_2A: {
    id: 'U3_2A',
    unit: 'Unit III',
    code: '2A',
    title: 'Tanggapan RC Seri',
    subtitle: 'V_IN = 2,2 Vpp, V_offset = 4 V, R = 220 Ω, C = 0,1 µF pada f = 0,7 s.d. 70 kHz.',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 700, amplitudeVpp: 2.2, dcOffsetV: 4, phaseDeg: 0, amEnabled: false },
    steps: [
      'Nyalakan Power Supply DC dan atur tepat ke 15,0 V. Pastikan sakelar Buffer Board di posisi VIN1.',
      'Rangkai C (0,1 µF) dan R (220 Ω) secara seri dari Vout 1 ke GND (R terhubung ke GND).',
      'Hubungkan Probe CH1 ke Vout 1 dan Probe CH2 ke titik tengah (mengukur V_R). Pindahkan Coupling CH1 & CH2 ke AC karena V_offset = 4 V.',
      'Ukur V_R, Δτ, lalu hitung I_OUT = V_R / R (dalam mA) dan φ untuk tiap frekuensi.',
    ],
    hints: [
      'Saat V_offset = 4 V, pada DC Coupling gelombang akan terdorong ke atas layar. Pindahkan kedua channel ke AC Coupling!',
      'I_OUT (mA) = (V_R / R_ukur) × 1000.',
    ],
    columns: [
      { key: 'freq', label: 'f', unit: 'kHz', readOnly: true },
      { key: 'vR', label: 'VR', unit: 'Vpp' },
      { key: 'iOut', label: 'IOUT', unit: 'mA' },
      { key: 'deltaTau', label: 'Δτ', unit: 'µs' },
      { key: 'phi', label: 'φ', unit: '°' },
    ],
    initialRows: [
      { freq: '0.7', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '2.2', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '7', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '22', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '70', vR: '', iOut: '', deltaTau: '', phi: '' },
    ],
    questions: [
      {
        id: 'u3_2a_q1',
        type: 'mcq',
        prompt: 'Pada rangkaian RC seri (output di R), bagaimana tren V_R, I_OUT, dan |φ| ketika frekuensi f dinaikkan?',
        options: [
          'V_R dan I_OUT naik mendekati maksimum, sedangkan φ turun mendekati 0°',
          'V_R dan I_OUT turun mendekati 0, sedangkan φ naik mendekati 90°',
          'V_R konstan, I_OUT turun, φ konstan 45°',
          'V_R naik lalu turun di frekuensi resonansi',
        ],
        correctAnswer: '0',
        explanation:
          'Saat f naik, reaktansi kapasitif X_C = 1/(2πfC) mengecil. Impedansi total Z mengecil sehingga arus I_OUT dan tegangan V_R meningkat, sementara beda fasa φ = arctan(X_C/R) mengecil menuju 0°.',
      },
    ],
  },

  U3_2B: {
    id: 'U3_2B',
    unit: 'Unit III',
    code: '2B',
    title: 'Frekuensi Cut-Off RC Seri',
    subtitle: 'V_IN = 2,8 Vpp, V_offset = 4 V. Cari f_c eksperimen (3 angka penting) untuk 4 kombinasi (R, C).',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 7230, amplitudeVpp: 2.8, dcOffsetV: 4, phaseDeg: 0, amEnabled: false },
    steps: [
      'Ukur nilai aktual R220, R330, C01U, dan C1U dengan DMM terlebih dahulu.',
      'Atur Signal Generator V_IN = 2,8 Vpp, V_offset = 4 V, dan gunakan AC Coupling pada Osiloskop.',
      'Untuk tiap kombinasi (R, C), ubah frekuensi (Coarse + Fine) hingga V_R = V_IN / √2 ≈ 1,98 Vpp (atau φ = 45°).',
      'Catat f_c eksperimen tepat 3 angka penting (misal: 7,23 kHz atau 723 Hz) dan hitung Error (%).',
    ],
    hints: [
      'Pada f = f_c, nilai V_R = 0,707 × V_IN ≈ 1,98 Vpp untuk V_IN = 2,8 Vpp.',
      'Pastikan penulisan f_c Exp tepat 3 angka penting (contoh: 7.23, 4.82, 0.723).',
    ],
    columns: [
      { key: 'combo', label: 'Kombinasi (R, C)', readOnly: true },
      { key: 'fcTeori', label: 'fc Teori', unit: 'kHz', isTheory: true },
      { key: 'fcExp', label: 'fc Exp (3 AP)', unit: 'kHz', require3SigFigs: true },
      { key: 'errorPct', label: 'Error fc', unit: '%' },
      { key: 'vR', label: 'VR', unit: 'Vpp' },
      { key: 'iOut', label: 'IOUT', unit: 'mA' },
      { key: 'phi', label: 'φ', unit: '°' },
    ],
    initialRows: [
      { combo: '220 Ω, 0.1 µF', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 0.1 µF', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '220 Ω, 1.0 µF', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 1.0 µF', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
    ],
    questions: [
      {
        id: 'u3_2b_q1',
        type: 'mcq',
        prompt: 'Mengapa indikator V_R = V_IN / √2 lebih mudah dan akurat digunakan untuk mencari f_c daripada mengukur φ = 45°?',
        options: [
          'Membaca amplitudo puncak-ke-puncak (V_R) di osiloskop lebih langsung dan minim error dibanding mengukur selisih waktu Δτ yang kecil',
          'Karena φ tidak pernah bernilai 45° pada rangkaian RC',
          'Karena V_R selalu konstan di semua frekuensi',
          'Karena osiloskop tidak bisa menampilkan beda fasa pada mode AC Coupling',
        ],
        correctAnswer: '0',
        explanation:
          'Pada f = f_c, secara teori R = X_C sehingga V_R = V_IN/√2 dan φ = 45°. Secara praktik, menyesuaikan tegangan V_R dengan kursor Y jauh lebih cepat dan presisi daripada menghitung Δτ × f × 360°.',
      },
    ],
  },

  U3_3A: {
    id: 'U3_3A',
    unit: 'Unit III',
    code: '3A',
    title: 'Tanggapan RL Seri',
    subtitle: 'V_IN = 2,2 Vpp, V_offset = 4 V, R = 220 Ω, L = 6,6 mH (2×3,3 mH seri) pada f = 0,7 s.d. 70 kHz.',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 700, amplitudeVpp: 2.2, dcOffsetV: 4, phaseDeg: 0, amEnabled: false },
    steps: [
      'Pasang dua induktor 3,3 mH secara seri untuk mendapatkan L = 6,6 mH, lalu serikan dengan R = 220 Ω ke GND.',
      'Atur Signal Generator V_IN = 2,2 Vpp, V_offset = 4 V, dan gunakan AC Coupling pada Osiloskop.',
      'Ukur V_R, Δτ, dan hitung I_OUT serta φ untuk f = 0,7; 2,2; 7; 22; 70 kHz.',
    ],
    hints: [
      'Pada RL seri (output di R), gelombang V_R tertinggal (lagging) terhadap V_IN sehingga φ bernilai negatif.',
    ],
    columns: [
      { key: 'freq', label: 'f', unit: 'kHz', readOnly: true },
      { key: 'vR', label: 'VR', unit: 'Vpp' },
      { key: 'iOut', label: 'IOUT', unit: 'mA' },
      { key: 'deltaTau', label: 'Δτ', unit: 'µs' },
      { key: 'phi', label: 'φ', unit: '°' },
    ],
    initialRows: [
      { freq: '0.7', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '2.2', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '7', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '22', vR: '', iOut: '', deltaTau: '', phi: '' },
      { freq: '70', vR: '', iOut: '', deltaTau: '', phi: '' },
    ],
    questions: [
      {
        id: 'u3_3a_q1',
        type: 'mcq',
        prompt: 'Pada rangkaian RL seri (output di R), apa yang terjadi pada V_R, I_OUT, dan |φ| ketika frekuensi f dinaikkan?',
        options: [
          'V_R dan I_OUT turun mendekati 0, sedangkan |φ| naik mendekati 90° (lagging)',
          'V_R dan I_OUT naik mendekati maksimum, sedangkan |φ| turun mendekati 0°',
          'V_R konstan sepanjang frekuensi',
          'V_R mendahului (leading) V_IN sebesar +90°',
        ],
        correctAnswer: '0',
        explanation:
          'Saat f naik, reaktansi induktif X_L = 2πfL membesar sehingga impedansi total Z meningkat. Akibatnya I_OUT dan V_R turun, sementara sudut lagging |φ| = arctan(X_L / R_tot) mendekati 90°.',
      },
    ],
  },

  U3_3B: {
    id: 'U3_3B',
    unit: 'Unit III',
    code: '3B',
    title: 'Frekuensi Cut-Off RL Seri',
    subtitle: 'V_IN = 2,8 Vpp, V_offset = 4 V. Wajib memasukkan R_int induktor ke perhitungan f_c teori!',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 5800, amplitudeVpp: 2.8, dcOffsetV: 4, phaseDeg: 0, amEnabled: false },
    steps: [
      'Ukur resistansi internal DC (R_int) dari L1 dan L2 menggunakan DMM Ohmmeter!',
      'Hitung f_c Teori = (R + R_int) / (2πL) untuk 4 kombinasi (R, L).',
      'Cari f_c Eksperimen pada Osiloskop saat V_R = V_IN / √2 ≈ 1,98 Vpp (atau perhatikan efek R_int pada amplitudo maksimum).',
      'Catat f_c Exp dengan tepat 3 angka penting.',
    ],
    hints: [
      'Jangan lupa! Untuk L = 6,6 mH (dua induktor seri), R_int total adalah R_int(L1) + R_int(L2).',
      'Jika Anda lupa memasukkan R_int ke f_c Teori, hasil teori akan melenceng ~10% dari eksperimen.',
    ],
    columns: [
      { key: 'combo', label: 'Kombinasi (R, L)', readOnly: true },
      { key: 'fcTeori', label: 'fc Teori', unit: 'kHz', isTheory: true },
      { key: 'fcExp', label: 'fc Exp (3 AP)', unit: 'kHz', require3SigFigs: true },
      { key: 'errorPct', label: 'Error fc', unit: '%' },
      { key: 'vR', label: 'VR', unit: 'Vpp' },
      { key: 'iOut', label: 'IOUT', unit: 'mA' },
      { key: 'phi', label: 'φ', unit: '°' },
    ],
    initialRows: [
      { combo: '220 Ω, 3.3 mH', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 3.3 mH', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '220 Ω, 6.6 mH', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 6.6 mH', fcTeori: '', fcExp: '', errorPct: '', vR: '', iOut: '', phi: '' },
    ],
    questions: [
      {
        id: 'u3_3b_q1',
        type: 'mcq',
        prompt: 'Mengapa resistansi internal induktor (R_int) wajib ditambahkan ke dalam R_total saat menghitung f_c teori rangkaian RL?',
        options: [
          'Karena R_int berada seri dengan R dan L sehingga memperbesar resistansi total rangkaian: f_c = (R + R_int) / (2πL)',
          'Karena R_int mengurangi nilai induktansi L secara langsung',
          'Karena R_int hanya berpengaruh pada frekuensi tinggi saja',
          'Agar hasil f_c teori menjadi lebih kecil daripada tanpa R_int',
        ],
        correctAnswer: '0',
        explanation:
          'Resistansi kawat lilitan induktor (R_int) tersusun seri dengan resistor R. Maka R_tot = R + R_int, yang menggeser frekuensi cut-off ke atas: f_c = (R + R_int)/(2πL).',
      },
    ],
  },

  U4_1A: {
    id: 'U4_1A',
    unit: 'Unit IV',
    code: '1A',
    title: 'Tanggapan RLC Seri',
    subtitle: 'V_IN = 2,0 Vpp, V_offset = 5 V, L = 6,6 mH, C = 0,1 µF untuk 2 variasi R (220 Ω & 330 Ω) + Grafik Overlay.',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 6200, amplitudeVpp: 2.0, dcOffsetV: 5, phaseDeg: 0, amEnabled: false },
    steps: [
      'Rangkai L = 6,6 mH (seri L1+L2), C = 0,1 µF, dan R = 220 Ω secara seri (R ke GND).',
      'Ukur V_R dan Δτ pada rentang f = 0,794 kHz hingga 50,1 kHz (log10 f dari 2,90 s.d. 4,70).',
      'Ulangi dengan mengganti R menjadi 330 Ω, lalu buka tab "Grafik Overlay" untuk membandingkan kurva I_OUT & φ.',
    ],
    hints: [
      'log10(f dalam Hz): misal f = 794 Hz -> log10(794) = 2,90; f = 6310 Hz -> 3,80; f = 50100 Hz -> 4,70.',
      'Pada frekuensi resonansi (~6,2 kHz), arus I_OUT mencapai puncak maksimum dan φ = 0°.',
    ],
    columns: [
      { key: 'logF', label: 'log₁₀(f/Hz)', readOnly: true },
      { key: 'freq', label: 'f', unit: 'kHz', readOnly: true },
      { key: 'iOut220', label: 'IOUT (220Ω)', unit: 'mA' },
      { key: 'phi220', label: 'φ (220Ω)', unit: '°' },
      { key: 'iOut330', label: 'IOUT (330Ω)', unit: 'mA' },
      { key: 'phi330', label: 'φ (330Ω)', unit: '°' },
    ],
    initialRows: [
      { logF: '2.90', freq: '0.794', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '3.20', freq: '1.58', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '3.50', freq: '3.16', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '3.79', freq: '6.20', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '4.10', freq: '12.6', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '4.40', freq: '25.1', iOut220: '', phi220: '', iOut330: '', phi330: '' },
      { logF: '4.70', freq: '50.1', iOut220: '', phi220: '', iOut330: '', phi330: '' },
    ],
    questions: [
      {
        id: 'u4_1a_q1',
        type: 'mcq',
        prompt: 'Bagaimana efek memperbesar nilai R (dari 220 Ω ke 330 Ω) terhadap grafik resonansi I_OUT vs log₁₀ f?',
        options: [
          'Puncak arus I_OUT maksimum menurun dan kurva resonansi menjadi lebih lebar/landai (Q-factor turun), namun f_res tetap sama',
          'Frekuensi resonansi f_res bergeser ke kanan (lebih tinggi)',
          'Puncak arus I_OUT maksimum meningkat tajam',
          'Kurva fasa tidak lagi melewati 0°',
        ],
        correctAnswer: '0',
        explanation:
          'Frekuensi resonansi f_res = 1/(2π√(LC)) tidak bergantung pada R. Memperbesar R hanya menurunkan arus puncak I_max = V_IN/(R+R_int) dan melebarkan bandwidth.',
      },
    ],
  },

  U4_1B: {
    id: 'U4_1B',
    unit: 'Unit IV',
    code: '1B',
    title: 'Frekuensi Resonansi RLC Seri',
    subtitle: 'V_IN = 2,0 Vpp, V_offset = 5 V. Cari f_res eksperimen (3 AP) untuk 8 kombinasi (R, L, C).',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 6200, amplitudeVpp: 2.0, dcOffsetV: 5, phaseDeg: 0, amEnabled: false },
    steps: [
      'Rangkai tiap kombinasi (R, L, C) pada breadboard dengan V_IN = 2,0 Vpp dan V_offset = 5 V (AC Coupling).',
      'Ubah frekuensi hingga gelombang CH1 dan CH2 berimpit fasa-nya (Δτ = 0 atau φ = 0°).',
      'Catat f_res Exp tepat 3 angka penting beserta V_IN, V_R, I_OUT, dan φ.',
    ],
    hints: [
      'Indikator termudah resonansi adalah saat puncak gelombang CH1 dan CH2 tepat sejajar (φ = 0°).',
      'Rumus teori: f_res = 1 / (2π√(LC)).',
    ],
    columns: [
      { key: 'combo', label: 'Kombinasi (R, L, C)', readOnly: true },
      { key: 'fresTeori', label: 'fres Teori', unit: 'kHz', isTheory: true },
      { key: 'fresExp', label: 'fres Exp (3 AP)', unit: 'kHz', require3SigFigs: true },
      { key: 'vIn', label: 'VIN', unit: 'Vpp' },
      { key: 'vR', label: 'VR', unit: 'Vpp' },
      { key: 'iOut', label: 'IOUT', unit: 'mA' },
      { key: 'phi', label: 'φ', unit: '°' },
    ],
    initialRows: [
      { combo: '220 Ω, 3.3 mH, 0.1 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 3.3 mH, 0.1 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '220 Ω, 6.6 mH, 0.1 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 6.6 mH, 0.1 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '220 Ω, 3.3 mH, 1.0 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 3.3 mH, 1.0 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '220 Ω, 6.6 mH, 1.0 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
      { combo: '330 Ω, 6.6 mH, 1.0 µF', fresTeori: '', fresExp: '', vIn: '', vR: '', iOut: '', phi: '' },
    ],
    questions: [
      {
        id: 'u4_1b_q1',
        type: 'mcq',
        prompt: 'Pada rangkaian RLC seri, bagaimana sifat rangkaian saat f < f_res dibandingkan saat f > f_res?',
        options: [
          'Saat f < f_res bersifat kapasitif (X_C > X_L, V_R leading); saat f > f_res bersifat induktif (X_L > X_C, V_R lagging)',
          'Saat f < f_res bersifat induktif (V_R lagging); saat f > f_res bersifat kapasitif (V_R leading)',
          'Keduanya bersifat resistif murni',
          'Saat f < f_res arus selalu maksimum',
        ],
        correctAnswer: '0',
        explanation:
          'Pada frekuensi rendah (f < f_res), X_C = 1/(ωC) dominan sehingga rangkaian bersifat kapasitif. Pada f > f_res, X_L = ωL dominan sehingga bersifat induktif.',
      },
    ],
  },

  U4_2: {
    id: 'U4_2',
    unit: 'Unit IV',
    code: '2',
    title: 'Penapisan AM pada RC Seri',
    subtitle: 'V_IN = 2 Vpp, V_offset = 5 V, m_ind = 80%, f_mod = 20 kHz, R = 330 Ω, C = 1 µF.',
    defaultSigGen: {
      ch1On: true,
      ch2On: false,
      frequencyHz: 20000,
      amplitudeVpp: 2.0,
      dcOffsetV: 5,
      phaseDeg: 0,
      amEnabled: true,
      amModIndex: 0.8,
      amModFreqHz: 20000,
    },
    steps: [
      'Aktifkan mode AM pada Signal Generator (m_ind = 80%, f_mod = 20 kHz), V_IN = 2 Vpp, V_offset = 5 V.',
      'Rangkai LPF RC (R = 330 Ω dari Vout 1 ke tengah, C = 1 µF dari tengah ke GND).',
      'Matikan/nyalakan CH1 & CH2 pada Osiloskop secara bergantian untuk mengamati sinyal input termodulasi AM dan output hasil tapis.',
      'Catat f₁ = f_c, f₂ = |f_c - f_mod|, f₃ = f_c + f_mod, dan V_OUT untuk rentang f_carrier 19,5–20,5 kHz.',
    ],
    hints: [
      'f₁ = f_carrier, f₂ = |f_carrier - 20 kHz|, f₃ = f_carrier + 20 kHz.',
      'Karena R = 330 Ω dan C = 1 µF memiliki f_cut-off ≈ 482 Hz, komponen frekuensi rendah f₂ (0–500 Hz) diloloskan sedangkan f₁ & f₃ diredam oleh Low-Pass Filter!',
    ],
    columns: [
      { key: 'freq', label: 'f_carrier', unit: 'kHz', readOnly: true },
      { key: 'f1', label: 'f₁', unit: 'kHz' },
      { key: 'f2', label: 'f₂', unit: 'kHz' },
      { key: 'f3', label: 'f₃', unit: 'kHz' },
      { key: 'vOut', label: 'V_OUT', unit: 'Vpp' },
    ],
    initialRows: [
      { freq: '19.5', f1: '', f2: '', f3: '', vOut: '' },
      { freq: '19.8', f1: '', f2: '', f3: '', vOut: '' },
      { freq: '20.0', f1: '', f2: '', f3: '', vOut: '' },
      { freq: '20.2', f1: '', f2: '', f3: '', vOut: '' },
      { freq: '20.5', f1: '', f2: '', f3: '', vOut: '' },
    ],
    questions: [
      {
        id: 'u4_2_q1',
        type: 'mcq',
        prompt: 'Pada rangkaian Low-Pass Filter RC (R = 330 Ω, C = 1 µF), komponen frekuensi mana yang paling lolos menuju output saat f_carrier ≈ 20 kHz dan f_mod = 20 kHz?',
        options: [
          'Komponen selisih f₂ = |f_c - f_mod| karena berada di daerah frekuensi rendah di bawah f_cut-off (~482 Hz)',
          'Komponen f₃ = f_c + f_mod (~40 kHz) karena paling tinggi',
          'Semua komponen f₁, f₂, f₃ lolos dengan amplitudo yang sama',
          'Tidak ada sinyal yang lolos sama sekali',
        ],
        correctAnswer: '0',
        explanation:
          'Low-Pass Filter (f_cut-off ≈ 482 Hz) meredam frekuensi tinggi f₁ (~20 kHz) dan f₃ (~40 kHz), sementara meloloskan f₂ = |f_c - f_mod| yang bernilai 0–500 Hz.',
      },
    ],
  },

  U4_3: {
    id: 'U4_3',
    unit: 'Unit IV',
    code: '3',
    title: 'Identifikasi Blackbox',
    subtitle: 'V_IN = 1 Vpp, R_L = 1 kΩ, f ∈ [5, 20] kHz. Gunakan regresi linear y = mx + c untuk mengungkap isi Blackbox!',
    defaultSigGen: { ch1On: true, ch2On: false, frequencyHz: 5000, amplitudeVpp: 1.0, dcOffsetV: 0, phaseDeg: 0, amEnabled: false },
    steps: [
      'Rangkai Modul Blackbox seri dengan Resistor Beban R_L = 1 kΩ ke GND.',
      'Ukur V_RL pada f = 5, 8, 12, 16, 20 kHz dan hitung I_RL = V_RL / R_L.',
      'Perhatikan tren V_RL saat f naik: jika V_RL naik maka RC; jika V_RL turun maka RL.',
      'Transformasikan ke x (1/ω² untuk RC, ω² untuk RL) dan y = (V_IN / I_RL)², lalu cek grafik Regresi Linear untuk menghitung m, c, R, dan L/C.',
    ],
    hints: [
      'Jika V_RL meningkat seiring kenaikan frekuensi, Blackbox berisi RC seri (x = 1/ω², C = 1/√m, R = √c - R_L).',
      'Jika V_RL menurun seiring kenaikan frekuensi, Blackbox berisi RL seri (x = ω², L = √m, R = √c - R_L).',
    ],
    columns: [
      { key: 'freq', label: 'f', unit: 'kHz', readOnly: true },
      { key: 'vRL', label: 'V_RL', unit: 'Vpp' },
      { key: 'iRL', label: 'I_RL', unit: 'mA' },
      { key: 'xVal', label: 'x', readOnly: false },
      { key: 'yVal', label: 'y = (VIN/IRL)²', readOnly: false },
    ],
    initialRows: [
      { freq: '5', vRL: '', iRL: '', xVal: '', yVal: '' },
      { freq: '8', vRL: '', iRL: '', xVal: '', yVal: '' },
      { freq: '12', vRL: '', iRL: '', xVal: '', yVal: '' },
      { freq: '16', vRL: '', iRL: '', xVal: '', yVal: '' },
      { freq: '20', vRL: '', iRL: '', xVal: '', yVal: '' },
    ],
    questions: [
      {
        id: 'u4_3_q1',
        type: 'mcq',
        prompt: 'Bagaimana cara membedakan apakah isi Blackbox adalah rangkaian RC seri atau RL seri dari hasil pengukuran V_RL?',
        options: [
          'Jika V_RL naik saat frekuensi dinaikkan → RC seri; jika V_RL turun saat frekuensi dinaikkan → RL seri',
          'Jika V_RL naik saat frekuensi dinaikkan → RL seri; jika turun → RC seri',
          'V_RL selalu konstan untuk kedua jenis Blackbox',
          'Hanya bisa dibedakan dengan mengukur resistansi DC-nya saja',
        ],
        correctAnswer: '0',
        explanation:
          'Pada RC seri, X_C mengecil saat f naik sehingga arus I_RL dan tegangan V_RL naik. Sebaliknya pada RL seri, X_L membesar saat f naik sehingga V_RL turun.',
      },
    ],
  },
};

export const EXPERIMENT_LIST: ExperimentDefinition[] = Object.values(EXPERIMENTS);
