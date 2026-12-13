import { removeBackground } from '@imgly/background-removal-node';

const MAKS_BYTE = 10 * 1024 * 1024; // 10 MB
const MIME_DIDUKUNG = ['image/jpeg', 'image/png', 'image/webp'];

export async function tanganiNobg({ client, message, balas }) {
  const dibalas = message.quotedMsgObj ?? message.quotedMsg;
  const target = message.mimetype ? message : dibalas?.mimetype ? dibalas : null;
  if (!target) {
    return balas('⚠️ Kirim atau balas gambar dengan /%nobg');
  }

  const mimeType = target.mimetype.split(';')[0];
  if (!MIME_DIDUKUNG.includes(mimeType)) {
    return balas('⚠️ Jenis file belum didukung. Gunakan JPG, PNG, atau WebP.');
  }
  const ukuran = Number(target.size ?? target.filesize ?? 0);
  if (ukuran > MAKS_BYTE) {
    return balas('⚠️ File terlalu besar, maksimal 10 MB.');
  }

  await balas('⏳ Sedang diproses...');
  try {
    const dataUrl = await client.decryptMedia(target);
    const masuk = Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
    if (masuk.length > MAKS_BYTE) {
      return balas('⚠️ File terlalu besar, maksimal 10 MB.');
    }

    const blob = await removeBackground(new Blob([masuk], { type: mimeType }), {
      output: { format: 'image/png' },
    });
    const hasil = Buffer.from(await blob.arrayBuffer());

    await client.sendFile(
      message.from,
      `data:image/png;base64,${hasil.toString('base64')}`,
      'tanpa-background.png',
      {
        type: 'document',
        caption: '✅ Background dihapus. Dikirim sebagai dokumen agar transparansinya tetap.',
        quotedMsgId: message.id,
      },
    );
  } catch (err) {
    console.error('[nobg] gagal:', err.message ?? err);
    return balas('⚠️ Maaf, gagal diproses. Coba lagi sebentar lagi.');
  }
}
