# PRD — E-Absen Guru Kelas (1 Guru 1 Kelas) — GAS Edition

## 1. Ringkasan Produk
**E-Absen Guru Kelas** adalah aplikasi pencatatan, rekapitulasi, dan pelaporan kehadiran siswa berbasis **Google Apps Script (`Code.gs`, `Index.html`, `appsscript.json`)** dan **Google Spreadsheet** yang dirancang khusus untuk **1 Guru Kelas (Wali Kelas) mengelola 1 Rombongan Belajar (1 Kelas)**.

Aplikasi ini mengadopsi penuh standar PRD dan arsitektur *E-Absen Mata Pelajaran* (white-label, *full editable*, *zero dummy data*, *kiosk grid*, *kop surat 1 gambar wajib*, *pertemuan ke-* tanpa *jam ke-*, *keterangan otomatis untuk Sakit & Izin*, rekap tanggal pertemuan + grafik, dan cetak **A4/F4 Portrait & Landscape**), dengan penyesuaian alur kerja untuk **1 Guru 1 Kelas** serta perluasan biodata siswa lengkap beserta fitur download data siswa.

## 2. Prinsip & Aturan Mutlak
1. **Zero Dummy Data:** Saat pertama kali dibuka (baik pada spreadsheet baru maupun tampilan UI), seluruh data dalam kondisi 0/kosong (0 kelas binaan, 0 siswa, 0 sesi absensi). Template Excel `.xlsx` juga hanya berisi baris header tanpa baris contoh data.
2. **Konteks 1 Guru 1 Kelas:** Setiap akun/kode akses guru kelas mengelola **1 kelas binaan** miliknya (contoh: `Kelas 4A` atau `Kelas 1`). Seluruh modul (Identitas, Siswa, Absensi, Rekap, dan Cetak) langsung berpusat pada kelas binaan tersebut.
3. **Arsitektur GAS Murni + Multi-Tenant:**
   - 1 proyek Google Apps Script pusat (`Code.gs`, `Index.html`, `appsscript.json`) dengan `doGet(e)` & `doPost(e)`.
   - Tab `Master_Tenants` pada spreadsheet utama memetakan `Kode_Akses` pembeli/guru ke file Google Spreadsheet terpisah miliknya (`Spreadsheet_ID`).
   - Tersedia *fallback* `localStorage` sehingga dapat dipratinjau langsung secara lokal di Antigravity IDE maupun di-deploy sebagai Web App GAS.
4. **Akses Ringan + Panel Admin PIN:** Guru kelas cukup memasukkan **Kode Akses** (tersimpan otomatis di perangkat), sedangkan pembuatan database baru/aktivasi lisensi dilindungi **PIN Admin** (`ScriptProperties`).
5. **Navigasi Kiosk Grid:** Beranda menggunakan kartu-kartu modul besar dengan tombol **Menu Utama** untuk kembali ke beranda.
6. **Kop Surat 1 Gambar Wajib:** Hanya 1 unggahan gambar kop sekolah (atur lebar 40%–100% dan perataan Kiri/Tengah/Kanan) tanpa logo terpisah dan tanpa editor teks baris kop.

## 3. Spesifikasi Fitur per Modul
- **Modul 01 — Identitas & Kop Sekolah:**
  - Upload 1 gambar kop sekolah wajib (kompresi otomatis + *chunking* > 45.000 karakter di `Konfigurasi`).
  - Input **Nama Kelas Binaan** (otomatis menyinkronkan kelas binaan guru kelas), **Tahun Ajaran**, **Semester**, **Nama Guru Kelas**, **NIP / NUPTK Guru Kelas**, **Nama Kepala Sekolah**, **NIP Kepala Sekolah**, **Kota/Tempat TTD**, dan **Tanggal TTD Laporan**.
- **Modul 02 — Kelas Binaan, Daftar Mata Pelajaran, & Identitas Siswa Lengkap:**
  - **2A. Pengaturan 1 Kelas Binaan:** Tambah/edit nama kelas binaan & keterangan wali kelas (1 kelas aktif).
  - **2B. Daftar Mata Pelajaran Kelas Binaan:** Kelola daftar mata pelajaran harian yang diajarkan guru kelas agar dapat dipilih cepat saat absensi harian.
  - **2C. Identitas Siswa Lengkap (Full CRUD):**
    - `Nama Lengkap`, `Jenis Kelamin (L/P)`, `NISN`, `NIS`, `Kelas` (otomatis terisi kelas binaan), `Tempat Lahir`, `Tanggal Lahir`, `Alamat`, `Nama Ibu`, `Nama Ayah`, dan `No. Telepon Ortu`.
    - Pencarian cepat berdasarkan nama, NISN, NIS, alamat, atau nama orang tua.
    - **Template .xlsx** (header lengkap, 0 baris dummy), **Import .xlsx**, **Download Siswa (.xlsx)**, dan **Download Siswa (.json)**.
- **Modul 03 — Absensi Harian Kelas:**
  - Input sesi berdasarkan **Tanggal Absensi**, **Mata Pelajaran**, dan **Jam Ke-** (tanpa kolom input **Pertemuan Ke-**), serta Jurnal/Kegiatan Harian opsional.
  - Tombol **Hadir Semua (H)**, tombol status cepat `H` / `S` / `I` / `A` per siswa, dan input **Keterangan** otomatis muncul saat memilih **Sakit (S)** atau **Izin (I)**.
  - Riwayat absensi harian tersimpan lengkap dengan info Mata Pelajaran & Jam Ke- untuk diedit atau dihapus kapan saja.
- **Modul 04 — Rekap & Grafik:**
  - Filter **Rekap Bulanan** (`YYYY-MM`) atau **Rekap Semesteran** (`Ganjil` Jul–Des / `Genap` Jan–Jun), dilengkapi filter **Semua Mata Pelajaran** maupun **Masing-Masing Mata Pelajaran**.
  - KPI ringkasan (`H`, `S`, `I`, `A`, `% Hadir`) dan grafik batang & donat (Chart.js) dinamis mengikuti filter Mata Pelajaran.
  - Jika filter **Semua Mata Pelajaran**: menampilkan akumulasi total `H`, `S`, `I`, `A`, `% Hadir` (tanpa kolom tanggal & pertemuan). Jika filter **Masing-Masing Mata Pelajaran**: menampilkan kolom tanggal & pertemuan berurutan (`P-1`, `P-2`, dst. beserta `Jam Ke-` & `DD/MM`) sebelum total `H`, `S`, `I`, `A`, `% Hadir`, lengkap dengan lampiran rincian S & I dan **Export Excel (.xlsx)** 3 sheet (`Rekap_Kehadiran`, `Daftar_Sesi_Harian`, `Keterangan_Sakit_Izin`).
- **Modul 05 — Cetak Laporan A4 / F4:**
  - Preset kertas presisi: **A4 Portrait**, **A4 Landscape**, **F4 Portrait (215 × 330 mm)**, dan **F4 Landscape (330 × 215 mm)**.
  - Dapat difilter untuk **Semua Mata Pelajaran** (kolom tanggal & pertemuan tidak dimunculkan, fokus pada rekap total H, S, I, A, % Hadir) maupun **Masing-Masing Mata Pelajaran** (kolom tanggal & pertemuan muncul lengkap dengan opsi bulanan `5 Pertemuan`, `4 Pertemuan`, atau `Aktual Saja`).
  - Kop sekolah 1 gambar, judul rekap, identitas kelas binaan, mata pelajaran, & guru kelas, tabel rekap, lampiran keterangan S & I, serta tanda tangan **Kepala Sekolah** dan **Guru Kelas**.
- **Modul 06 — Kelola Admin & Bantuan Guru:**
  - **Kelola Akun Guru & Logout:** Informasi Kode Akses aktif dan tombol **Logout Akun Guru**.
  - **Login ke Akun Admin (Tanpa Riwayat Sandi):** Akses ke Panel Admin Pembuat dengan proteksi *zero password history / zero autofill* agar PIN Admin tidak pernah tersimpan di riwayat login browser.
  - **Hubungi Admin:** Kartu kontak resmi Admin (WhatsApp klik langsung, Email, & Jam Layanan) yang dapat dikelola langsung dari Panel Admin (`ScriptProperties`).
  - **Pedoman Penggunaan Guru & FAQ:** Panduan berurutan 6 langkah beserta daftar tanya-jawab interaktif untuk Guru Kelas.
- **Backup, Restore & Reset:** Ekspor/impor `.json` lengkap serta reset aman ke kondisi kosong (0).
