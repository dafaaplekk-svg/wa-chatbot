import { simpan, ambil, pertanyaanTerakhir, hapus } from './riwayat.mjs';

const mode = process.argv[2];
const chat = 'uji@g.us';

if (mode === 'tulis') {
  simpan(chat, 'user', 'Namaku Dafa');
  simpan(chat, 'model', 'Halo Dafa!');
  simpan(chat, 'user', 'Siapa namaku?');
  console.log('Tersimpan 3 pesan');
} else if (mode === 'baca') {
  console.log('Konteks:', JSON.stringify(ambil(chat)));
  console.log('Pertanyaan:', pertanyaanTerakhir(chat));
} else if (mode === 'hapus') {
  console.log('Dihapus:', hapus(chat), 'pesan');
}
