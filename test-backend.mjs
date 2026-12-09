import { tanya } from './gemini.mjs';

console.log('1. Kosong:', await tanya({ pertanyaan: '   ' }));
console.log('2. Normal:', await tanya({ pertanyaan: 'Apa itu AI? Jawab satu kalimat.' }));

const riwayat = [
  { role: 'user', parts: [{ text: 'Namaku Dafa.' }] },
  { role: 'model', parts: [{ text: 'Halo Dafa!' }] },
];
console.log('3. Konteks:', await tanya({ pertanyaan: 'Siapa namaku?', riwayat }));
