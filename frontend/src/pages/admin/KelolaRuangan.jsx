import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Alert, Badge, ConfirmDialog, Empty, Modal, SearchInput, Spinner } from '../../components/ui.jsx';
import { IcBuilding, IcEdit, IcPlus, IcTrash } from '../../icons.jsx';

const KOSONG = { kode: '', nama: '', gedung: 'GKU', lantai: 1, kapasitas: 30, fasilitas: '', status: 'tersedia' };

function FormRuangan({ awal, onClose, onSaved }) {
  const [form, setForm] = useState(awal ? { ...awal, fasilitas: (awal.fasilitas || []).join(', ') } : KOSONG);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const edit = Boolean(awal);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const simpan = async (e) => {
    e.preventDefault();
    setErr('');
    if (!form.kode.trim() || !form.nama.trim() || !form.gedung.trim()) { setErr('Kode, nama, dan gedung wajib diisi.'); return; }
    if (!(Number(form.kapasitas) > 0)) { setErr('Kapasitas harus lebih dari 0.'); return; }
    setBusy(true);
    try {
      const payload = {
        kode: form.kode.trim().toUpperCase(),
        nama: form.nama.trim(),
        gedung: form.gedung.trim().toUpperCase(),
        lantai: Number(form.lantai) || 1,
        kapasitas: Number(form.kapasitas),
        fasilitas: form.fasilitas.split(',').map((s) => s.trim()).filter(Boolean),
        status: form.status,
      };
      if (edit) await api.updateRuangan(awal.id_ruangan, payload);
      else await api.createRuangan(payload);
      onSaved(edit ? `Ruangan ${payload.kode} diperbarui.` : `Ruangan ${payload.kode} ditambahkan.`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={edit ? 'Ubah Ruangan' : 'Tambah Ruangan'}
      subtitle={edit ? `${awal.kode} · ${awal.nama}` : 'Lengkapi data ruangan baru.'}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Batal</button>
          <button type="submit" form="form-ruangan" className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : edit ? 'Simpan Perubahan' : 'Tambah Ruangan'}</button>
        </>
      )}
    >
      <form id="form-ruangan" onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {err && <Alert>{err}</Alert>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="r-kode">Kode ruangan</label>
            <input id="r-kode" className="input" value={form.kode} onChange={(e) => set('kode', e.target.value)} placeholder="GKU-301" required />
          </div>
          <div className="field">
            <label htmlFor="r-gedung">Gedung</label>
            <input id="r-gedung" className="input" value={form.gedung} onChange={(e) => set('gedung', e.target.value)} placeholder="GKU" required />
          </div>
          <div className="field full">
            <label htmlFor="r-nama">Nama ruangan</label>
            <input id="r-nama" className="input" value={form.nama} onChange={(e) => set('nama', e.target.value)} placeholder="Ruang Kuliah GKU 3.01" required />
          </div>
          <div className="field">
            <label htmlFor="r-lantai">Lantai</label>
            <input id="r-lantai" type="number" min="1" className="input" value={form.lantai} onChange={(e) => set('lantai', e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="r-kapasitas">Kapasitas (orang)</label>
            <input id="r-kapasitas" type="number" min="1" className="input" value={form.kapasitas} onChange={(e) => set('kapasitas', e.target.value)} required />
          </div>
          <div className="field full">
            <label htmlFor="r-fasilitas">Fasilitas</label>
            <input id="r-fasilitas" className="input" value={form.fasilitas} onChange={(e) => set('fasilitas', e.target.value)} placeholder="Proyektor, AC, Papan Tulis" />
            <div className="field-hint">Pisahkan dengan koma.</div>
          </div>
          <div className="field">
            <label htmlFor="r-status">Status</label>
            <select id="r-status" className="select" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="tersedia">Tersedia</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function KelolaRuangan() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [q, setQ] = useState('');
  const [gedung, setGedung] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(null); // null | {ruangan|null}
  const [hapus, setHapus] = useState(null);
  const [busy, setBusy] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setItems(await api.listRuangan());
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

  const daftarGedung = useMemo(() => [...new Set(items.map((r) => r.gedung))].sort(), [items]);
  const tampil = useMemo(() => items.filter((r) => {
    const cocokQ = !q || `${r.nama} ${r.kode} ${r.gedung}`.toLowerCase().includes(q.toLowerCase());
    const cocokG = !gedung || r.gedung === gedung;
    const cocokS = !status || r.status === status;
    return cocokQ && cocokG && cocokS;
  }), [items, q, gedung, status]);

  const lakukanHapus = async () => {
    if (!hapus) return;
    setBusy(true);
    try {
      await api.deleteRuangan(hapus.id_ruangan);
      setFlash(`Ruangan ${hapus.kode} dihapus.`);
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
          <h1 className="page-title">Kelola Ruangan</h1>
          <p className="page-sub">Tambah, ubah, atau hapus data ruangan kampus.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setForm({ ruangan: null })}><IcPlus width={17} height={17} /> Tambah Ruangan</button>
      </div>

      {flash && <div style={{ marginBottom: 12 }}><Alert type="success" onClose={() => setFlash('')}>{flash}</Alert></div>}
      {error && <div style={{ marginBottom: 12 }}><Alert onClose={() => setError('')}>{error}</Alert></div>}

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Cari nama, kode, atau gedung…" />
        <select className="select" style={{ width: 160 }} value={gedung} onChange={(e) => setGedung(e.target.value)} aria-label="Filter gedung">
          <option value="">Semua Gedung</option>
          {daftarGedung.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="select" style={{ width: 160 }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
          <option value="">Semua Status</option>
          <option value="tersedia">Tersedia</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
      </div>

      {loading ? <Spinner /> : tampil.length === 0 ? (
        <div className="card"><Empty icon={<IcBuilding />} title="Data ruangan kosong" text="Tambahkan ruangan baru atau ubah filter pencarian." /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Kode</th><th>Nama Ruangan</th><th>Gedung</th><th>Kapasitas</th><th>Fasilitas</th><th>Status</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {tampil.map((r) => (
                <tr key={r.id_ruangan}>
                  <td className="mono cell-strong">{r.kode}</td>
                  <td>
                    <div className="cell-strong">{r.nama}</div>
                    <div className="cell-sub">Lantai {r.lantai} · {r.jumlah_peminjaman_aktif} peminjaman aktif</div>
                  </td>
                  <td>{r.gedung}</td>
                  <td>{r.kapasitas} orang</td>
                  <td style={{ maxWidth: 220 }} className="small muted">{r.fasilitas.join(', ')}</td>
                  <td><Badge status={r.status} /></td>
                  <td className="col-actions">
                    <div className="actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ruangan: r })}><IcEdit width={14} height={14} /> Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setHapus(r)}><IcTrash width={14} height={14} /> Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <FormRuangan
          awal={form.ruangan}
          onClose={() => setForm(null)}
          onSaved={async (msg) => { setForm(null); setFlash(msg); await muat(); }}
        />
      )}
      {hapus && (
        <ConfirmDialog
          title="Hapus Ruangan"
          message={`Hapus ruangan ${hapus.kode} — ${hapus.nama}? Ruangan yang masih dirujuk peminjaman aktif tidak dapat dihapus.`}
          busy={busy}
          onConfirm={lakukanHapus}
          onCancel={() => setHapus(null)}
        />
      )}
    </>
  );
}
