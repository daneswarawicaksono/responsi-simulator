# AC-Lab Sim — Simulator Praktikum Elektronika AC

Aplikasi web simulasi laboratorium elektronika AC interaktif berbasis client-side untuk persiapan ujian responsi Praktikum Sains Dasar (**Unit III & Unit IV**) berdurasi 45 menit.

## Fitur Utama

### 1. Tiga Mode Aplikasi
* **Latihan Terpandu (*Guided Practice Mode*):** Pilih salah satu dari 10 percobaan Unit III & Unit IV, lengkap dengan *checklist* langkah kerja, *hints*, tombol *Preset Rangkaian*, dan *Formula Cheat-Sheet*.
* **Simulasi Responsi (*45-Minute Exam Mode*):** *Countdown timer* `45:00`, skenario percobaan acak, penguncian tombol *Auto-Set* osiloskop dan *Formula Cheat-Sheet*, serta penilaian otomatis 0–100 (**Pengkabelan 20%**, **Setting Alat 15%**, **Lembar Kerja & 3 Angka Penting 35%**, **Analisis Konsep 30%**).
* **Drill Rumus & Gelombang (*Formula & Wave Recall*):** *Flashcards* interaktif untuk rumus impedansi, $f_c$, $f_{\text{res}}$, beda fasa, dan regresi linear, serta kuis visual 2 gelombang osiloskop.

### 2. Workbench & Instrumen Virtual
* **Breadboard Interaktif, Buffer Board & DC Power Supply:**
  * Breadboard dengan jalur vertikal 5 lubang (*strip highlighting* saat hover) dan rail `GND`.
  * Komponen dengan toleransi realistis yang diacak per sesi ($R$ $220\,\Omega, 330\,\Omega, 1\,\text{k}\Omega$; $C$ $0{,}1\,\mu\text{F}, 1{,}0\,\mu\text{F}$; 2 induktor $3{,}3\,\text{mH}$ dengan resistansi internal DC $R_{\text{int}} \approx 16\text{--}28\,\Omega$; serta modul *Blackbox* $RC/RL$).
  * Validasi *Common Ground* (`SHORT CIRCUIT / GROUND LOOP DETECTED!`), pengecekan Power Supply $15{,}0\,\text{V}$ dan sakelar Buffer `VIN1`, serta deteksi *Open Circuit*.
* **Digital Storage Oscilloscope (HTML5 Canvas 60 FPS):**
  * Grid $10 \times 8$ divisi untuk CH1 (Kuning) & CH2 (Cyan).
  * Kontrol diskret standar 1-2-5 (`Volts/Div`, `Time/Div`), `Position`, `Coupling (AC / DC / GND)`, `Trigger (Source, Slope, Level)`, serta kursor manual ($X_1, X_2, Y_1, Y_2$) untuk membaca $\Delta\tau$ dan $V_{\text{pp}}$.
* **Signal Generator (Dual-Channel + AM):**
  * Frekuensi $100\,\text{Hz}\text{–}100\,\text{kHz}$ (Coarse + Fine), Amplitudo $0{,}1\text{--}10\,\text{V}_{\text{pp}}$, DC Offset $-5\text{V}$ s.d. $+5\text{V}$, Phase $-180^\circ$ s.d. $+180^\circ$, dan Modulasi AM ($m_{\text{ind}} = 80\%$, $f_{\text{mod}} = 20\,\text{kHz}$).
* **Digital Multimeter (DMM):**
  * Mode Ohmmeter ($\Omega$) untuk mengukur $R$, $R_{\text{int}}$ induktor, dan `OL` pada kapasitor, serta Capacitance Meter ($\mu\text{F}$).

### 3. Cakupan Percobaan (Unit III & IV)
* **Unit III:** `1A` Pengukuran Nilai Komponen, `1B` Pengukuran Beda Fasa 2 Isyarat, `2A` Tanggapan $RC$ Seri, `2B` Frekuensi *Cut-Off* $RC$ Seri, `3A` Tanggapan $RL$ Seri, `3B` Frekuensi *Cut-Off* $RL$ Seri (wajib menyertakan $R_{\text{int}}$ induktor).
* **Unit IV:** `1A` Tanggapan $RLC$ Seri (+ Grafik *Overlay* $I_{OUT}$ & $\varphi$ vs $\log_{10} f$), `1B` Frekuensi Resonansi $RLC$ Seri, `2` Penapisan AM pada $RC$ Seri, `3` Identifikasi *Blackbox* (+ Grafik Regresi Linear $y = mx + c$).

## Tech Stack

* **Frontend:** React 19 + TypeScript + Vite
* **Styling:** Tailwind CSS v4 + Lucide React
* **Visualisasi:** HTML5 Canvas (Osiloskop 60 FPS) + Recharts (Bode Overlay & Regresi Linear)
* **Testing:** Vitest

## Menjalankan Secara Lokal

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev

# Build production
npm run build

# Jalankan unit tests
npm test
```

## Struktur Proyek

```text
src/
├── components/       # UI instrumen & workbench (Oscilloscope, Breadboard, SignalGenerator, DMM, Worksheet, Drill)
├── data/             # Definisi 10 percobaan Unit III & IV serta data flashcard/kuis
├── engine/           # Mesin fisika AC, validator rangkaian/ground-loop, cek 3 angka penting, & auto-grader
│   └── __tests__/    # Unit tests untuk physics engine, sig-figs, & circuit validator
├── types/            # Definisi tipe TypeScript
├── App.tsx           # Layout Split Workbench, timer Exam Mode 45 menit, & persistensi localStorage
└── main.tsx
```
