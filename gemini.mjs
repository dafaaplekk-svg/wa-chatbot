import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({});
const PESAN_GAGAL = 'Maaf, gagal diproses. Coba lagi sebentar lagi.';

const DASAR =
  'Kamu asisten bot WhatsApp. Jawab dalam bahasa Indonesia. ' +
  'Jangan memakai tabel, tanda # untuk judul, atau garis pemisah. ' +
  'Untuk huruf tebal pakai satu tanda bintang, contoh: *teks*.';

const INSTRUKSI = {
  umum: 'Jawab ringkas dan jelas untuk pertanyaan sehari-hari.',
  akademik:
    'Jawab formal dan runtut: jelaskan konsep dulu, lalu beri contoh singkat. ' +
    'Jangan mengarang rujukan, kutipan, atau sumber. Jika tidak yakin, katakan terus terang.',
  matkul:
    'Jelaskan seperti dosen kepada mahasiswa. Beri contoh kode atau kasus bila relevan. ' +
    'Tulis kode dalam blok kode.',
  teknologi:
    'Jelaskan dengan bahasa sederhana. Jika ditanya perbedaan, bandingkan poin demi poin. ' +
    'Sebutkan jika informasinya cepat berubah.',
};

const INSTRUKSI_BERKAS =
  'Pengguna melampirkan sebuah file. Jawab berdasarkan isi file itu. ' +
  'Jika file berupa gambar, lihat dan deskripsikan gambarnya langsung. Untuk dokumen, jika jawabannya tidak ada di dalamnya, katakan terus terang tanpa mengarang.';

// Gemini memakai **tebal** dan # judul; WhatsApp memakai *tebal*
function rapikan(teks) {
  return teks
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/^#{1,6}\s*(.+)$/gm, '*$1*');
}

// berkas (opsional): { mimeType, data } dengan data berupa base64
export async function tanya({ kategori = 'umum', pertanyaan, riwayat = [], berkas = null }) {
  if (!pertanyaan || !pertanyaan.trim()) {
    return {
      ok: false,
      teks: `Pertanyaannya belum ada. Contoh: /%${kategori} apa itu AI`,
    };
  }

  const bagian = [{ text: pertanyaan.trim() }];
  if (berkas) {
    bagian.push({ inlineData: { mimeType: berkas.mimeType, data: berkas.data } });
  }

  const contents = [...riwayat, { role: 'user', parts: bagian }];
  const systemInstruction = [
    DASAR,
    INSTRUKSI[kategori] ?? INSTRUKSI.umum,
    berkas ? INSTRUKSI_BERKAS : '',
  ].join(' ');

  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    try {
      const res = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL,
        contents,
        config: { systemInstruction },
      });
      return { ok: true, teks: rapikan(res.text) };
    } catch (err) {
      console.error('[gemini] percobaan', percobaan, 'gagal:', err.status ?? err.message);
    }
  }
  return { ok: false, teks: PESAN_GAGAL };
}
