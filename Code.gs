/**
 * E-Absen Guru Kelas (1 Guru 1 Kelas - White-Label & Full Editable) - v1.0.0 Multi-Tenant Edition
 * Arsitektur: 1 Link Web App (/exec) Pusat + Database Google Spreadsheet Terpisah per Pembeli/Guru Kelas
 * Aturan Mutlak: Zero Dummy Data (100% Kosong saat awal), Kode Akses Ringan, Full CRUD, Biodata Siswa Lengkap.
 */

const REGISTRY_SHEET_NAME = 'Master_Tenants';
const REGISTRY_HEADERS = ['Kode_Akses', 'Nama_Pembeli_Label', 'Spreadsheet_ID', 'Status', 'Created_At'];

const SHEET_NAMES = {
  CONFIG: 'Konfigurasi',
  KELAS: 'Master_Kelas',
  SISWA: 'Master_Siswa',
  ABSENSI: 'Data_Absensi'
};

const HEADERS = {
  CONFIG: ['Kunci', 'Nilai'],
  KELAS: ['ID_Kelas', 'Nama_Kelas', 'Keterangan'],
  SISWA: [
    'ID_Siswa',
    'Nama_Lengkap',
    'Jenis_Kelamin',
    'NISN',
    'NIS',
    'Kelas',
    'Tempat_Lahir',
    'Tanggal_Lahir',
    'Alamat',
    'Nama_Ibu',
    'Nama_Ayah',
    'No_Telepon_Ortu'
  ],
  ABSENSI: [
    'ID_Sesi',
    'Tanggal',
    'Kelas',
    'Kegiatan',
    'Pertemuan_Ke',
    'Jurnal',
    'Data_Siswa_JSON',
    'Updated_At',
    'Mata_Pelajaran',
    'Jam_Ke'
  ]
};

const ADMIN_PIN_PROP_KEY = 'ADMIN_PIN';
const ADMIN_CONTACT_PROP_KEY = 'ADMIN_CONTACT_JSON';
const CONFIG_CHUNK_SIZE = 45000;

/**
 * Menampilkan Web App HTML Pusat
 */
function doGet(e) {
  initRegistrySheetIfNeeded_();
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('E-Absen Guru Kelas (1 Guru 1 Kelas) — White-Label & Full Editable')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Endpoint JSON API (CORS-friendly) untuk frontend yang di-host di luar GAS jika diperlukan
 */
function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const action = String(body.action || '').trim();
    const args = Array.isArray(body.args) ? body.args : [];

    const allowedActions = {
      checkAdminStatus: checkAdminStatus,
      setupInitialAdminPin: setupInitialAdminPin,
      changeAdminPin: changeAdminPin,
      getPublicAdminContact: getPublicAdminContact,
      saveAdminContact: saveAdminContact,
      createTenantAccount: createTenantAccount,
      registerExistingTenantSheet: registerExistingTenantSheet,
      listTenants: listTenants,
      toggleTenantStatus: toggleTenantStatus,
      getInitialData: getInitialData,
      saveFullState: saveFullState,
      resetAllSpreadsheetData: resetAllSpreadsheetData
    };

    if (!Object.prototype.hasOwnProperty.call(allowedActions, action)) {
      throw new Error('Aksi API tidak dikenali: ' + action);
    }

    const result = allowedActions[action].apply(null, args);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, data: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    const errMsg = (err && err.message) ? err.message : String(err || 'Server Error');
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: errMsg }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Fungsi bantu otorisasi 1x di Apps Script Editor
 */
function initMasterRegistry() {
  initRegistrySheetIfNeeded_();
  return 'Tab Master_Tenants siap digunakan.';
}

/**
 * Inisialisasi Tab Master_Tenants di Spreadsheet Utama (Zero Dummy Data - Hanya Header)
 */
function initRegistrySheetIfNeeded_() {
  const masterSs = SpreadsheetApp.getActiveSpreadsheet();
  if (!masterSs) {
    throw new Error('Project GAS utama harus terikat pada 1 Google Spreadsheet Master Registry.');
  }
  let sheet = masterSs.getSheetByName(REGISTRY_SHEET_NAME);
  if (!sheet) {
    sheet = masterSs.insertSheet(REGISTRY_SHEET_NAME);
  }
  ensureSheetHeaders_(sheet, REGISTRY_HEADERS);
  return sheet;
}

/**
 * Memastikan baris header suatu tab selalu sesuai versi terbaru tanpa menghapus data yang ada
 */
function ensureSheetHeaders_(sheet, expectedHeaders) {
  const lastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const currentRow1 = sheet.getLastRow() >= 1
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    : [];

  let needsUpdate = sheet.getLastRow() === 0;
  if (!needsUpdate) {
    for (let i = 0; i < expectedHeaders.length; i++) {
      if (String(currentRow1[i] || '').trim() !== expectedHeaders[i]) {
        needsUpdate = true;
        break;
      }
    }
  }

  if (needsUpdate) {
    sheet.getRange(1, 1, 1, expectedHeaders.length)
      .setNumberFormat('@')
      .setValues([expectedHeaders])
      .setFontWeight('bold');
  }
  if (sheet.getFrozenRows() < 1) {
    sheet.setFrozenRows(1);
  }
}

/**
 * Inisialisasi & sinkronisasi struktur 4 tab pada Spreadsheet milik Pembeli/Guru Kelas (Zero Dummy Data)
 */
function ensureTenantSpreadsheetSchema_(tenantSs, removeDefaultSheet = false) {
  const validTabNames = Object.keys(SHEET_NAMES).map(k => SHEET_NAMES[k]);

  Object.keys(SHEET_NAMES).forEach(key => {
    const tabName = SHEET_NAMES[key];
    let sheet = tenantSs.getSheetByName(tabName);
    if (!sheet) {
      sheet = tenantSs.insertSheet(tabName);
    }
    ensureSheetHeaders_(sheet, HEADERS[key]);
  });

  if (removeDefaultSheet) {
    tenantSs.getSheets().forEach(sh => {
      if (!validTabNames.includes(sh.getName()) && tenantSs.getSheets().length > validTabNames.length) {
        try {
          tenantSs.deleteSheet(sh);
        } catch (err) {
          // Abaikan jika tidak bisa dihapus
        }
      }
    });
  }
}

/* ==========================================================================
 * MANAJEMEN PIN ADMIN & MASTER REGISTRY (PEMILIK APLIKASI)
 * ========================================================================== */

function checkAdminStatus() {
  const savedPin = PropertiesService.getScriptProperties().getProperty(ADMIN_PIN_PROP_KEY);
  return {
    hasPin: Boolean(savedPin && String(savedPin).trim()),
    adminContact: getPublicAdminContact()
  };
}

function getPublicAdminContact() {
  const raw = PropertiesService.getScriptProperties().getProperty(ADMIN_CONTACT_PROP_KEY);
  const base = {
    namaAdmin: '',
    whatsapp: '',
    email: '',
    jamLayanan: ''
  };
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        namaAdmin: String(parsed.namaAdmin || '').trim(),
        whatsapp: String(parsed.whatsapp || '').trim(),
        email: String(parsed.email || '').trim(),
        jamLayanan: String(parsed.jamLayanan || '').trim()
      };
    }
  } catch (err) {}
  return base;
}

function saveAdminContact(contactPayload, adminPin) {
  verifyAdminPin_(adminPin);
  const src = contactPayload || {};
  const clean = {
    namaAdmin: String(src.namaAdmin || '').trim(),
    whatsapp: String(src.whatsapp || '').trim(),
    email: String(src.email || '').trim(),
    jamLayanan: String(src.jamLayanan || '').trim()
  };
  PropertiesService.getScriptProperties().setProperty(ADMIN_CONTACT_PROP_KEY, JSON.stringify(clean));
  return { ok: true, adminContact: clean };
}

function setupInitialAdminPin(newPin) {
  const props = PropertiesService.getScriptProperties();
  const existing = props.getProperty(ADMIN_PIN_PROP_KEY);
  if (existing && String(existing).trim()) {
    throw new Error('PIN Admin sudah terdaftar. Gunakan menu Ubah PIN dengan memasukkan PIN lama.');
  }
  const cleanPin = String(newPin || '').trim();
  if (cleanPin.length < 4) {
    throw new Error('PIN Admin minimal terdiri dari 4 karakter.');
  }
  props.setProperty(ADMIN_PIN_PROP_KEY, cleanPin);
  initRegistrySheetIfNeeded_();
  return { ok: true };
}

function changeAdminPin(oldPin, newPin) {
  verifyAdminPin_(oldPin);
  const cleanNew = String(newPin || '').trim();
  if (cleanNew.length < 4) {
    throw new Error('PIN Admin baru minimal terdiri dari 4 karakter.');
  }
  PropertiesService.getScriptProperties().setProperty(ADMIN_PIN_PROP_KEY, cleanNew);
  return { ok: true };
}

function setAdminPinFromEditor(pinBaru) {
  const clean = String(pinBaru || '').trim();
  if (clean.length < 4) throw new Error('PIN minimal 4 karakter.');
  PropertiesService.getScriptProperties().setProperty(ADMIN_PIN_PROP_KEY, clean);
  return 'PIN Admin berhasil diperbarui di ScriptProperties.';
}

function verifyAdminPin_(inputPin) {
  const savedPin = PropertiesService.getScriptProperties().getProperty(ADMIN_PIN_PROP_KEY);
  if (!savedPin || !String(savedPin).trim()) {
    throw new Error('PIN Admin belum diatur di ScriptProperties. Silakan buat PIN Admin terlebih dahulu.');
  }
  if (String(inputPin || '').trim() !== String(savedPin).trim()) {
    throw new Error('PIN Admin tidak valid.');
  }
}

function normalizeKodeAkses_(kode) {
  return String(kode || '').trim().toUpperCase();
}

function createTenantAccount(kodeAkses, namaLabel, adminPin) {
  verifyAdminPin_(adminPin);

  const kode = normalizeKodeAkses_(kodeAkses);
  const label = String(namaLabel || '').trim();
  if (!kode || kode.length < 3) {
    throw new Error('Kode Akses minimal 3 karakter (contoh: GURUKELAS-01).');
  }
  if (!/^[A-Z0-9_-]+$/.test(kode)) {
    throw new Error('Kode Akses hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_).');
  }
  if (!label) {
    throw new Error('Nama Pembeli / Label Guru Kelas wajib diisi.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const regSheet = initRegistrySheetIfNeeded_();
    const rows = regSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (normalizeKodeAkses_(rows[i][0]) === kode) {
        throw new Error(`Kode Akses "${kode}" sudah digunakan. Gunakan kode lain.`);
      }
    }

    const fileTitle = `Database E-Absen Guru Kelas — ${label} [${kode}]`;
    const newSs = SpreadsheetApp.create(fileTitle);
    ensureTenantSpreadsheetSchema_(newSs, true);

    const createdAt = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const newRowIndex = regSheet.getLastRow() + 1;
    regSheet.getRange(newRowIndex, 1, 1, REGISTRY_HEADERS.length)
      .setNumberFormat('@')
      .setValues([[kode, label, newSs.getId(), 'AKTIF', createdAt]]);

    return {
      ok: true,
      tenant: {
        kodeAkses: kode,
        namaLabel: label,
        spreadsheetId: newSs.getId(),
        spreadsheetUrl: newSs.getUrl(),
        status: 'AKTIF',
        createdAt: createdAt
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function registerExistingTenantSheet(kodeAkses, namaLabel, spreadsheetIdOrUrl, adminPin) {
  verifyAdminPin_(adminPin);

  const kode = normalizeKodeAkses_(kodeAkses);
  const label = String(namaLabel || '').trim();
  const rawTarget = String(spreadsheetIdOrUrl || '').trim();
  const idMatch = rawTarget.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const spreadsheetId = idMatch ? idMatch[1] : rawTarget;

  if (!kode || !/^[A-Z0-9_-]{3,}$/.test(kode)) {
    throw new Error('Kode Akses minimal 3 karakter (huruf/angka/-/_).');
  }
  if (!label || !spreadsheetId) {
    throw new Error('Nama Pembeli dan Spreadsheet ID/URL wajib diisi.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const regSheet = initRegistrySheetIfNeeded_();
    const rows = regSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (normalizeKodeAkses_(rows[i][0]) === kode) {
        throw new Error(`Kode Akses "${kode}" sudah terdaftar.`);
      }
    }

    let targetSs;
    try {
      targetSs = SpreadsheetApp.openById(spreadsheetId);
    } catch (err) {
      throw new Error('Spreadsheet ID tidak ditemukan atau tidak memiliki akses.');
    }
    ensureTenantSpreadsheetSchema_(targetSs, false);

    const createdAt = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const newRowIndex = regSheet.getLastRow() + 1;
    regSheet.getRange(newRowIndex, 1, 1, REGISTRY_HEADERS.length)
      .setNumberFormat('@')
      .setValues([[kode, label, targetSs.getId(), 'AKTIF', createdAt]]);

    return {
      ok: true,
      tenant: {
        kodeAkses: kode,
        namaLabel: label,
        spreadsheetId: targetSs.getId(),
        spreadsheetUrl: targetSs.getUrl(),
        status: 'AKTIF',
        createdAt: createdAt
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function listTenants(adminPin) {
  verifyAdminPin_(adminPin);
  const regSheet = initRegistrySheetIfNeeded_();
  const rows = regSheet.getDataRange().getValues();
  const tenants = [];
  for (let i = 1; i < rows.length; i++) {
    const kode = normalizeKodeAkses_(rows[i][0]);
    if (!kode) continue;
    const ssId = String(rows[i][2] || '').trim();
    tenants.push({
      kodeAkses: kode,
      namaLabel: String(rows[i][1] || '').trim(),
      spreadsheetId: ssId,
      spreadsheetUrl: ssId ? `https://docs.google.com/spreadsheets/d/${ssId}/edit` : '',
      status: normalizeKodeAkses_(rows[i][3] || 'AKTIF'),
      createdAt: formatDateTimeStr_(rows[i][4])
    });
  }
  return { ok: true, tenants: tenants, adminContact: getPublicAdminContact() };
}

function toggleTenantStatus(kodeAkses, status, adminPin) {
  verifyAdminPin_(adminPin);
  const targetKode = normalizeKodeAkses_(kodeAkses);
  const newStatus = normalizeKodeAkses_(status) === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF';

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const regSheet = initRegistrySheetIfNeeded_();
    const rows = regSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (normalizeKodeAkses_(rows[i][0]) === targetKode) {
        regSheet.getRange(i + 1, 4).setNumberFormat('@').setValue(newStatus);
        return { ok: true, kodeAkses: targetKode, status: newStatus };
      }
    }
    throw new Error(`Kode Akses "${targetKode}" tidak ditemukan.`);
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================================
 * AKSES DATA PER TENANT / GURU KELAS (1 GURU 1 KELAS)
 * ========================================================================== */

function resolveActiveTenant_(kodeAkses) {
  const kode = normalizeKodeAkses_(kodeAkses);
  if (!kode) {
    throw new Error('KODE_KOSONG: Masukkan Kode Akses terlebih dahulu.');
  }
  const regSheet = initRegistrySheetIfNeeded_();
  const rows = regSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (normalizeKodeAkses_(rows[i][0]) === kode) {
      const status = normalizeKodeAkses_(rows[i][3] || 'AKTIF');
      if (status !== 'AKTIF') {
        throw new Error(`AKSES_NONAKTIF: Kode Akses "${kode}" saat ini sedang dinonaktifkan. Hubungi penyedia aplikasi.`);
      }
      const spreadsheetId = String(rows[i][2] || '').trim();
      if (!spreadsheetId) {
        throw new Error(`DB_KOSONG: Spreadsheet_ID untuk Kode Akses "${kode}" belum diatur.`);
      }
      return {
        kodeAkses: kode,
        namaLabel: String(rows[i][1] || '').trim(),
        spreadsheetId: spreadsheetId,
        status: status
      };
    }
  }
  throw new Error(`KODE_TIDAK_VALID: Kode Akses "${kode}" tidak terdaftar.`);
}

function openTenantSpreadsheet_(kodeAkses) {
  const tenant = resolveActiveTenant_(kodeAkses);
  let ss;
  try {
    ss = SpreadsheetApp.openById(tenant.spreadsheetId);
  } catch (err) {
    throw new Error(`DB_GAGAL_BUKA: Gagal membuka database untuk Kode Akses "${tenant.kodeAkses}". Pastikan file Spreadsheet masih tersedia.`);
  }
  ensureTenantSpreadsheetSchema_(ss, false);
  return { tenant, ss };
}

/**
 * Mengambil seluruh state aplikasi dari Google Spreadsheet milik Kode Akses aktif
 */
function getInitialData(kodeAkses) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const { tenant, ss } = openTenantSpreadsheet_(kodeAkses);

    // 1. Konfigurasi White-Label & Kop Surat (mendukung chunking > 45.000 karakter)
    const configSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    const configRows = configSheet.getDataRange().getValues();
    const config = {
      kopImageBase64: '',
      kopScale: 100,
      kopAlign: 'center',
      namaKelasBinaan: '',
      tahunAjaran: '',
      semester: '',
      namaGuru: '',
      nipGuru: '',
      namaKepsek: '',
      nipKepsek: '',
      tempatTtd: '',
      tanggalTtd: '',
      mapelListJson: ''
    };
    const chunkMap = {};
    for (let i = 1; i < configRows.length; i++) {
      const k = String(configRows[i][0] || '').trim();
      const v = configRows[i][1];
      if (!k) continue;
      const partMatch = k.match(/^(.+)__part_(\d+)$/);
      if (partMatch) {
        const baseKey = partMatch[1];
        const partIdx = Number(partMatch[2]);
        if (!chunkMap[baseKey]) chunkMap[baseKey] = [];
        chunkMap[baseKey][partIdx] = String(v || '');
      } else if (Object.prototype.hasOwnProperty.call(config, k)) {
        const strVal = String(v !== undefined && v !== null ? v : '');
        if (!strVal.startsWith('__CHUNKED__:')) {
          config[k] = k === 'kopScale' ? (Number(v) || 100) : strVal;
        }
      }
    }
    Object.keys(chunkMap).forEach(baseKey => {
      if (Object.prototype.hasOwnProperty.call(config, baseKey)) {
        config[baseKey] = chunkMap[baseKey].join('');
      }
    });

    // 2. Master Kelas (1 Kelas Binaan)
    const kelasSheet = ss.getSheetByName(SHEET_NAMES.KELAS);
    const kelasRows = kelasSheet.getDataRange().getValues();
    const kelasList = [];
    for (let i = 1; i < kelasRows.length; i++) {
      if (kelasRows[i][0] || kelasRows[i][1]) {
        kelasList.push({
          id: String(kelasRows[i][0]),
          nama: String(kelasRows[i][1]),
          keterangan: String(kelasRows[i][2] || '')
        });
      }
    }

    // 3. Master Siswa (Biodata Lengkap + Orang Tua)
    const siswaSheet = ss.getSheetByName(SHEET_NAMES.SISWA);
    const siswaRows = siswaSheet.getDataRange().getValues();
    const siswaList = [];
    for (let i = 1; i < siswaRows.length; i++) {
      if (siswaRows[i][0] || siswaRows[i][1]) {
        siswaList.push({
          id: String(siswaRows[i][0]),
          nama: String(siswaRows[i][1]),
          jk: String(siswaRows[i][2] || ''),
          nisn: String(siswaRows[i][3] || ''),
          nis: String(siswaRows[i][4] || ''),
          kelas: String(siswaRows[i][5] || ''),
          tempatLahir: String(siswaRows[i][6] || ''),
          tanggalLahir: formatDateStr_(siswaRows[i][7]),
          alamat: String(siswaRows[i][8] || ''),
          namaIbu: String(siswaRows[i][9] || ''),
          namaAyah: String(siswaRows[i][10] || ''),
          noTelpOrtu: String(siswaRows[i][11] || '')
        });
      }
    }

    // 4. Data Absensi
    const absenSheet = ss.getSheetByName(SHEET_NAMES.ABSENSI);
    const absenRows = absenSheet.getDataRange().getValues();
    const absensiList = [];
    for (let i = 1; i < absenRows.length; i++) {
      if (absenRows[i][0]) {
        let records = {};
        try {
          records = JSON.parse(absenRows[i][6] || '{}');
        } catch (err) {
          records = {};
        }
        absensiList.push({
          id: String(absenRows[i][0]),
          tanggal: formatDateStr_(absenRows[i][1]),
          kelas: String(absenRows[i][2] || ''),
          kegiatan: String(absenRows[i][3] || ''),
          pertemuan: String(absenRows[i][4] || ''),
          jurnal: String(absenRows[i][5] || ''),
          records: records,
          updatedAt: String(absenRows[i][7] || ''),
          mapel: String(absenRows[i][8] || ''),
          jamKe: String(absenRows[i][9] || '')
        });
      }
    }

    return {
      tenantInfo: {
        kodeAkses: tenant.kodeAkses,
        namaLabel: tenant.namaLabel
      },
      adminContact: getPublicAdminContact(),
      config: config,
      kelasList: kelasList,
      siswaList: siswaList,
      absensiList: absensiList
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menyimpan seluruh state ke Google Spreadsheet milik Kode Akses aktif
 */
function saveFullState(kodeAkses, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const { ss } = openTenantSpreadsheet_(kodeAkses);
    const safePayload = payload || {};

    // 1. Simpan Konfigurasi (dengan chunking > 45.000 karakter)
    const configSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    configSheet.clearContents();
    configSheet.getRange(1, 1, 1, HEADERS.CONFIG.length).setNumberFormat('@').setValues([HEADERS.CONFIG]).setFontWeight('bold');
    const cfg = safePayload.config || {};
    const cfgRows = [];
    Object.keys(cfg).forEach(k => {
      const valStr = String(cfg[k] !== undefined && cfg[k] !== null ? cfg[k] : '');
      if (valStr.length > CONFIG_CHUNK_SIZE) {
        const totalParts = Math.ceil(valStr.length / CONFIG_CHUNK_SIZE);
        cfgRows.push([k, `__CHUNKED__:${totalParts}`]);
        let partIdx = 0;
        for (let pos = 0; pos < valStr.length; pos += CONFIG_CHUNK_SIZE) {
          cfgRows.push([`${k}__part_${partIdx}`, valStr.slice(pos, pos + CONFIG_CHUNK_SIZE)]);
          partIdx++;
        }
      } else {
        cfgRows.push([k, valStr]);
      }
    });
    if (cfgRows.length > 0) {
      configSheet.getRange(2, 1, cfgRows.length, 2).setNumberFormat('@').setValues(cfgRows);
    }

    // 2. Simpan Master Kelas (1 Kelas Binaan)
    const kelasSheet = ss.getSheetByName(SHEET_NAMES.KELAS);
    kelasSheet.clearContents();
    kelasSheet.getRange(1, 1, 1, HEADERS.KELAS.length).setNumberFormat('@').setValues([HEADERS.KELAS]).setFontWeight('bold');
    const kelasArr = (safePayload.kelasList || []).slice(0, 1).map(k => [
      String(k.id || ''),
      String(k.nama || ''),
      String(k.keterangan || '')
    ]);
    if (kelasArr.length > 0) {
      kelasSheet.getRange(2, 1, kelasArr.length, 3).setNumberFormat('@').setValues(kelasArr);
    }

    // 3. Simpan Master Siswa (format teks @ agar NISN, NIS, dan No Telepon berawalan 0 tetap utuh)
    const siswaSheet = ss.getSheetByName(SHEET_NAMES.SISWA);
    siswaSheet.clearContents();
    siswaSheet.getRange(1, 1, 1, HEADERS.SISWA.length).setNumberFormat('@').setValues([HEADERS.SISWA]).setFontWeight('bold');
    const siswaArr = (safePayload.siswaList || []).map(s => [
      String(s.id || ''),
      String(s.nama || ''),
      String(s.jk || ''),
      String(s.nisn || ''),
      String(s.nis || ''),
      String(s.kelas || ''),
      String(s.tempatLahir || ''),
      String(s.tanggalLahir || ''),
      String(s.alamat || ''),
      String(s.namaIbu || ''),
      String(s.namaAyah || ''),
      String(s.noTelpOrtu || '')
    ]);
    if (siswaArr.length > 0) {
      siswaSheet.getRange(2, 1, siswaArr.length, HEADERS.SISWA.length).setNumberFormat('@').setValues(siswaArr);
    }

    // 4. Simpan Data Absensi (format teks @ agar Jam_Ke seperti "1-2" tidak berubah jadi tanggal)
    const absenSheet = ss.getSheetByName(SHEET_NAMES.ABSENSI);
    absenSheet.clearContents();
    absenSheet.getRange(1, 1, 1, HEADERS.ABSENSI.length).setNumberFormat('@').setValues([HEADERS.ABSENSI]).setFontWeight('bold');
    const absenArr = (safePayload.absensiList || []).map(a => [
      String(a.id || ''),
      String(a.tanggal || ''),
      String(a.kelas || ''),
      String(a.kegiatan || ''),
      String(a.pertemuan || ''),
      String(a.jurnal || ''),
      JSON.stringify(a.records || {}),
      String(a.updatedAt || new Date().toISOString()),
      String(a.mapel || ''),
      String(a.jamKe || '')
    ]);
    if (absenArr.length > 0) {
      absenSheet.getRange(2, 1, absenArr.length, HEADERS.ABSENSI.length).setNumberFormat('@').setValues(absenArr);
    }

    return { ok: true, savedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Reset seluruh data Spreadsheet milik Kode Akses aktif ke kondisi 0 (Zero Dummy Data)
 */
function resetAllSpreadsheetData(kodeAkses) {
  return saveFullState(kodeAkses, {
    config: {
      kopImageBase64: '',
      kopScale: 100,
      kopAlign: 'center',
      namaKelasBinaan: '',
      tahunAjaran: '',
      semester: '',
      namaGuru: '',
      nipGuru: '',
      namaKepsek: '',
      nipKepsek: '',
      tempatTtd: '',
      tanggalTtd: '',
      mapelListJson: ''
    },
    kelasList: [],
    siswaList: [],
    absensiList: []
  });
}

function formatDateStr_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  const str = String(val).trim();
  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
  }
  const ymd = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${String(ymd[2]).padStart(2, '0')}-${String(ymd[3]).padStart(2, '0')}`;
  }
  return str;
}

function formatDateTimeStr_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
  }
  return String(val).trim();
}
