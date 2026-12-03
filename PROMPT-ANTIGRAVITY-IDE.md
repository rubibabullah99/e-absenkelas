# Prompt Siap Pakai untuk Antigravity IDE (E-Absen Guru Kelas — GAS Edition)

Salin seluruh teks di dalam blok kode berikut dan tempelkan ke chat **Antigravity IDE** setelah membuka folder proyek ini (`appsscript.json`, `Code.gs`, `Index.html`, `PRD.md`, `SKILL.md`, `.clasp.json`, `.claspignore`):

```text
Saya sudah memasukkan folder proyek Google Apps Script untuk aplikasi "E-Absen Guru Kelas (1 Guru 1 Kelas — White-Label & Full Editable)" ke dalam workspace ini (`appsscript.json`, `Code.gs`, `Index.html`, `PRD.md`, `SKILL.md`, `.clasp.json`).

Baca `PRD.md`, `SKILL.md`, `Code.gs`, dan `Index.html`, lalu pastikan seluruh kebutuhan aplikasi berikut terimplementasi dengan lengkap, rapi, dan siap di-push ke Google Apps Script (`clasp push`) maupun dipratinjau secara lokal di IDE:

1. Basis Teknologi & Arsitektur:
   - Murni menggunakan Google Apps Script (`Code.gs`, `Index.html`, `appsscript.json`, `.clasp.json`).
   - `Code.gs` mendukung `doGet(e)` dan `doPost(e)`, `LockService`, `PropertiesService` (`ADMIN_PIN`), registry `Master_Tenants` di spreadsheet utama, serta 4 tab terpisah per spreadsheet guru kelas (`Konfigurasi`, `Master_Kelas`, `Master_Siswa`, `Data_Absensi`) dengan chunking konfigurasi > 45.000 karakter dan format teks `@`.
   - `Index.html` menggunakan Tailwind CSS, Lucide Icons, Chart.js, dan SheetJS (`xlsx`), dengan integrasi `google.script.run` / Web App GAS sekaligus fallback `localStorage` untuk pratinjau lokal di Antigravity IDE.

2. Konteks Khusus Guru Kelas (1 Guru 1 Kelas):
   - Difokuskan untuk 1 guru kelas memegang 1 kelas binaan (wali kelas).
   - Modul 01 (Identitas & Kop Sekolah): upload 1 gambar kop sekolah wajib (skala lebar 40%-100%, perataan Kiri/Tengah/Kanan, tanpa logo tambahan/editor teks kop), Nama Kelas Binaan, Tahun Ajaran, Semester, Nama Guru Kelas, NIP/NUPTK Guru Kelas, Nama Kepala Sekolah, NIP Kepala Sekolah, Tempat TTD, dan Tanggal TTD.

3. Modul 02 (Kelas Binaan & Identitas Siswa Lengkap + Download Data Siswa):
   - Kelola 1 kelas binaan (tambah/edit nama kelas binaan).
   - CRUD data siswa lengkap dengan kolom: `Nama Lengkap`, `Jenis Kelamin (L/P)`, `NISN`, `NIS`, `Kelas`, `Tempat Lahir`, `Tanggal Lahir`, `Alamat`, `Nama Ibu`, `Nama Ayah`, dan `No. Telepon Ortu` (NISN, NIS, dan No. Telepon Ortu wajib disimpan sebagai teks `@` agar angka 0 di depan tetap utuh).
   - Tampilkan biodata siswa & orang tua secara rapi pada tampilan tabel desktop maupun kartu mobile, lengkap dengan pencarian cepat.
   - Sediakan tombol:
     * `Template .xlsx` (header lengkap, 0 baris dummy)
     * `Import .xlsx` (membaca seluruh kolom baru maupun file lama)
     * `Download Siswa (.xlsx)` (mengunduh seluruh data siswa lengkap ke Excel)
     * `Download Siswa (.json)` (mengunduh arsip data siswa dalam format JSON)

4. Modul 03, 04, 05 & Aturan Mutlak Referensi:
   - ZERO DUMMY DATA: 100% kosong saat awal dibuka dan setelah di-reset.
   - Gerbang Kode Akses ringan (tersimpan otomatis di perangkat) + Panel Admin Pembuat berpelindung PIN Admin.
   - Navigasi utama Kiosk Grid dengan tombol "Menu Utama" untuk kembali ke beranda.
   - Modul 03 (Absensi Harian): hanya memakai "Tanggal Pertemuan" dan "Pertemuan Ke-" (tanpa "Jam Ke-"), tombol "Hadir Semua (H)", serta input "Keterangan" otomatis muncul saat memilih Sakit (S) atau Izin (I).
   - Modul 04 (Rekap & Grafik): filter Bulanan/Semesteran, KPI, grafik batang & donat, tabel rekap dengan kolom tanggal pertemuan (`DD/MM`) sebelum total H, S, I, A, % Hadir, lampiran S & I, dan Export Excel.
   - Modul 05 (Cetak A4 / F4): cetak presisi A4 & F4 (Portrait & Landscape) dengan 1 gambar kop sekolah, tabel rekap tanggal pertemuan (opsi 5 pertemuan, 4 pertemuan, atau aktual), lampiran S & I, serta tanda tangan Kepala Sekolah dan Guru Kelas.

Silakan verifikasi dan lengkapi seluruh kode di `Index.html` dan `Code.gs` jika ada bagian yang masih perlu disempurnakan, lalu konfirmasi bahwa folder proyek siap dijalankan.
```
