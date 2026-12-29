import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, Badge, ConfirmDialog, Empty, Modal, Spinner } from '../components/ui.jsx';
import { IcCalendar, IcClipboard, IcClock } from '../icons.jsx';
import { formatTanggal, formatTanggalPanjang, hariIni, STATUS_LABEL } from '../format.js';

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'menunggu', label: 'Menunggu' },
  { key: 'disetujui', label: 'Disetujui' },
  { key: 'ditolak', label: 'Ditolak' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

function FormUbah({ item, ruanganList, onClose, onSaved }) {
  const [idRuangan, setIdRuangan] = useState(item.id_ruangan);
  const [tanggal, setTanggal] = useState(item.tanggal);
  const [jamMulai, setJamMulai] = useState(item.jam_mulai);
  const [jamSelesai, setJamSelesai] = useState(item.jam_selesai);
  const [keperluan, setKeperluan] = useState(item.keperluan);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const simpan = async (e) => {
    e.preventDefault();
    setErr('');
    if (jamSelesai <= jamMulai) { setErr('Jam selesai harus lebih besar dari jam mulai.'); return; }
    if (!keperluan.trim()) { setErr('Keperluan wajib diisi.'); return; }
    setBusy(true);
    try {
      await api.updatePeminjaman(item.id_peminjaman, { id_ruangan: idRuangan, tanggal, jam_mulai: jamMulai, jam_selesai: jamSelesai, keperluan: keperluan.trim() });
      onSaved('Pengajuan berhasil diperbarui.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Ubah Pengajuan"
      subtitle={`${item.id_peminjaman} · hanya dapat diubah selama berstatus Menunggu`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Batal</button>
          <button type="submit" form="form-ubah" className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Perubahan'}</button>
        </>
      )}
    >
      <form id="form-ubah" onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {err && <Alert>{err}</Alert>}
        <div className="field">
          <label htmlFor="ub-ruangan">Ruangan</label>
          <select id="ub-ruangan" className="select" value={idRuangan} onChange={(e) => setIdRuangan(e.target.value)}>
            {ruanganList.filter((r) => r.status === 'tersedia' || r.id_ruangan === item.id_ruangan).map((r) => (
              <option key={r.id_ruangan} value={r.id_ruangan}>{r.kode} — {r.nama}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ub-tanggal">Tanggal</label>
          <input id="ub-tanggal" type="date" className="input" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="ub-mulai">Jam mulai</label>
            <input id="ub-mulai" type="time" className="input" value={jamMulai} onChange={(e) => setJamMulai(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ub-selesai">Jam selesai</label>
            <input id="ub-selesai" type="time" className="input" value={jamSelesai} onChange={(e) => setJamSelesai(e.target.value)} required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="ub-keperluan">Keperluan</label>
          <textarea id="ub-keperluan" className="textarea" value={keperluan} onChange={(e) => setKeperluan(e.target.value)} maxLength={200} required />
        </div>
      </form>
    </Modal>
  );
}

function DetailPeminjaman({ item, onClose }) {
  return (
    <Modal
      title="Detail Peminjaman"
      subtitle={item.id_peminjaman}
      onClose={onClose}
      footer={<button type="button" className="btn btn-primary" onClick={onClose}>Tutup</button>}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', fontSize: 14 }}>
        <div><div className="muted small">Ruangan</div><div className="cell-strong">{item.nama_ruangan}</div><div className="cell-sub mono">{item.kode_ruangan} · {item.gedung}</div></div>
        <div><div className="muted small">Status</div><div><Badge status={item.status} /></div></div>
        <div><div className="muted small">Tanggal</div><div className="cell-strong">{formatTanggalPanjang(item.tanggal)}</div></div>
        <div><div className="muted small">Waktu</div><div className="cell-strong">{item.jam_mulai}–{item.jam_selesai}</div></div>
        <div style={{ gridColumn: '1 / -1' }}><div className="muted small">Keperluan</div><div>{item.keperluan}</div></div>
        {item.catatan_admin && (
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="muted small">Catatan Admin</div>
            <div className={`alert ${item.status === 'ditolak' ? 'alert-error' : 'alert-info'}`} style={{ marginTop: 4 }}>{item.catatan_admin}</div>
          </div>
        )}
        <div style={{ gridColumn: '1 / -1' }} className="small muted">Diajukan pada {item.dibuat_pada?.replace('T', ' ').slice(0, 16)} WIB</div>
      </div>
    </Modal>
  );
}

export default function PeminjamanSaya() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [ruanganList, setRuanganList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(location.state?.flash || '');
  const [tab, setTab] = useState('semua');
  const [ubah, setUbah] = useState(null);
  const [detail, setDetail] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [busy, setBusy] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [p, r] = await Promise.all([
        api.listPeminjaman({ id_pengguna: user.id_pengguna }),
        api.listRuangan(),
      ]);
      setItems(p);
      setRuanganList(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user.id_pengguna]);

  useEffect(() => { muat(); }, [muat]);
  useEffect(() => {
    if (location.state?.flash) {
      window.history.replaceState({}, document.title);
      const t = setTimeout(() => setFlash(''), 6000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [location.state]);

  const jumlah = useMemo(() => {
    const j = { semua: items.length, menunggu: 0, disetujui: 0, ditolak: 0, dibatalkan: 0 };
    items.forEach((p) => { j[p.status] = (j[p.status] || 0) + 1; });
    return j;
  }, [items]);
  const tampil = useMemo(() => items.filter((p) => tab === 'semua' || p.status === tab), [items, tab]);

  const lakukanBatal = async () => {
    if (!hapus) return;
    setBusy(true);
    try {
      if (hapus.status === 'menunggu' || hapus.status === 'disetujui') {
        await api.batalkanPeminjaman(hapus.id_peminjaman);
        setFlash('Pengajuan dibatalkan.');
      } else {
        await api.deletePeminjaman(hapus.id_peminjaman);
        setFlash('Pengajuan dihapus.');
      }
      setHapus(null);
      await muat();
    } catch (e) {
      setError(e.message);
      setHapus(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Peminjaman Saya</h1>
          <p className="page-sub">Pantau status pengajuan dan kelola peminjaman Anda.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/ruangan')}>+ Ajukan Peminjaman</button>
      </div>

      {flash && <div style={{ marginBottom: 12 }}><Alert type="success" onClose={() => setFlash('')}>{flash}</Alert></div>}
      {error && <div style={{ marginBottom: 12 }}><Alert>{error}</Alert></div>}

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}<span className="count">{jumlah[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : tampil.length === 0 ? (
        <div className="card"><Empty icon={<IcCalendar />} title="Belum ada peminjaman" text="Pengajuan yang Anda buat akan muncul di sini." action={<button className="btn btn-primary" onClick={() => navigate('/ruangan')}>Lihat Katalog Ruangan</button>} /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Ruangan</th><th>Tanggal</th><th>Jam</th><th>Keperluan</th><th>Status</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {tampil.map((p) => (
                <tr key={p.id_peminjaman}>
                  <td>
                    <div className="cell-strong">{p.nama_ruangan}</div>
                    <div className="cell-sub mono">{p.kode_ruangan} · {p.gedung}</div>
                  </td>
                  <td>{formatTanggal(p.tanggal)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.jam_mulai}–{p.jam_selesai}</td>
                  <td style={{ maxWidth: 220 }}>{p.keperluan}</td>
                  <td><Badge status={p.status} /></td>
                  <td className="col-actions">
                    <div className="actions">
                      {p.status === 'menunggu' && (
                        <>
                          <button type="button" className="link-btn" onClick={() => setUbah(p)}>Ubah</button>
                          <button type="button" className="link-btn danger" onClick={() => setHapus(p)}>Batalkan</button>
                        </>
                      )}
                      {p.status === 'disetujui' && (
                        <>
                          <button type="button" className="link-btn" onClick={() => setDetail(p)}>Detail</button>
                          <button type="button" className="link-btn danger" onClick={() => setHapus(p)}>Batalkan</button>
                        </>
                      )}
                      {(p.status === 'ditolak' || p.status === 'dibatalkan') && (
                        <>
                          <button type="button" className="link-btn" onClick={() => setDetail(p)}>Detail</button>
                          {p.status === 'dibatalkan' && <button type="button" className="link-btn danger" onClick={() => setHapus(p)}>Hapus</button>}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card card-pad" style={{ marginTop: 18, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <span className="stat-icon blue"><IcClock /></span>
        <div className="small muted">
          <b style={{ color: 'var(--slate-700)' }}>Ketentuan singkat.</b> Pengajuan berstatus <b>Menunggu</b> masih dapat diubah atau dibatalkan.
          Pengajuan <b>Disetujui</b> dapat dibatalkan bila berhalangan. Pengajuan <b>Ditolak</b> menampilkan catatan alasan dari Admin. Pengajuan <b>Dibatalkan</b> dapat dihapus dari riwayat.
        </div>
      </div>

      {ubah && (
        <FormUbah
          item={ubah}
          ruanganList={ruanganList}
          onClose={() => setUbah(null)}
          onSaved={async (msg) => { setUbah(null); setFlash(msg); await muat(); }}
        />
      )}
      {detail && <DetailPeminjaman item={detail} onClose={() => setDetail(null)} />}
      {hapus && (
        <ConfirmDialog
          title={hapus.status === 'dibatalkan' || hapus.status === 'ditolak' ? 'Hapus Pengajuan' : 'Batalkan Pengajuan'}
          message={hapus.status === 'dibatalkan' || hapus.status === 'ditolak'
            ? `Hapus pengajuan ${hapus.id_peminjaman} untuk ${hapus.nama_ruangan} dari riwayat?`
            : `Batalkan pengajuan ${hapus.id_peminjaman} untuk ${hapus.nama_ruangan} pada ${formatTanggal(hapus.tanggal)} ${hapus.jam_mulai}–${hapus.jam_selesai}?`}
          confirmLabel={hapus.status === 'dibatalkan' || hapus.status === 'ditolak' ? 'Hapus' : 'Batalkan'}
          busy={busy}
          onConfirm={lakukanBatal}
          onCancel={() => setHapus(null)}
        />
      )}
    </>
  );
}
