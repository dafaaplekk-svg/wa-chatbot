import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({});
const PESAN_KOSONG = 'Pertanyaannya belum ada. Contoh: /%umum apa itu AI';
const PESAN_GAGAL = 'Maaf, gagal diproses. Coba lagi sebentar lagi.';

// kategori belum dipakai, diisi pada Langkah 9
export async function tanya({ kategori = 'umum', pertanyaan, riwayat = [] }) {
  if (!pertanyaan || !pertanyaan.trim()) {
    return { ok: false, teks: PESAN_KOSONG };
  }

  const contents = [
    ...riwayat,
    { role: 'user', parts: [{ text: pertanyaan.trim() }] },
  ];

  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    try {
      const res = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL,
        contents,
        config: {
          systemInstruction:
            'Kamu asisten bot WhatsApp. Jawab dalam bahasa Indonesia, ringkas dan jelas.',
        },
      });
      return { ok: true, teks: res.text };
    } catch (err) {
      console.error('[gemini] percobaan', percobaan, 'gagal:', err.status ?? err.message);
    }
  }
  return { ok: false, teks: PESAN_GAGAL };
}
