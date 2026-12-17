import {
  parseInput, tambah, daftar, hapusKe, jatuhTempo, tandaiDiingatkan,
  hapusSemua, tampilkanDaftar, kerangkaKosong,
} from './jadwal.mjs';

const chat = 'uji-jadwal@g.us';
let jumlahGagal = 0;
const cek = (nama, kondisi) => {
  console.log(kondisi ? 'LULUS' : 'GAGAL', '-', nama);
  if (!kondisi) jumlahGagal++;
};

hapusSemua(chat);
const sekarang = Math.floor(Date.now() / 1000);
const tglWib = (offsetHari) => {
  const d = new Date((sekarang + offsetHari * 86400) * 1000);
  const [y, m, h] = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }).split('-');
  return `${h}-${m}-${y}`;
};

// pembacaan input
const besok = tglWib(1);
const a = parseInput(`tugas | Laporan AI | ${besok} | 23:59`);
cek('input tugas valid', a.ok && a.jenis === 'tugas' && a.semuaHari === 0);
const l = parseInput(`libur | Natal | ${tglWib(5)}`);
cek('input libur tanpa jam valid', l.ok && l.semuaHari === 1);
cek('jenis salah ditolak', !parseInput(`rapat | X | ${besok} | 10:00`).ok);
cek('tanggal tidak nyata ditolak', !parseInput('tugas | X | 31-02-2030 | 10:00').ok);
cek('jam 25:00 ditolak', !parseInput(`tugas | X | ${besok} | 25:00`).ok);
cek('judul kosong ditolak', !parseInput(`tugas |  | ${besok} | 10:00`).ok);
cek('tanggal lewat ditolak', !parseInput('tugas | X | 01-01-2020 | 10:00').ok);
cek('format tanpa jam ditolak', !parseInput(`tugas | X | ${besok}`).ok);

// penyimpanan
cek('tambah berhasil', tambah(chat, a).ok && tambah(chat, l).ok);
const d = daftar(chat);
cek('daftar berisi 2 agenda, urut tanggal', d.length === 2 && d[0].mulai <= d[1].mulai);
cek('tampilan memuat judul', tampilkanDaftar(d).includes('Laporan AI'));
cek('hapus nomor 1 berhasil', hapusKe(chat, 1) !== null && daftar(chat).length === 1);
cek('hapus nomor yang tidak ada ditolak', hapusKe(chat, 9) === null);

// pengingat
hapusSemua(chat);
tambah(chat, { jenis: 'tugas', judul: 'Segera', mulai: sekarang + 1800, akhir: sekarang + 1800, semuaHari: 0 });
tambah(chat, { jenis: 'uas', judul: 'Nanti', mulai: sekarang + 7200, akhir: sekarang + 7200, semuaHari: 0 });
const tempo = jatuhTempo(sekarang);
cek('pengingat hanya untuk agenda kurang dari 1 jam', tempo.length === 1 && tempo[0].judul === 'Segera');
tandaiDiingatkan(tempo[0].id);
cek('pengingat tidak terkirim dua kali', jatuhTempo(sekarang).length === 0);
cek('agenda 2 jam lagi diingatkan saat tinggal 59 menit', jatuhTempo(sekarang + 7200 - 3540).length === 1);

// kerangka kosong
const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
cek('kerangka memuat 7 hari', hari.every((h) => kerangkaKosong().includes(h)));

hapusSemua(chat);
console.log(jumlahGagal === 0 ? '\nSEMUA LULUS' : `\n${jumlahGagal} UJI GAGAL`);
