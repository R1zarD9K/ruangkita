// RuangKita REST API — Node.js + Express, data JSON tanpa database
import express from 'express';
import cors from 'cors';
import { db, loadDb, save, nextId, findById, nowIso, DATA_DIR } from './store.js';
import config from './config.js';
import logger from './logger.js';
import {
  HttpError, STATUS, PERAN, STATUS_RUANGAN,
  requireFields, isTime, isDate, toMinutes, isEmail, pick,
} from './utils.js';

loadDb();

const app = express();
app.use(express.json({ limit: config.bodyLimit }));
app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()) }));

// Log setiap permintaan (Twelve-Factor: Logs — tulis ke stdout, bukan ke file lokal)
app.use((req, res, next) => {
  const mulai = Date.now();
  res.on('finish', () => {
    logger.info('http_request', {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durasi_ms: Date.now() - mulai,
    });
  });
  next();
});

// --- helper ---
function penggunaPublik(p) {
  const { id_pengguna, nama, email, nim_nip, no_hp, peran, status_aktif } = p;
  return { id_pengguna, nama, email, nim_nip, no_hp, peran, status_aktif };
}

function ruanganDenganStatus(r) {
  return { ...r, jumlah_peminjaman_aktif: db.peminjaman.filter((p) => p.id_ruangan === r.id_ruangan && ['menunggu', 'disetujui'].includes(p.status)).length };
}

function peminjamanLengkap(p) {
  const u = findById('pengguna', p.id_pengguna);
  const r = findById('ruangan', p.id_ruangan);
  return {
    ...p,
    nama_pemohon: u ? u.nama : '(pengguna dihapus)',
    nim_nip_pemohon: u ? u.nim_nip : '-',
    nama_ruangan: r ? r.nama : '(ruangan dihapus)',
    kode_ruangan: r ? r.kode : '-',
    gedung: r ? r.gedung : '-',
  };
}

// Cek bentrok jadwal: ruangan sama, tanggal sama, status menunggu/disetujui, rentang jam beririsan
function cariBentrok(id_ruangan, tanggal, jam_mulai, jam_selesai, kecualiId = null) {
  const a1 = toMinutes(jam_mulai), a2 = toMinutes(jam_selesai);
  return db.peminjaman.find((p) => {
    if (p.id_peminjaman === kecualiId) return false;
    if (p.id_ruangan !== id_ruangan || p.tanggal !== tanggal) return false;
    if (!['menunggu', 'disetujui'].includes(p.status)) return false;
    const b1 = toMinutes(p.jam_mulai), b2 = toMinutes(p.jam_selesai);
    return a1 < b2 && a2 > b1;
  });
}

function validasiSlot(body) {
  requireFields(body, ['tanggal', 'jam_mulai', 'jam_selesai']);
  if (!isDate(body.tanggal)) throw new HttpError(400, 'Format tanggal harus YYYY-MM-DD');
  if (!isTime(body.jam_mulai) || !isTime(body.jam_selesai)) throw new HttpError(400, 'Format jam harus HH:MM');
  if (toMinutes(body.jam_selesai) <= toMinutes(body.jam_mulai)) throw new HttpError(400, 'Jam selesai harus lebih besar dari jam mulai');
}

// =====================================================================
// Health check (dipakai load balancer) & info konfigurasi runtime
// =====================================================================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', layanan: config.appName, versi: config.version, hostname: process.env.HOSTNAME || 'localhost', environment: config.env, waktu: nowIso() });
});

// Info non-rahasia tentang konfigurasi yang sedang aktif (bukti prinsip Config)
app.get('/api/info', (req, res) => {
  res.json({
    aplikasi: config.appName,
    versi: config.version,
    environment: config.env,
    port: config.port,
    data_dir: DATA_DIR,
    log_level: config.logLevel,
    cors_origin: config.corsOrigin,
    body_limit: config.bodyLimit,
    node: process.version,
  });
});

// =====================================================================
// AUTH (simulasi login berdasarkan email + peran)
// =====================================================================
app.post('/api/auth/login', (req, res, next) => {
  try {
    requireFields(req.body, ['email', 'peran']);
    const { email, peran } = req.body;
    if (!PERAN.includes(peran)) throw new HttpError(400, 'Peran tidak dikenal');
    const user = db.pengguna.find((u) => u.email.toLowerCase() === String(email).toLowerCase() && u.peran === peran);
    if (!user) throw new HttpError(401, 'Email tidak terdaftar untuk peran tersebut');
    if (!user.status_aktif) throw new HttpError(403, 'Akun dinonaktifkan. Hubungi Admin Sarana.');
    res.json({ pengguna: penggunaPublik(user) });
  } catch (e) { next(e); }
});

// =====================================================================
// PENGGUNA
// =====================================================================
app.get('/api/pengguna', (req, res) => {
  res.json(db.pengguna.map(penggunaPublik));
});

app.get('/api/pengguna/:id', (req, res, next) => {
  const u = findById('pengguna', req.params.id);
  if (!u) return next(new HttpError(404, 'Pengguna tidak ditemukan'));
  res.json(penggunaPublik(u));
});

app.post('/api/pengguna', (req, res, next) => {
  try {
    requireFields(req.body, ['nama', 'email', 'nim_nip', 'peran']);
    const { nama, email, nim_nip, no_hp = '', peran } = req.body;
    if (!isEmail(email)) throw new HttpError(400, 'Format email tidak valid');
    if (!PERAN.includes(peran)) throw new HttpError(400, 'Peran harus admin atau pengguna');
    if (db.pengguna.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new HttpError(409, 'Email sudah terdaftar');
    const baru = {
      id_pengguna: nextId('pengguna', 'USR'),
      nama, email, nim_nip, no_hp, peran,
      status_aktif: req.body.status_aktif !== false,
    };
    db.pengguna.push(baru);
    save('pengguna');
    res.status(201).json(penggunaPublik(baru));
  } catch (e) { next(e); }
});

app.put('/api/pengguna/:id', (req, res, next) => {
  try {
    const u = findById('pengguna', req.params.id);
    if (!u) throw new HttpError(404, 'Pengguna tidak ditemukan');
    const data = pick(req.body, ['nama', 'email', 'nim_nip', 'no_hp', 'peran', 'status_aktif']);
    if (data.email && !isEmail(data.email)) throw new HttpError(400, 'Format email tidak valid');
    if (data.email && db.pengguna.some((x) => x.id_pengguna !== u.id_pengguna && x.email.toLowerCase() === data.email.toLowerCase())) throw new HttpError(409, 'Email sudah dipakai pengguna lain');
    if (data.peran && !PERAN.includes(data.peran)) throw new HttpError(400, 'Peran tidak dikenal');
    // jaga agar minimal satu admin aktif
    const adminAktif = db.pengguna.filter((x) => x.peran === 'admin' && x.status_aktif).length;
    if (u.peran === 'admin' && u.status_aktif && ((data.peran && data.peran !== 'admin') || data.status_aktif === false) && adminAktif <= 1) {
      throw new HttpError(409, 'Minimal harus ada satu admin aktif');
    }
    Object.assign(u, data);
    save('pengguna');
    res.json(penggunaPublik(u));
  } catch (e) { next(e); }
});

app.delete('/api/pengguna/:id', (req, res, next) => {
  try {
    const idx = db.pengguna.findIndex((u) => u.id_pengguna === req.params.id);
    if (idx === -1) throw new HttpError(404, 'Pengguna tidak ditemukan');
    const u = db.pengguna[idx];
    if (u.peran === 'admin' && db.pengguna.filter((x) => x.peran === 'admin').length <= 1) throw new HttpError(409, 'Admin terakhir tidak dapat dihapus');
    const aktif = db.peminjaman.filter((p) => p.id_pengguna === u.id_pengguna && ['menunggu', 'disetujui'].includes(p.status));
    if (aktif.length) throw new HttpError(409, `Pengguna masih memiliki ${aktif.length} peminjaman aktif; selesaikan atau hapus peminjamannya terlebih dahulu`);
    db.pengguna.splice(idx, 1);
    save('pengguna');
    res.json({ pesan: 'Pengguna dihapus', id_pengguna: u.id_pengguna });
  } catch (e) { next(e); }
});

// =====================================================================
// RUANGAN
// =====================================================================
app.get('/api/ruangan', (req, res) => {
  const { gedung, kapasitas_min, status, q } = req.query;
  let list = db.ruangan.map(ruanganDenganStatus);
  if (gedung) list = list.filter((r) => r.gedung.toLowerCase() === String(gedung).toLowerCase());
  if (kapasitas_min) list = list.filter((r) => r.kapasitas >= Number(kapasitas_min));
  if (status) list = list.filter((r) => r.status === status);
  if (q) {
    const s = String(q).toLowerCase();
    list = list.filter((r) => `${r.nama} ${r.kode} ${r.gedung}`.toLowerCase().includes(s));
  }
  res.json(list);
});

app.get('/api/ruangan/:id', (req, res, next) => {
  const r = findById('ruangan', req.params.id) || db.ruangan.find((x) => x.kode === req.params.id);
  if (!r) return next(new HttpError(404, 'Ruangan tidak ditemukan'));
  res.json(ruanganDenganStatus(r));
});

app.post('/api/ruangan', (req, res, next) => {
  try {
    requireFields(req.body, ['kode', 'nama', 'gedung', 'lantai', 'kapasitas']);
    const { kode, nama, gedung, lantai, kapasitas, fasilitas = [], status = 'tersedia' } = req.body;
    if (!STATUS_RUANGAN.includes(status)) throw new HttpError(400, 'Status ruangan harus tersedia atau nonaktif');
    if (!(Number(kapasitas) > 0)) throw new HttpError(400, 'Kapasitas harus lebih dari 0');
    if (db.ruangan.some((r) => r.kode.toLowerCase() === String(kode).toLowerCase())) throw new HttpError(409, 'Kode ruangan sudah dipakai');
    const baru = {
      id_ruangan: nextId('ruangan', 'RKG'),
      kode, nama, gedung, lantai: Number(lantai), kapasitas: Number(kapasitas),
      fasilitas: Array.isArray(fasilitas) ? fasilitas : String(fasilitas).split(',').map((s) => s.trim()).filter(Boolean),
      status,
    };
    db.ruangan.push(baru);
    save('ruangan');
    res.status(201).json(ruanganDenganStatus(baru));
  } catch (e) { next(e); }
});

app.put('/api/ruangan/:id', (req, res, next) => {
  try {
    const r = findById('ruangan', req.params.id);
    if (!r) throw new HttpError(404, 'Ruangan tidak ditemukan');
    const data = pick(req.body, ['kode', 'nama', 'gedung', 'lantai', 'kapasitas', 'fasilitas', 'status']);
    if (data.kode && db.ruangan.some((x) => x.id_ruangan !== r.id_ruangan && x.kode.toLowerCase() === String(data.kode).toLowerCase())) throw new HttpError(409, 'Kode ruangan sudah dipakai');
    if (data.status && !STATUS_RUANGAN.includes(data.status)) throw new HttpError(400, 'Status ruangan tidak dikenal');
    if (data.kapasitas !== undefined && !(Number(data.kapasitas) > 0)) throw new HttpError(400, 'Kapasitas harus lebih dari 0');
    if (data.lantai !== undefined) data.lantai = Number(data.lantai);
    if (data.kapasitas !== undefined) data.kapasitas = Number(data.kapasitas);
    if (data.fasilitas !== undefined && !Array.isArray(data.fasilitas)) data.fasilitas = String(data.fasilitas).split(',').map((s) => s.trim()).filter(Boolean);
    Object.assign(r, data);
    save('ruangan');
    res.json(ruanganDenganStatus(r));
  } catch (e) { next(e); }
});

app.delete('/api/ruangan/:id', (req, res, next) => {
  try {
    const idx = db.ruangan.findIndex((r) => r.id_ruangan === req.params.id);
    if (idx === -1) throw new HttpError(404, 'Ruangan tidak ditemukan');
    const r = db.ruangan[idx];
    const aktif = db.peminjaman.filter((p) => p.id_ruangan === r.id_ruangan && ['menunggu', 'disetujui'].includes(p.status));
    if (aktif.length) throw new HttpError(409, `Ruangan masih dirujuk ${aktif.length} peminjaman aktif; nonaktifkan atau selesaikan peminjamannya terlebih dahulu`);
    db.ruangan.splice(idx, 1);
    save('ruangan');
    res.json({ pesan: 'Ruangan dihapus', id_ruangan: r.id_ruangan });
  } catch (e) { next(e); }
});

// =====================================================================
// CEK KETERSEDIAAN (UC-14)
// =====================================================================
app.get('/api/ketersediaan', (req, res, next) => {
  try {
    const { id_ruangan, tanggal, jam_mulai, jam_selesai, kecuali } = req.query;
    requireFields(req.query, ['id_ruangan', 'tanggal', 'jam_mulai', 'jam_selesai']);
    const r = findById('ruangan', id_ruangan) || db.ruangan.find((x) => x.kode === id_ruangan);
    if (!r) throw new HttpError(404, 'Ruangan tidak ditemukan');
    validasiSlot(req.query);
    const bentrok = cariBentrok(r.id_ruangan, tanggal, jam_mulai, jam_selesai, kecuali || null);
    res.json({
      tersedia: !bentrok && r.status === 'tersedia',
      alasan: r.status !== 'tersedia' ? 'Ruangan sedang nonaktif' : (bentrok ? `Bentrok dengan peminjaman ${bentrok.id_peminjaman} (${bentrok.jam_mulai}–${bentrok.jam_selesai})` : null),
      ruangan: { id_ruangan: r.id_ruangan, kode: r.kode, nama: r.nama, status: r.status },
    });
  } catch (e) { next(e); }
});

// =====================================================================
// PEMINJAMAN
// =====================================================================
app.get('/api/peminjaman', (req, res) => {
  const { status, id_pengguna, id_ruangan, tanggal, q } = req.query;
  let list = db.peminjaman.map(peminjamanLengkap);
  if (status) list = list.filter((p) => p.status === status);
  if (id_pengguna) list = list.filter((p) => p.id_pengguna === id_pengguna);
  if (id_ruangan) list = list.filter((p) => p.id_ruangan === id_ruangan);
  if (tanggal) list = list.filter((p) => p.tanggal === tanggal);
  if (q) {
    const s = String(q).toLowerCase();
    list = list.filter((p) => `${p.nama_pemohon} ${p.nama_ruangan} ${p.keperluan} ${p.id_peminjaman}`.toLowerCase().includes(s));
  }
  list.sort((a, b) => (a.tanggal + a.jam_mulai < b.tanggal + b.jam_mulai ? 1 : -1));
  res.json(list);
});

app.get('/api/peminjaman/:id', (req, res, next) => {
  const p = findById('peminjaman', req.params.id);
  if (!p) return next(new HttpError(404, 'Peminjaman tidak ditemukan'));
  res.json(peminjamanLengkap(p));
});

app.post('/api/peminjaman', (req, res, next) => {
  try {
    requireFields(req.body, ['id_pengguna', 'id_ruangan', 'tanggal', 'jam_mulai', 'jam_selesai', 'keperluan']);
    const { id_pengguna, id_ruangan, tanggal, jam_mulai, jam_selesai, keperluan } = req.body;
    validasiSlot(req.body);
    const u = findById('pengguna', id_pengguna);
    if (!u) throw new HttpError(404, 'Pengguna tidak ditemukan');
    if (!u.status_aktif) throw new HttpError(403, 'Akun tidak aktif');
    const r = findById('ruangan', id_ruangan);
    if (!r) throw new HttpError(404, 'Ruangan tidak ditemukan');
    if (r.status !== 'tersedia') throw new HttpError(409, 'Ruangan sedang nonaktif');
    const bentrok = cariBentrok(r.id_ruangan, tanggal, jam_mulai, jam_selesai);
    if (bentrok) throw new HttpError(409, `Ruangan sudah dipinjam pada slot tersebut oleh ${bentrok.id_peminjaman} (${bentrok.jam_mulai}–${bentrok.jam_selesai})`);
    const baru = {
      id_peminjaman: nextId('peminjaman', 'PJM'),
      id_pengguna, id_ruangan, tanggal, jam_mulai, jam_selesai,
      keperluan: String(keperluan).trim(),
      status: 'menunggu', catatan_admin: null, dibuat_pada: nowIso(),
    };
    db.peminjaman.push(baru);
    save('peminjaman');
    res.status(201).json(peminjamanLengkap(baru));
  } catch (e) { next(e); }
});

// Ubah pengajuan (hanya saat menunggu)
app.put('/api/peminjaman/:id', (req, res, next) => {
  try {
    const p = findById('peminjaman', req.params.id);
    if (!p) throw new HttpError(404, 'Peminjaman tidak ditemukan');
    if (p.status !== 'menunggu') throw new HttpError(409, `Pengajuan berstatus ${p.status} tidak dapat diubah`);
    const data = pick(req.body, ['id_ruangan', 'tanggal', 'jam_mulai', 'jam_selesai', 'keperluan']);
    const merged = { ...p, ...data };
    validasiSlot(merged);
    const r = findById('ruangan', merged.id_ruangan);
    if (!r) throw new HttpError(404, 'Ruangan tidak ditemukan');
    if (r.status !== 'tersedia') throw new HttpError(409, 'Ruangan sedang nonaktif');
    const bentrok = cariBentrok(r.id_ruangan, merged.tanggal, merged.jam_mulai, merged.jam_selesai, p.id_peminjaman);
    if (bentrok) throw new HttpError(409, `Ruangan sudah dipinjam pada slot tersebut oleh ${bentrok.id_peminjaman}`);
    if (data.keperluan !== undefined) data.keperluan = String(data.keperluan).trim();
    Object.assign(p, data);
    save('peminjaman');
    res.json(peminjamanLengkap(p));
  } catch (e) { next(e); }
});

// Setujui / tolak oleh admin
app.patch('/api/peminjaman/:id/status', (req, res, next) => {
  try {
    const p = findById('peminjaman', req.params.id);
    if (!p) throw new HttpError(404, 'Peminjaman tidak ditemukan');
    const { status, catatan_admin = null } = req.body;
    if (!['disetujui', 'ditolak'].includes(status)) throw new HttpError(400, 'Status hanya boleh disetujui atau ditolak');
    if (p.status !== 'menunggu') throw new HttpError(409, `Pengajuan sudah berstatus ${p.status} dan tidak dapat diputuskan ulang`);
    if (status === 'disetujui') {
      const r = findById('ruangan', p.id_ruangan);
      if (!r || r.status !== 'tersedia') throw new HttpError(409, 'Ruangan sudah tidak aktif');
      const bentrok = cariBentrok(p.id_ruangan, p.tanggal, p.jam_mulai, p.jam_selesai, p.id_peminjaman);
      if (bentrok) throw new HttpError(409, `Tidak dapat disetujui karena bentrok dengan ${bentrok.id_peminjaman}`);
    }
    if (status === 'ditolak' && !String(catatan_admin || '').trim()) throw new HttpError(400, 'Catatan alasan penolakan wajib diisi');
    p.status = status;
    p.catatan_admin = catatan_admin ? String(catatan_admin).trim() : null;
    p.diputuskan_pada = nowIso();
    save('peminjaman');
    res.json(peminjamanLengkap(p));
  } catch (e) { next(e); }
});

// Batalkan oleh pengguna (atau hapus)
app.patch('/api/peminjaman/:id/batal', (req, res, next) => {
  try {
    const p = findById('peminjaman', req.params.id);
    if (!p) throw new HttpError(404, 'Peminjaman tidak ditemukan');
    if (!['menunggu', 'disetujui'].includes(p.status)) throw new HttpError(409, `Pengajuan berstatus ${p.status} tidak dapat dibatalkan`);
    p.status = 'dibatalkan';
    p.dibatalkan_pada = nowIso();
    save('peminjaman');
    res.json(peminjamanLengkap(p));
  } catch (e) { next(e); }
});

app.delete('/api/peminjaman/:id', (req, res, next) => {
  try {
    const idx = db.peminjaman.findIndex((p) => p.id_peminjaman === req.params.id);
    if (idx === -1) throw new HttpError(404, 'Peminjaman tidak ditemukan');
    const p = db.peminjaman[idx];
    if (!['menunggu', 'dibatalkan', 'ditolak'].includes(p.status)) throw new HttpError(409, `Peminjaman berstatus ${p.status} tidak dapat dihapus; batalkan terlebih dahulu`);
    db.peminjaman.splice(idx, 1);
    save('peminjaman');
    res.json({ pesan: 'Peminjaman dihapus', id_peminjaman: p.id_peminjaman });
  } catch (e) { next(e); }
});

// =====================================================================
// DASHBOARD
// =====================================================================
app.get('/api/dashboard', (req, res) => {
  const total = db.peminjaman.length;
  const perStatus = { menunggu: 0, disetujui: 0, ditolak: 0, dibatalkan: 0 };
  const perRuangan = {};
  const perBulan = {};
  for (const p of db.peminjaman) {
    perStatus[p.status] = (perStatus[p.status] || 0) + 1;
    const r = findById('ruangan', p.id_ruangan);
    const kunci = r ? r.nama : p.id_ruangan;
    perRuangan[kunci] = (perRuangan[kunci] || 0) + 1;
    const bln = p.tanggal.slice(0, 7);
    perBulan[bln] = (perBulan[bln] || 0) + 1;
  }
  const ruanganTersibuk = Object.entries(perRuangan).map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah).slice(0, 5);
  const trenBulanan = Object.entries(perBulan).sort().map(([bulan, jumlah]) => ({ bulan, jumlah }));
  res.json({
    total_peminjaman: total,
    total_ruangan: db.ruangan.length,
    ruangan_tersedia: db.ruangan.filter((r) => r.status === 'tersedia').length,
    total_pengguna: db.pengguna.length,
    per_status: perStatus,
    ruangan_tersibuk: ruanganTersibuk,
    tren_bulanan: trenBulanan,
    terbaru: db.peminjaman.slice().sort((a, b) => (a.dibuat_pada < b.dibuat_pada ? 1 : -1)).slice(0, 5).map(peminjamanLengkap),
  });
});

// =====================================================================
// 404 & error handler (selalu JSON)
// =====================================================================
app.use((req, res, next) => next(new HttpError(404, `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`)));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Body JSON tidak valid' });
  }
  const status = err.status || 500;
  const payload = { error: err.message || 'Terjadi kesalahan pada server' };
  if (err.detail) payload.detail = err.detail;
  if (status >= 500) logger.error('request_gagal', { pesan: err.message, stack: err.stack });
  res.status(status).json(payload);
});

app.listen(config.port, () => {
  logger.info('server_start', {
    port: config.port,
    environment: config.env,
    data_dir: DATA_DIR,
    cors_origin: config.corsOrigin,
    log_level: config.logLevel,
    node: process.version,
  });
});
