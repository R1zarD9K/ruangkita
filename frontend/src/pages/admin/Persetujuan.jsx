import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Alert, Badge, ConfirmDialog, Empty, Modal, Spinner } from '../../components/ui.jsx';
import { IcCheck, IcClipboard, IcX } from '../../icons.jsx';
import { formatTanggal, formatTanggalPanjang } from '../../format.js';

const TABS = [
  { key: 'menunggu', label: 'Menunggu' },
  { key: 'disetujui', label: 'Disetujui' },
  { key: 'ditolak', label: 'Ditolak' },
  { key: 'semua', label: 'Semua' },
];

function ModalKeputusan({ item, mode, onClose, onDone }) {
  const tolak = mode === 'tolak';
  const [catatan, setCatatan] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const kirim = async () => {
    setErr('');
    if (tolak && !catatan.trim()) { setErr('Catatan alasan penolakan wajib diisi.'); return; }
    setBusy(true);
    try {
      await api.putuskanPeminjaman(item.id_peminjaman, tolak ? 'ditolak' : 'disetujui', catatan.trim() || null);
      onDone(tolak ? `Pengajuan ${item.id_peminjaman} ditolak.` : `Pengajuan ${item.id_peminjaman} disetujui.`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={tolak ? 'Tolak Pengajuan' : 'Setujui Pengajuan'}
      subtitle={`${item.id_peminjaman} · ${item.nama_pemohon} · ${item.nama_ruangan}`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Batal</button>
          <button type="button" className={`btn ${tolak ? 'btn-danger' : 'btn-primary'}`} onClick={kirim} disabled={busy}>
            {busy ? 'Memproses…' : tolak ? 'Tolak Pengajuan' : 'Setujui Pengajuan'}
          </button>
        </>
      )}
    >
      {err && <Alert>{err}</Alert>}
      <div className="small muted">
        {tolak ? 'Tuliskan alasan penolakan agar pemohon dapat mengetahuinya.' : 'Pastikan ruangan tidak dipakai kegiatan lain pada slot waktu ini. Sistem juga memeriksa bentrok jadwal ulang saat menyetujui.'}
      </div>
      <div className="field">
        <label htmlFor="catatan">{tolak ? 'Catatan penolakan (wajib)' : 'Catatan untuk pemohon (opsional)'}</label>
        <textarea id="catatan" className="textarea" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder={tolak ? 'Contoh: Ruangan sedang direnovasi pada tanggal tersebut.' : 'Contoh: Ruangan sudah dicek, silakan digunakan.'} maxLength={200} />
      </div>
    </Modal>
  );
}

export default function Persetujuan() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [tab, setTab] = useState('menunggu');
  const [keputusan, setKeputusan] = useState(null);
  const [batal, setBatal] = useState(null);
  const [busy, setBusy] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setItems(await api.listPeminjaman());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);
  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(''), 6000);
    return () => clearTimeout(t);
  }, [flash]);

  const jumlah = useMemo(() => {
    const j = { semua: items.length, menunggu: 0, disetujui: 0, ditolak: 0, dibatalkan: 0 };
    items.forEach((p) => { j[p.status] = (j[p.status] || 0) + 1; });
    return j;
  }, [items]);
  const tampil = useMemo(() => {
    const list = items.filter((p) => tab === 'semua' || p.status === tab);
    if (tab === 'menunggu') {
      return [...list].sort((a, b) => (a.tanggal + a.jam_mulai > b.tanggal + b.jam_mulai ? 1 : -1));
    }
    return list;
  }, [items, tab]);

  const lakukanBatal = async () => {
    if (!batal) return;
    setBusy(true);
    try {
      await api.batalkanPeminjaman(batal.id_peminjaman);
      setFlash(`Pengajuan ${batal.id_peminjaman} dibatalkan.`);
      setBatal(null);
      await muat();
    } catch (e) {
      setError(e.message);
      setBatal(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Persetujuan Peminjaman</h1>
          <p className="page-sub">Tinjau pengajuan yang menunggu, lalu setujui atau tolak dengan catatan.</p>
        </div>
      </div>

      {flash && <div style={{ marginBottom: 12 }}><Alert type="success" onClose={() => setFlash('')}>{flash}</Alert></div>}
      {error && <div style={{ marginBottom: 12 }}><Alert>{error}</Alert></div>}

      <div className="stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card stat" style={{ padding: '12px 16px' }}><div className="stat-label">Menunggu</div><div className="stat-value" style={{ fontSize: 24, color: 'var(--amber-800)' }}>{jumlah.menunggu}</div></div>
        <div className="card stat" style={{ padding: '12px 16px' }}><div className="stat-label">Disetujui</div><div className="stat-value" style={{ fontSize: 24, color: 'var(--green-700)' }}>{jumlah.disetujui}</div></div>
        <div className="card stat" style={{ padding: '12px 16px' }}><div className="stat-label">Ditolak</div><div className="stat-value" style={{ fontSize: 24, color: 'var(--red-700)' }}>{jumlah.ditolak}</div></div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}<span className="count">{jumlah[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : tampil.length === 0 ? (
        <div className="card"><Empty icon={<IcClipboard />} title="Tidak ada pengajuan" text={tab === 'menunggu' ? 'Semua pengajuan sudah ditinjau. Kerja bagus!' : 'Belum ada data pada filter ini.'} /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Pemohon</th><th>Ruangan</th><th>Tanggal &amp; Jam</th><th>Keperluan</th><th>Status</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {tampil.map((p) => (
                <tr key={p.id_peminjaman}>
                  <td>
                    <div className="cell-strong">{p.nama_pemohon}</div>
                    <div className="cell-sub mono">{p.nim_nip_pemohon}</div>
                  </td>
                  <td>
                    <div className="cell-strong">{p.nama_ruangan}</div>
                    <div className="cell-sub mono">{p.kode_ruangan} · {p.gedung}</div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div>{formatTanggal(p.tanggal)}</div>
                    <div className="cell-sub">{p.jam_mulai}–{p.jam_selesai}</div>
                  </td>
                  <td style={{ maxWidth: 230 }}>
                    <div>{p.keperluan}</div>
                    {p.catatan_admin && <div className="cell-sub" style={{ marginTop: 3 }}>Catatan: {p.catatan_admin}</div>}
                  </td>
                  <td><Badge status={p.status} /></td>
                  <td className="col-actions">
                    <div className="actions">
                      {p.status === 'menunggu' ? (
                        <>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => setKeputusan({ item: p, mode: 'setujui' })}><IcCheck width={15} height={15} /> Setujui</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setKeputusan({ item: p, mode: 'tolak' })}><IcX width={15} height={15} /> Tolak</button>
                        </>
                      ) : p.status === 'disetujui' ? (
                        <button type="button" className="link-btn danger" onClick={() => setBatal(p)}>Batalkan</button>
                      ) : (
                        <span className="cell-sub">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {keputusan && (
        <ModalKeputusan
          item={keputusan.item}
          mode={keputusan.mode}
          onClose={() => setKeputusan(null)}
          onDone={async (msg) => { setKeputusan(null); setFlash(msg); await muat(); }}
        />
      )}
      {batal && (
        <ConfirmDialog
          title="Batalkan Peminjaman Disetujui"
          message={`Batalkan peminjaman ${batal.id_peminjaman} milik ${batal.nama_pemohon} untuk ${batal.nama_ruangan} pada ${formatTanggalPanjang(batal.tanggal)} ${batal.jam_mulai}–${batal.jam_selesai}?`}
          confirmLabel="Batalkan"
          busy={busy}
          onConfirm={lakukanBatal}
          onCancel={() => setBatal(null)}
        />
      )}
    </>
  );
}
