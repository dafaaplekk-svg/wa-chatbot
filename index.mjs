import { create } from '@open-wa/wa-automate';
import { tanya } from './gemini.mjs';
import { simpan, ambil, pertanyaanTerakhir, hapus } from './riwayat.mjs';

const client = await create({
  sessionId: process.env.SESSION_ID ?? 'my-bot',
  executablePath: '/usr/bin/chromium',
});
console.log('Bot siap!');

const MAKS_RIWAYAT = 10;
const KATEGORI = /^\/%(umum|akademik|matkul|teknologi)(\s|$)/i;
const perintah = (teks, nama) => new RegExp(`^/%${nama}(\\s|$)`, 'i').test(teks);

client.onMessage(async (message) => {
  if (message.fromMe) return;

  const teks = (message.body ?? '').trim();
  const chat = message.from;
  const balas = (isi) => client.reply(chat, isi, message.id);

  const cocok = teks.match(KATEGORI);
  if (cocok) {
    const kategori = cocok[1].toLowerCase();
    const pertanyaan = teks.slice(cocok[0].length).trim();
    if (pertanyaan) await balas('⏳ Sebentar, sedang dipikirkan...');

    const hasil = await tanya({
      kategori,
      pertanyaan,
      riwayat: ambil(chat, MAKS_RIWAYAT),
    });

    if (hasil.ok) {
      simpan(chat, 'user', pertanyaan);
      simpan(chat, 'model', hasil.teks);
    }
    await balas(hasil.ok ? hasil.teks : `⚠️ ${hasil.teks}`);
    return;
  }

  if (perintah(teks, 'riwayat')) {
    const daftar = pertanyaanTerakhir(chat, 5);
    if (daftar.length === 0) return balas('📭 Belum ada riwayat percakapan.');
    const isi = daftar.map((p, i) => `${i + 1}. ${p}`).join('\n');
    return balas(`📜 *Pertanyaan terakhir:*\n${isi}`);
  }

  if (perintah(teks, 'hapus')) {
    const jumlah = hapus(chat);
    return balas(
      jumlah > 0
        ? `🗑️ Riwayat dihapus (${jumlah} pesan).`
        : '📭 Riwayat sudah kosong.',
    );
  }
});
