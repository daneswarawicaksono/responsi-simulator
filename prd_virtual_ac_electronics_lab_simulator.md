# PRD: Virtual AC Electronics Lab Simulator (Persiapan Responsi 45 Menit)

## 1. Product Overview & Objective

* **Nama Produk:** AC-Lab Sim (Simulator Praktikum Elektronika AC Interaktif)

* **Tujuan:** Membangun aplikasi web simulasi laboratorium elektronika AC yang realistis untuk melatih mahasiswa menghadapi ujian responsi Praktikum Sains Dasar (Unit III & Unit IV) berdurasi 45 menit. Pengguna harus bisa merangkai komponen secara interaktif, menghubungkan kabel *jumper* dan *probe* tanpa salah *ground*, mengoperasikan *Power Supply*, *Signal Generator*, *Multimeter*, dan *Oscilloscope* dari nol, mengisi tabel lembar kerja sesuai aturan angka penting, serta menjawab soal analisis konsep dan regresi linear.

* **Rekomendasi Tech Stack:** React + TypeScript + Tailwind CSS + HTML5 Canvas (untuk rendering gelombang osiloskop *real-time* 60 FPS) + Recharts/Chart.js (untuk grafik $I_{OUT}$ vs $\log_{10} f$, $\varphi$ vs $\log_{10} f$, dan Regresi Linear *Blackbox*). Seluruh kalkulasi fisika berjalan di *client-side* tanpa memerlukan *backend*.

## 2. Mode Aplikasi (User Flows)

1. **Mode Latihan Terpandu (*Guided Practice Mode*):**

   * Pengguna memilih salah satu percobaan dari Unit III atau Unit IV.

   * Dilengkapi *checklist* langkah kerja, tombol *Hint* (petunjuk pengkabelan & *setting* alat), dan panel rumus yang bisa dibuka kapan saja.

2. **Mode Simulasi Responsi (*45-Minute Exam Mode*):**

   * *Countdown timer* berjalan mundur dari `45:00`.

   * Sistem mengacak 1 skenario percobaan lengkap (misal: Analisis $RC$ seri 2A+2B, Analisis $RL$ seri 3A+3B, atau $RLC$ seri 1A+1B) lengkap dengan lembar kerja tabel dan pertanyaan analisis konsepnya.

   * Tombol *Auto-Set* pada Osiloskop dan *Formula Cheat-Sheet* **dikunci/dinonaktifkan**.

   * Di akhir sesi, sistem memberikan skor penilaian (0–100) berdasarkan: kebenaran pengkabelan, ketepatan *setting* alat (termasuk *Power Supply* $15\,\text{V}$ dan *Switch* `VIN1`), akurasi pembacaan osiloskop ($\Delta\tau, V_{IN}, V_R$), kepatuhan **aturan 3 angka penting**, perhitungan error $f_c$ (dengan efek resistansi internal induktor $R_{\text{int}}$), dan ketepatan jawaban analisis konsep.

3. **Mode Drill Rumus & Konsep (*Formula & Wave Recall*):**

   * *Flashcards* interaktif untuk rumus impedansi, beda fasa, $f_c$, $f_{\text{res}}$, dan persamaan regresi linear *blackbox*.

   * Kuis cepat visual: menampilkan gambar 2 gelombang di osiloskop dengan skala *Time/Div* & *Volt/Div* tertentu, lalu pengguna harus menebak *leading/lagging*, jenis rangkaian ($RC$/$RL$/$RLC$), kondisi $f < f_{\text{res}}$ vs $f > f_{\text{res}}$, serta menghitung $\varphi$.

## 3. Spesifikasi Workbench & Instrumen Virtual

### A. Inventaris Komponen & Board Rangkaian (Interactive Wiring)

Pengguna dapat menyeret (*drag-and-drop*) komponen ke *breadboard* virtual dan menarik kabel *jumper* / *probe* BNC antar titik (*node*):

* **Komponen Modul (dengan parameter riil/non-ideal):**

  * Resistor: $220\,\Omega$ dan $330\,\Omega$ (toleransi $\pm 1\text{--}2\%$), serta resistor beban $R_L = 1\,\text{k}\Omega$ (untuk *Blackbox*).

  * Kapasitor: $0{,}1\,\mu\text{F}$ dan $1{,}0\,\mu\text{F}$ (resistansi DC sangat besar/OL pada ohmmeter, toleransi $\pm 5\%$).

  * Induktor: 2 buah $3{,}3\,\text{mH}$ (bisa diseri menjadi $6{,}6\,\text{mH}$). **Wajib memiliki resistansi internal DC realistis ($R_{\text{int}} \approx 15\text{--}30\,\Omega$ per induktor)** karena di Lembar Kerja Unit III Percobaan 3B, efek resistansi internal induktor wajib diukur dengan multimeter dan dimasukkan ke perhitungan $f_c$ teori!

  * *Buffer Circuit Board* (input BNC `VIN1`, sakelar `VIN1/VIN2`, pin output `Vout 1`, `GND`, dan input daya) + *Power Supply* DC (wajib diatur ke $15\,\text{V}$).

  * Modul *Blackbox* misterius (menyembunyikan rangkaian $RC$ seri atau $RL$ seri).

* **Aturan Validasi Pengkabelan (Krusial untuk Lab Nyata):**

  * **Common Ground Check:** *Clip* hitam (*Ground*) dari *Buffer/Signal Generator*, Probe CH1 Osiloskop, dan Probe CH2 Osiloskop terhubung secara internal ke *ground* yang sama. Jika pengguna menaruh *ground* CH2 bukan di titik referensi `GND` rangkaian, muncul peringatan **"SHORT CIRCUIT / GROUND LOOP DETECTED!"**.

  * **Power & Switch Check:** Jika *Power Supply* belum disetel ke $15\,\text{V}$ atau sakelar *Buffer Board* tidak di posisi `VIN1`, sinyal `Vout 1` bernilai $0\,\text{V}$.

  * **Open Circuit / Missing Probe Check:** Jika ada kaki komponen atau *probe* belum tersambung, layar osiloskop menampilkan garis datar (*flat line*).

### B. Signal Generator Virtual (Dual-Channel + Modulasi AM)

* **Output Toggle:** CH1 ON/OFF dan CH2 ON/OFF.

* **Waveform:** Sinusoidal (default) + **Mode AM (Amplitude Modulation)** khusus Percobaan 2 Unit IV ($m_{\text{ind}} = 80\%$, $f_{\text{mod}} = 20\,\text{kHz}$).

* **Frequency ($f$):** $100\,\text{Hz}$ – $100\,\text{kHz}$ dengan kontrol *Coarse* dan *Fine* (ketelitian hingga 3 angka penting untuk mencari $f_c$ dan $f_{\text{res}}$).

* **Amplitude ($V_{IN}$):** $0{,}1$ – $10\,\text{V}_{\text{pp}}$.

* **DC Offset ($V_{\text{offset}}$):** $-5\,\text{V}$ hingga $+5\,\text{V}$ ($4\,\text{V}$ untuk Unit III, $5\,\text{V}$ untuk Unit IV).

* **Phase ($\varphi$):** $-180^\circ$ hingga $+180^\circ$ (untuk Percobaan 1B Unit III).

### C. Digital Storage Oscilloscope (Dual-Channel, HTML5 Canvas)

Layar grid $10 \times 8$ divisi dengan kurva CH1 (Kuning, $v_{in}(t)$) dan CH2 (Cyan, $v_R(t)$ atau $v_{\text{out}}(t)$):

* **Vertical Controls (Per Channel):** `Volts/Div` ($10\,\text{mV}$ – $5\,\text{V}$), `Position`, `Coupling (AC / DC / GND)` (**Wajib!** Agar pengguna terbiasa memindahkan ke **AC Coupling** saat $V_{\text{offset}} = 4\text{--}5\,\text{V}$), dan `CH1/CH2 Display Toggle` (wajib dimatikan bergantian pada Percobaan 2 Unit IV *Filtering AM*).

* **Horizontal Controls:** `Time/Div` ($1\,\mu\text{s}$ – $1\,\text{ms}$) dan `Horizontal Position`.

* **Trigger Controls:** `Source` (CH1/CH2), `Slope` (Rising/Falling), dan `Trigger Level` (gelombang bergeser tidak stabil jika *trigger* di luar rentang amplitudo).

* **Measurement Tools:** Manual Cursors ($X_1, X_2$ untuk $\Delta\tau$; $Y_1, Y_2$ untuk $\text{V}_{\text{pp}}$). Fitur *Auto-Set* & *Auto-Readout* disembunyikan pada *Exam Mode*.

### D. Digital Multimeter (DMM) Virtual

* Mode Ohmmeter ($\Omega$) dan Capacitance Meter ($\mu\text{F}$).

* Mengukur resistansi resistor ($220\,\Omega, 330\,\Omega$), **resistansi internal induktor** ($3{,}3\,\text{mH}$), resistansi kapasitor (menampilkan `OL` / tak hingga), dan kapasitansi ($0{,}1\,\mu\text{F}, 1{,}0\,\mu\text{F}$).

## 4. Cakupan Lengkap Skenario Percobaan & Lembar Kerja (Unit III & IV)

| Modul | Kode | Nama Percobaan | Struktur Tabel Lembar Kerja & Soal Analisis Wajib | 
| ----- | ----- | ----- | ----- | 
| **Unit III** | **1A** | Pengukuran Nilai Komponen | Tabel resistansi 6 komponen ($R, L, C$) & kapasitansi 2 kapasitor. **Esai:** Resistansi ideal induktor ($0\,\Omega$) & kapasitor ($\infty\,\Omega$) beserta asal resistansi riilnya. | 
| **Unit III** | **1B** | Pengukuran Beda Fasa 2 Isyarat | Tabel $\varphi \in [-180^\circ, 180^\circ]$ (step $45^\circ$) vs $\Delta\tau\,(\mu\text{s})$ untuk $f=1\,\text{kHz}$ & $10\,\text{kHz}$. **Esai:** Rumus $\varphi = \Delta\tau \times f \times 360^\circ$ & konvensi tanda $\Delta\tau$. | 
| **Unit III** | **2A** | Tanggapan $RC$ Seri | $V_{IN}=2{,}2\,\text{V}_{\text{pp}}, V_{\text{offset}}=4\,\text{V}, R=220\,\Omega, C=0{,}1\,\mu\text{F}$. Tabel $f$ ($0{,}7, 2{,}2, 7, 22, 70\,\text{kHz}$) vs $V_R, I_{OUT}, \Delta\tau, \varphi$. **Esai:** Tren saat $f$ naik. | 
| **Unit III** | **2B** | Frekuensi *Cut-Off* $RC$ Seri | $V_{IN}=2{,}8\,\text{V}_{\text{pp}}, V_{\text{offset}}=4\,\text{V}$. Tabel 4 kombinasi $(R, C)$ dengan kolom: `fc Teori`, `fc Exp (3 AP)`, `Error fc (%)`, `VR`, `IOUT`, `φ`. **Esai:** Teori $f=f_c$, indikator termudah ($V_R$), penyebab error. | 
| **Unit III** | **3A** | Tanggapan $RL$ Seri | $V_{IN}=2{,}2\,\text{V}_{\text{pp}}, V_{\text{offset}}=4\,\text{V}, R=220\,\Omega, L=6{,}6\,\text{mH}$. Tabel $f$ ($0{,}7\text{--}70\,\text{kHz}$) vs $V_R, I_{OUT}, \Delta\tau, \varphi$. **Esai:** Tren saat $f$ naik. | 
| **Unit III** | **3B** | Frekuensi *Cut-Off* $RL$ Seri | $V_{IN}=2{,}8\,\text{V}_{\text{pp}}, V_{\text{offset}}=4\,\text{V}$. Tabel 4 kombinasi $(R, L)$ dengan kolom `fc Teori` (**wajib memasukkan $R_{\text{int}}$ induktor**), `fc Exp (3 AP)`, `Error fc (%)`, `VR`, `IOUT`, `φ`. **Esai:** Indikator termudah & penyebab error. | 
| **Unit IV** | **1A** | Tanggapan $RLC$ Seri | $V_{IN}=2{,}0\,\text{V}_{\text{pp}}, V_{\text{offset}}=5\,\text{V}, L=6{,}6\,\text{mH}, C=0{,}1\,\mu\text{F}$ untuk **2 variasi $R$ ($220\,\Omega$ & $330\,\Omega$)**. Tabel $f$ ($0{,}794\text{--}50{,}1\,\text{kHz}$) & $\log_{10} f$ ($2{,}90\text{--}4{,}70$). **Grafik Overlay:** $I_{OUT}$ vs $\log_{10} f$ dan $\varphi$ vs $\log_{10} f$ pada 1 bidang kartesian. **Esai:** Frekuensi $I_{OUT}$ max & efek perubahan $R$. | 
| **Unit IV** | **1B** | Frekuensi Resonansi $RLC$ Seri | $V_{IN}=2{,}0\,\text{V}_{\text{pp}}, V_{\text{offset}}=5\,\text{V}$. Tabel **8 kombinasi $(R, L, C)$** dengan kolom: `fres Teori`, `fres Exp (3 AP)`, `VIN`, `VR`, `IOUT`, `φ`. **Esai:** Teori $f=f_{\text{res}}$, indikator termudah ($\varphi = 0^\circ$), perbedaan $f < f_{\text{res}}$ vs $f > f_{\text{res}}$. | 
| **Unit IV** | **2** | Penapisan AM pada $RC$ Seri | $V_{IN}=2\,\text{V}_{\text{pp}}, V_{\text{offset}}=5\,\text{V}, m_{\text{ind}}=80\%, f_{\text{mod}}=20\,\text{kHz}, R=330\,\Omega, C=1\,\mu\text{F}$. Tabel $f$ ($19{,}5\text{--}20{,}5\,\text{kHz}$) dengan kolom $f_1, f_2, f_3, f_{\text{out}}, V_{OUT}$. **Esai:** Frekuensi dominan ($f_1$) & teori *Low-Pass Filter*. | 
| **Unit IV** | **3** | Identifikasi *Blackbox* | $V_{IN}=1\,\text{V}, R_L=1\,\text{k}\Omega, f \in [5, 20]\,\text{kHz}$. Tabel $(f, V_{RL}, I_{RL})$ & tabel transformasi $(x, y)$, grafik regresi linear, serta input estimasi $m, c, R,$ dan $L/C$. **Esai:** Identifikasi jenis komponen & rumus regresi. | 

## 5. Physics & Math Simulation Engine

Mesin kalkulasi menghitung respons *steady-state* secara *real-time* (dengan $\omega = 2\pi f$ dan $R_{\text{tot}} = R + R_{\text{int,induktor}}$):

* **Reaktansi:** $X_C = \frac{1}{\omega C}$, $X_L = \omega L$

* **Rangkaian $RC$ Seri (Output di $R$):**
  $$V_R = \frac{R}{\sqrt{R^2 + X_C^2}} V_{IN}, \qquad \varphi = +\arctan\left(\frac{1}{\omega R C}\right), \qquad f_c = \frac{1}{2\pi RC}$$

* **Rangkaian $RL$ Seri (Output di $R$, dengan resistansi internal induktor $R_{\text{int}}$):**
  $$V_R = \frac{R}{\sqrt{(R + R_{\text{int}})^2 + X_L^2}} V_{IN}, \qquad \varphi = -\arctan\left(\frac{\omega L}{R + R_{\text{int}}}\right), \qquad f_{c,\text{teori}} = \frac{R + R_{\text{int}}}{2\pi L}$$

* **Rangkaian $RLC$ Seri (Output di $R$):**
  $$V_R = \frac{R}{\sqrt{R_{\text{tot}}^2 + (X_L - X_C)^2}} V_{IN}, \qquad \varphi = -\arctan\left(\frac{\omega L - \frac{1}{\omega C}}{R_{\text{tot}}}\right), \qquad f_{\text{res}} = \frac{1}{2\pi\sqrt{LC}}$$

* **Error Persentase:**
  $$\text{Error}\,(\%) = \left|\frac{f_{\text{exp}} - f_{\text{teori}}}{f_{\text{teori}}}\right| \times 100\%$$

* **Regresi Linear Blackbox ($y = mx + c$):**
  * $y = (V_{IN}/I_{RL})^2$
  * Jika $RC$: $x = 1/\omega^2$, $C = 1/\sqrt{m}$, $R = \sqrt{c} - R_L$
  * Jika $RL$: $x = \omega^2$, $L = \sqrt{m}$, $R = \sqrt{c} - R_L$

## 6. Sistem Pencatatan Data, Auto-Grader & Soal Analisis

1. **Manual Lab Worksheet & Significant Figures Checker:**

   * Pengguna mengetik sendiri hasil bacaan $V_{IN}, V_R, \Delta\tau$ serta perhitungan $I_{OUT}, \varphi,$ dan `Error (%)`.

   * Sistem memvalidasi **ketelitian 3 angka penting** pada kolom $f_c$ dan $f_{\text{res}}$ sesuai instruksi lembar kerja.

   * Jika pada Percobaan 3B ($RL$) pengguna lupa memasukkan $R_{\text{int}}$ induktor ke perhitungan $f_{c,\text{teori}}$, sistem memberi *feedback* khusus: *"Jangan lupa tambahkan resistansi internal induktor hasil ukur Multimeter ke dalam $R_{\text{total}}$!"*

2. **Interactive Concept & Essay Quiz (Sesuai Lembar Kerja):**

   * Di bawah setiap tabel, sediakan soal pilihan ganda/isian singkat terstruktur yang menguji seluruh pertanyaan esai di Lembar Kerja (misalnya: mengapa $V_R$ paling mudah untuk $f_c$ sedangkan $\varphi = 0^\circ$ paling mudah untuk $f_{\text{res}}$; efek perubahan $R$ pada grafik $RLC$; alasan $f_1$ dominan pada AM *filtering*).

3. **Real-Time Overlay Bode Plot & Linear Regression Generator:**

   * Khusus Unit IV Percobaan 1A, grafik mampu menumpuk (*overlay*) kurva $R = 220\,\Omega$ dan $R = 330\,\Omega$ pada satu bidang kartesian ($I_{OUT}$ vs $\log_{10} f$ dan $\varphi$ vs $\log_{10} f$).

   * Khusus Unit IV Percobaan 3, menyediakan plot regresi linear $(x, y)$ dengan garis *best-fit* dan kalkulasi otomatis $m, c$ untuk verifikasi hitungan manual pengguna.

## 7. Panduan UI/UX & Instruksi Implementasi Bertahap (Antigravity)

* **Layout (Split Workbench):** Atas Kiri (Breadboard, Buffer Board, Power Supply $15\,\text{V}$, Komponen), Atas Kanan (Layar Osiloskop + Knob), Bawah Kiri (Signal Generator Sinus/AM + Multimeter), Bawah Kanan (Tab Lembar Kerja + Soal Analisis, Grafik Overlay/Regresi, dan Formula Drawer).

> **Prompt Tambahan untuk Antigravity:**
> Bangun aplikasi ini secara bertahap:
> 1. **Phase 1:** Physics Engine (termasuk efek $R_{\text{int}}$ induktor & sinyal AM) + Oscilloscope Canvas (AC/DC Coupling, Trigger, Cursors) + Signal Generator.
> 2. **Phase 2:** Interactive Breadboard, Buffer Circuit Board ($15\,\text{V}$), Multimeter (ukur $R, R_{\text{int}}, C$), dan validasi *Common Ground*.
> 3. **Phase 3:** Manual Lab Worksheet (sesuai kolom Lembar Kerja Unit III & IV + cek 3 angka penting), Soal Analisis Konsep, Grafik Overlay/Regresi Linear, dan 45-Minute Responsi Exam Mode.