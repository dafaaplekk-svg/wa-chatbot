const MAKS_BYTE = 10 * 1024 * 1024; // 10 MB
const MIME_VIDEO = ['video/mp4', 'video/webm'];

export async function tanganiVstiker({ client, message, balas }) {
  const dibalas = message.quotedMsgObj ?? message.quotedMsg;
  const target = message.mimetype ? message : dibalas?.mimetype ? dibalas : null;
  if (!target) {
    return balas('⚠️ Kirim atau balas video dengan /%vstiker');
  }

  const mimeType = target.mimetype.split(';')[0];
  if (mimeType === 'image/gif') {
    return balas('⚠️ GIF tidak punya suara. Gunakan video, atau pakai /%stiker.');
  }
  if (!MIME_VIDEO.includes(mimeType)) {
    return balas('⚠️ Kirim atau balas sebuah video (MP4 atau WebM).');
  }
  const ukuran = Number(target.size ?? target.filesize ?? 0);
  if (ukuran > MAKS_BYTE) {
    return balas('⚠️ File terlalu besar, maksimal 10 MB.');
  }

  await balas('⏳ Sedang dibuat...');
  try {
    const dataUrl = await client.decryptMedia(target);
    if (Buffer.byteLength(dataUrl.split(',')[1] ?? '', 'base64') > MAKS_BYTE) {
      return balas('⚠️ File terlalu besar, maksimal 10 MB.');
    }

    const dasar = {
      author: 'Bot Kelompok 1',
      pack: 'Stiker Suara',
      quotedMsgId: message.id,
    };

    // percobaan 1: 5 detik bersuara, percobaan 2: lebih ringan (3 detik, 10 fps)
    const percobaan = [
      { ...dasar, trim: [0, 5000], audio: true },
      { ...dasar, trim: [0, 3000], fps: 10, audio: true },
    ];

    for (const [i, opsi] of percobaan.entries()) {
      try {
        await client.sendSticker(message.from, dataUrl, opsi);
        return;
      } catch (err) {
        console.error(`[vstiker] percobaan ${i + 1} gagal:`, err.message ?? err);
      }
    }

    // cadangan: stiker bergerak biasa tanpa suara
    await client.sendSticker(message.from, dataUrl, {
      ...dasar,
      trim: [0, 3000],
      fps: 10,
    });
    return balas(
      'ℹ️ Stiker bersuara belum bisa dikirim (akun bot mungkin belum mendapat fitur ini, atau videonya terlalu berat). Dikirim sebagai stiker biasa tanpa suara.',
    );
  } catch (err) {
    console.error('[vstiker] gagal:', err.message ?? err);
    return balas('⚠️ Maaf, gagal diproses. Coba lagi sebentar lagi.');
  }
}
