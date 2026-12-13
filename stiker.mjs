const MAKS_BYTE = 10 * 1024 * 1024; // 10 MB
const MIME_DIDUKUNG = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
];

export async function tanganiStiker({ client, message, balas, teks }) {
  const opsi = teks.replace(/^\/%stiker/i, '').trim().toLowerCase();

  const dibalas = message.quotedMsgObj ?? message.quotedMsg;
  const target = message.mimetype ? message : dibalas?.mimetype ? dibalas : null;
  if (!target) {
    return balas('⚠️ Kirim atau balas gambar, GIF, atau video dengan /%stiker');
  }

  const mimeType = target.mimetype.split(';')[0];
  if (!MIME_DIDUKUNG.includes(mimeType)) {
    return balas('⚠️ Jenis file belum didukung. Gunakan gambar, GIF, atau video.');
  }
  const ukuran = Number(target.size ?? target.filesize ?? 0);
  if (ukuran > MAKS_BYTE) {
    return balas('⚠️ File terlalu besar, maksimal 10 MB.');
  }

  await balas('⏳ Sedang dibuat...');
  try {
    const dataUrl = await client.decryptMedia(target);
    const byteMasuk = Buffer.byteLength(dataUrl.split(',')[1] ?? '', 'base64');
    if (byteMasuk > MAKS_BYTE) {
      return balas('⚠️ File terlalu besar, maksimal 10 MB.');
    }

    const dasar = {
      author: 'Bot Kelompok 1',
      pack: 'Stiker',
      quotedMsgId: message.id,
      ...(opsi === 'bulat' ? { circle: true } : {}),
      ...(opsi === 'penuh' ? { fit: 'cover' } : {}),
    };

    try {
      await client.sendSticker(message.from, dataUrl, dasar);
    } catch (err) {
      if (!mimeType.startsWith('video/') && mimeType !== 'image/gif') throw err;
      console.error('[stiker] percobaan 1 gagal, coba versi ringan:', err.message ?? err);
      await client.sendSticker(message.from, dataUrl, {
        ...dasar,
        trim: [0, 5000],
        fps: 10,
      });
    }
  } catch (err) {
    console.error('[stiker] gagal:', err.message ?? err);
    return balas('⚠️ Maaf, gagal diproses. Coba lagi sebentar lagi.');
  }
}
