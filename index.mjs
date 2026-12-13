import { create } from '@open-wa/wa-automate';
import { tampilkanSiap } from './banner.mjs';
import { tanya } from './gemini.mjs';
import { simpan, ambil, pertanyaanTerakhir, hapus } from './riwayat.mjs';
import { MENU } from './menu.mjs';
import { pasangNotifikasi } from './grup.mjs';
import { tanganiNobg } from './nobg.mjs';
import { tanganiVstiker } from './vstiker.mjs';
import { tanganiStiker } from './stiker.mjs';

const client = await create({
  sessionId: process.env.SESSION_ID ?? 'my-bot',
  executablePath: '/usr/bin/chromium',
});
tampilkanSiap();
pasangNotifikasi(client);

const MAKS_RIWAYAT = 10;
const MAKS_BYTE = 10 * 1024 * 1024; // 10 MB
const MIME_DIDUKUNG = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const KATEGORI = /^\/%(umum|akademik|matkul|teknologi)(\s|$)/i;
const perintah = (teks, nama) => new RegExp(`^/%${nama}(\\s|$)`, 'i').test(teks);

client.onMessage(async (message) => {
  if (message.fromMe) return;

  // file dengan caption: teks perintah ada di caption, bukan di body
  const teks = (message.caption || message.body || '').trim();
  const chat = message.from;
  const balas = (isi) => client.reply(chat, isi, message.id);
  if (perintah(teks, 'menu')) return balas(MENU);
  if (perintah(teks, 'nobg')) return tanganiNobg({ client, message, balas });
  if (perintah(teks, 'vstiker')) return tanganiVstiker({ client, message, balas });
  if (perintah(teks, 'stiker')) return tanganiStiker({ client, message, balas, teks });

  if (perintah(teks, 'tanya')) {
    const pertanyaan = teks.replace(/^\/%tanya/i, '').trim();
    if (!pertanyaan) {
      return balas('⚠️ Pertanyaannya belum ada. Contoh: kirim file dengan caption /%tanya ringkas ini');
    }

    const dibalas = message.quotedMsgObj ?? message.quotedMsg;
    const target = message.mimetype ? message : dibalas?.mimetype ? dibalas : null;
    if (!target) {
      return balas('⚠️ Kirim atau balas file PDF/gambar dengan /%tanya <pertanyaan>');
    }

    const mimeType = target.mimetype.split(';')[0];
    if (!MIME_DIDUKUNG.includes(mimeType)) {
      return balas('⚠️ Jenis file belum didukung. Gunakan PDF, JPG, PNG, atau WebP.');
    }
    const ukuran = Number(target.size ?? target.filesize ?? 0);
    if (ukuran > MAKS_BYTE) {
      return balas('⚠️ File terlalu besar, maksimal 10 MB.');
    }

    await balas('⏳ Sedang diproses...');
    try {
      const dataUrl = await client.decryptMedia(target);
      const data = dataUrl.split(',')[1];
      if (Buffer.byteLength(data, 'base64') > MAKS_BYTE) {
        return balas('⚠️ File terlalu besar, maksimal 10 MB.');
      }

      const hasil = await tanya({
        kategori: 'umum',
        pertanyaan,
        riwayat: ambil(chat, MAKS_RIWAYAT),
        berkas: { mimeType, data },
      });

      if (hasil.ok) {
        simpan(chat, 'user', `[file] ${pertanyaan}`);
        simpan(chat, 'model', hasil.teks);
      }
      return balas(hasil.ok ? hasil.teks : `⚠️ ${hasil.teks}`);
    } catch (err) {
      console.error('[tanya] gagal:', err.message ?? err);
      return balas('⚠️ Maaf, gagal diproses. Coba lagi sebentar lagi.');
    }
  }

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
