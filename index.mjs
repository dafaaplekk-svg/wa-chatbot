import { create } from '@open-wa/wa-automate';
import { tanya } from './gemini.mjs';

const client = await create({
  sessionId: process.env.SESSION_ID ?? 'my-bot',
  executablePath: '/usr/bin/chromium',
});
console.log('Bot siap!');

const MAKS_RIWAYAT = 10;
const riwayatChat = new Map(); // id chat -> daftar pesan

client.onMessage(async (message) => {
  if (message.fromMe) return;

  const teks = (message.body ?? '').trim();
  if (!/^\/%umum(\s|$)/i.test(teks)) return;

  const pertanyaan = teks.replace(/^\/%umum/i, '').trim();
  const riwayat = riwayatChat.get(message.from) ?? [];

  if (pertanyaan) {
    await client.reply(message.from, '⏳ Sebentar, sedang dipikirkan...', message.id);
  }

  const hasil = await tanya({ kategori: 'umum', pertanyaan, riwayat });

  if (hasil.ok) {
    riwayat.push(
      { role: 'user', parts: [{ text: pertanyaan }] },
      { role: 'model', parts: [{ text: hasil.teks }] },
    );
    riwayatChat.set(message.from, riwayat.slice(-MAKS_RIWAYAT));
  }

  await client.reply(message.from, hasil.ok ? hasil.teks : `⚠️ ${hasil.teks}`, message.id);
});
