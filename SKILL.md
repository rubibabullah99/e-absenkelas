---
name: eabsen-guru-kelas-gas
description: Membangun, memelihara, dan mengembangkan aplikasi E-Absen Guru Kelas (1 Guru 1 Kelas) berbasis Google Apps Script (Code.gs, Index.html, appsscript.json) dan Google Spreadsheet dengan prinsip zero dummy data, biodata siswa lengkap + download data siswa, kop surat 1 gambar wajib, absensi per pertemuan ke- (tanpa jam ke-), keterangan otomatis Sakit/Izin, rekap tanggal pertemuan + grafik, dan cetak A4/F4.
---

# Skill: E-Absen Guru Kelas (1 Guru 1 Kelas) — GAS Edition

## Tujuan
Gunakan skill ini saat membuat atau memodifikasi aplikasi **E-Absen Guru Kelas (1 Guru 1 Kelas)** berbasis **Google Apps Script (`Code.gs`, `Index.html`, `appsscript.json`)** agar seluruh spesifikasi PRD, skema Google Spreadsheet, dan pengalaman pengguna tetap konsisten.

## Aturan Mutlak (Jangan Dilanggar)
1. **Basis Teknologi GAS Murni**: Gunakan `Code.gs`, `Index.html`, `appsscript.json`, dan `.clasp.json` (tanpa dependensi framework backend lain). Pertahankan integrasi `google.script.run` / `doPost` sekaligus *fallback* `localStorage` agar dapat dipratinjau lokal di Antigravity IDE maupun di-deploy ke Google Apps Script.
2. **Zero Dummy Data**: Kondisi awal saat aplikasi dibuka, saat database tenant baru dibuat, maupun setelah reset wajib 100% kosong (0 data). Template Excel `.xlsx` juga hanya berisi baris header.
3. **Fokus 1 Guru 1 Kelas**: Aplikasi difokuskan untuk 1 guru kelas mengelola 1 kelas binaan (wali kelas). Label jabatan penandatangan adalah **Guru Kelas** (mendampingi **Kepala Sekolah**).
4. **Skema 4 Tab Spreadsheet per Tenant**:
   - `Konfigurasi`: `['Kunci', 'Nilai']` (dengan chunking > 45.000 karakter untuk gambar kop base64).
   - `Master_Kelas`: `['ID_Kelas', 'Nama_Kelas', 'Keterangan']` (1 kelas binaan aktif).
   - `Master_Siswa`: `['ID_Siswa', 'Nama_Lengkap', 'Jenis_Kelamin', 'NISN', 'NIS', 'Kelas', 'Tempat_Lahir', 'Tanggal_Lahir', 'Alamat', 'Nama_Ibu', 'Nama_Ayah', 'No_Telepon_Ortu']` — wajib diformat teks `@` agar awalan `0` pada NISN, NIS, dan No. Telepon Ortu tidak hilang.
   - `Data_Absensi`: `['ID_Sesi', 'Tanggal', 'Kelas', 'Kegiatan', 'Pertemuan_Ke', 'Jurnal', 'Data_Siswa_JSON', 'Updated_At', 'Mata_Pelajaran', 'Jam_Ke']` — kolom baru diletakkan di paling kanan dan diformat teks `@` agar kompatibel penuh dengan database tenant lama dan nilai `Jam_Ke` seperti `1-2` tidak berubah menjadi tanggal.
5. **Modul 2 — Kelas Binaan, Daftar Mapel, Identitas Siswa Lengkap & Download Data**:
   - Menyediakan pengelolaan 1 Kelas Binaan & Daftar Mata Pelajaran Kelas Binaan (opsional/pilih cepat).
   - Menyediakan input & edit lengkap: Nama Lengkap, L/P, NISN, NIS, Kelas, Tempat Lahir, Tanggal Lahir, Alamat, Nama Ibu, Nama Ayah, dan No. Telepon Ortu.
   - Menyediakan tombol **Template .xlsx**, **Import .xlsx**, **Download Siswa (.xlsx)**, dan **Download Siswa (.json)**.
6. **Navigasi Kiosk Grid & Kop Surat 1 Gambar Wajib**:
   - Beranda memakai kartu menu kotak-kotak (Kiosk Grid) dengan tombol **Menu Utama**.
   - Kop surat hanya menggunakan 1 unggahan gambar kop sekolah wajib (pengatur lebar 40%–100% & perataan Kiri/Tengah/Kanan), tanpa logo tambahan dan tanpa editor teks baris kop.
7. **Sesi Absensi Harian**: Menggunakan **Tanggal Absensi**, **Mata Pelajaran**, dan **Jam Ke-** (tanpa kolom input **Pertemuan Ke-** pada form absensi harian). Input **Keterangan** muncul otomatis hanya saat memilih **Sakit (S)** atau **Izin (I)**.
8. **Rekap, Grafik, & Cetak A4/F4**: Mendukung filter **Semua Mata Pelajaran** (menampilkan akumulasi total H, S, I, A, % Hadir tanpa kolom tanggal & pertemuan) maupun filter **Masing-Masing Mata Pelajaran** (menampilkan kolom tanggal & pertemuan `P-1`, `P-2`, dst. beserta `Jam Ke-` & `DD/MM` sebelum total `H`, `S`, `I`, `A`, `% Hadir`), dilengkapi lampiran rincian S/I, grafik batang & donat dinamis sesuai filter mapel, serta cetak **A4** dan **F4** (Portrait & Landscape).
