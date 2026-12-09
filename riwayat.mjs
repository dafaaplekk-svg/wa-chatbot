import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('riwayat.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS pesan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat TEXT NOT NULL,
    role TEXT NOT NULL,
    teks TEXT NOT NULL,
    waktu INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

export function simpan(chat, role, teks) {
  db.prepare('INSERT INTO pesan (chat, role, teks) VALUES (?, ?, ?)').run(chat, role, teks);
}

// untuk konteks Gemini: n pesan terakhir, urut dari yang terlama
export function ambil(chat, n = 10) {
  const baris = db
    .prepare('SELECT role, teks FROM pesan WHERE chat = ? ORDER BY id DESC LIMIT ?')
    .all(chat, n)
    .reverse();
  return baris.map((b) => ({ role: b.role, parts: [{ text: b.teks }] }));
}

// untuk /%riwayat: n pertanyaan terakhir
export function pertanyaanTerakhir(chat, n = 5) {
  return db
    .prepare("SELECT teks FROM pesan WHERE chat = ? AND role = 'user' ORDER BY id DESC LIMIT ?")
    .all(chat, n)
    .map((b) => b.teks)
    .reverse();
}

// untuk /%hapus: mengembalikan jumlah pesan yang dihapus
export function hapus(chat) {
  return Number(db.prepare('DELETE FROM pesan WHERE chat = ?').run(chat).changes);
}
