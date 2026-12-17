import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('riwayat.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS agenda (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat TEXT NOT NULL,
    jenis TEXT NOT NULL,
    judul TEXT NOT NULL,
    mulai INTEGER NOT NULL,
    akhir INTEGER NOT NULL,
    semua_hari INTEGER NOT NULL DEFAULT 0,
    diingatkan INTEGER NOT NULL DEFAULT 0,
    dibuat INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

const ZONA = 'Asia/Jakarta';
const OFFSET_JAM = 7; // WIB
export const JENIS = ['matkul', 'tugas', 'uts', 'uas', 'libur'];
const MAKS_JUDUL = 80;
const MAKS_AGENDA = 100;
const detik = () => Math.floor(Date.now() / 1000);

const FORMAT =
  'Format: /%jadwal-input <jenis> | <judul> | <DD-MM-YYYY> | <HH:MM>\n' +
  `Jenis: ${JENIS.join(', ')} (libur tanpa jam)\n` +
  'Contoh: /%jadwal-input tugas | Laporan AI | 20-12-2026 | 23:59';

const gagal = (pesan) => ({ ok: false, pesan: `${pesan}\n\n${FORMAT}` });

// waktu dinding WIB -> detik epoch; null jika tanggalnya tidak nyata
function epochWib(tahun, bulan, hari, jam = 0, menit = 0) {
  const d = new Date(Date.UTC(tahun, bulan - 1, hari, jam, menit));
  if (d.getUTCFullYear() !== tahun || d.getUTCMonth() !== bulan - 1 || d.getUTCDate() !== hari) {
    return null;
  }
  return Math.floor(d.getTime() / 1000) - OFFSET_JAM * 3600;
}

export function parseInput(teks, sekarang = detik()) {
  const bagian = teks.split('|').map((s) => s.trim());
  const jenis = (bagian[0] ?? '').toLowerCase();
  if (!JENIS.includes(jenis)) {
    return gagal(`Jenis agenda harus salah satu dari: ${JENIS.join(', ')}.`);
  }
  const libur = jenis === 'libur';
  if (bagian.length !== (libur ? 3 : 4)) {
    return gagal(libur ? 'Agenda libur butuh jenis, judul, dan tanggal.' : 'Isian belum lengkap.');
  }

  const judul = bagian[1];
  if (!judul) return gagal('Judul agenda belum diisi.');
  if (judul.length > MAKS_JUDUL) return gagal(`Judul terlalu panjang, maksimal ${MAKS_JUDUL} karakter.`);

  const t = bagian[2].match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (!t) return gagal('Tanggal harus berformat DD-MM-YYYY, contoh 20-12-2026.');

  let jam = 0;
  let menit = 0;
  if (!libur) {
    const w = bagian[3].match(/^(\d{1,2})[:.](\d{2})$/);
    if (!w) return gagal('Jam harus berformat HH:MM, contoh 23:59.');
    jam = Number(w[1]);
    menit = Number(w[2]);
    if (jam > 23 || menit > 59) return gagal('Jam tidak valid.');
  }

  const mulai = epochWib(Number(t[3]), Number(t[2]), Number(t[1]), jam, menit);
  if (mulai === null) return gagal('Tanggal tidak valid.');
  const akhir = libur ? mulai + 86399 : mulai;
  if (akhir < sekarang) return gagal('Tanggal atau jam itu sudah lewat.');

  return { ok: true, jenis, judul, mulai, akhir, semuaHari: libur ? 1 : 0 };
}

export function tambah(chat, a) {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM agenda WHERE chat = ?').get(chat);
  if (Number(n) >= MAKS_AGENDA) {
    return { ok: false, pesan: `Agenda penuh (maksimal ${MAKS_AGENDA}). Hapus yang sudah tidak dipakai.` };
  }
  const r = db
    .prepare('INSERT INTO agenda (chat, jenis, judul, mulai, akhir, semua_hari) VALUES (?, ?, ?, ?, ?, ?)')
    .run(chat, a.jenis, a.judul, a.mulai, a.akhir, a.semuaHari);
  return { ok: true, id: Number(r.lastInsertRowid) };
}

// agenda yang belum lewat, urut tanggal
export function daftar(chat, sekarang = detik()) {
  return db
    .prepare('SELECT * FROM agenda WHERE chat = ? AND akhir >= ? ORDER BY mulai, id')
    .all(chat, sekarang);
}

// nomor mengikuti urutan pada daftar()
export function hapusKe(chat, nomor, sekarang = detik()) {
  const r = daftar(chat, sekarang)[nomor - 1];
  if (!r) return null;
  db.prepare('DELETE FROM agenda WHERE id = ? AND chat = ?').run(r.id, chat);
  return r;
}

export function hapusSemua(chat) {
  db.prepare('DELETE FROM agenda WHERE chat = ?').run(chat);
}

// agenda berjam yang tinggal <= selisih detik, belum lewat, dan belum diingatkan
export function jatuhTempo(sekarang = detik(), selisih = 3600) {
  return db
    .prepare(
      'SELECT * FROM agenda WHERE semua_hari = 0 AND diingatkan = 0 AND mulai > ? AND mulai - ? <= ?',
    )
    .all(sekarang, selisih, sekarang);
}

export function tandaiDiingatkan(id) {
  db.prepare('UPDATE agenda SET diingatkan = 1 WHERE id = ?').run(id);
}

// ---------- tampilan ----------
const kunciHari = (epoch) => new Date(epoch * 1000).toLocaleDateString('en-CA', { timeZone: ZONA });

export const tanggalIndo = (epoch) =>
  new Date(epoch * 1000).toLocaleDateString('id-ID', {
    timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

export const jamWib = (epoch) =>
  new Date(epoch * 1000).toLocaleTimeString('en-GB', {
    timeZone: ZONA, hour: '2-digit', minute: '2-digit',
  });

function labelHari(epoch, sekarang) {
  const k = kunciHari(epoch);
  if (k === kunciHari(sekarang)) return 'hari ini';
  if (k === kunciHari(sekarang + 86400)) return 'besok';
  return '';
}

export function tampilkanDaftar(rows, sekarang = detik()) {
  if (rows.length === 0) return '📭 Belum ada agenda. Tambahkan dengan /%jadwal-input';
  const baris = rows.map((r, i) => {
    const label = labelHari(r.mulai, sekarang);
    const waktu = r.semua_hari ? 'seharian' : `${jamWib(r.mulai)} WIB`;
    return `${i + 1}. *${r.judul}* (${r.jenis})\n    ${tanggalIndo(r.mulai)}, ${waktu}${label ? ` — ${label}` : ''}`;
  });
  return `📅 *Jadwal* (waktu WIB)\n${baris.join('\n')}\n\nHapus agenda: /%jadwal-del <nomor>`;
}

export function kerangkaKosong() {
  const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  return (
    '📅 *JADWAL (belum diisi)*\n' +
    hari.map((h) => `${h}: -`).join('\n') +
    '\n\n*Cara mengisi agenda:*\n' +
    '/%jadwal-input <jenis> | <judul> | <DD-MM-YYYY> | <HH:MM>\n' +
    `Jenis: ${JENIS.join(', ')} (libur tanpa jam)\n` +
    'Contoh: /%jadwal-input tugas | Laporan AI | 20-12-2026 | 23:59\n\n' +
    'Lihat jadwal: /%jadwal-show\nHapus agenda: /%jadwal-del <nomor>'
  );
}
