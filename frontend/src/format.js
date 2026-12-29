// Utilitas format tampilan
export const STATUS_LABEL = {
  menunggu: 'Menunggu',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  tersedia: 'Tersedia',
  nonaktif: 'Nonaktif',
};

export const PERAN_LABEL = { admin: 'Admin', pengguna: 'Pengguna' };

export function formatTanggal(iso) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d} ${bulan[m - 1]} ${y}`;
}

export function formatTanggalPanjang(iso) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${hari[dt.getUTCDay()]}, ${d} ${bulan[m - 1]} ${y}`;
}

export function inisial(nama) {
  if (!nama) return '?';
  return nama.trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
}

export function hariIni() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const GEDUNG_LIST = ['GKU', 'TULT', 'TUK', 'GKU2'];
export const GEDUNG_WARNA = {
  GKU: ['#1e3a5f', '#3b6ea5'],
  TULT: ['#0f766e', '#14b8a6'],
  TUK: ['#7c3aed', '#a78bfa'],
};
