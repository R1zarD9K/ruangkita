import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Alert, Badge, ConfirmDialog, Empty, Modal, SearchInput, Spinner } from '../../components/ui.jsx';
import { IcEdit, IcPlus, IcTrash, IcUsers } from '../../icons.jsx';
import { inisial, PERAN_LABEL } from '../../format.js';

const KOSONG = { nama: '', email: '', nim_nip: '', no_hp: '', peran: 'pengguna', status_aktif: true };

function FormPengguna({ awal, onClose, onSaved }) {
  const [form, setForm] = useState(awal ? { ...awal } : KOSONG);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const edit = Boolean(awal);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const simpan = async (e) => {
    e.preventDefault();
    setErr('');
    if (!form.nama.trim() || !form.email.trim() || !form.nim_nip.trim()) { setErr('Nama, email, dan NIM/NIP wajib diisi.'); return; }
    setBusy(true);
    try {
      const payload = {
        nama: form.nama.trim(), email: form.email.trim(), nim_nip: form.nim_nip.trim(),
        no_hp: (form.no_hp || '').trim(), peran: form.peran, status_aktif: Boolean(form.status_aktif),
      };
      if (edit) await api.updatePengguna(awal.id_pengguna, payload);
      else await api.createPengguna(payload);
      onSaved(edit ? `Pengguna ${payload.nama} diperbarui.` : `Pengguna ${payload.nama} ditambahkan.`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={edit ? 'Ubah Pengguna' : 'Tambah Pengguna'}
      subtitle={edit ? `${awal.id_pengguna} · ${awal.email}` : 'Akun baru dapat langsung dipakai untuk login.'}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Batal</button>
          <button type="submit" form="form-pengguna" className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : edit ? 'Simpan Perubahan' : 'Tambah Pengguna'}</button>
        </>
      )}
    >
      <form id="form-pengguna" onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {err && <Alert>{err}</Alert>}
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="u-nama">Nama lengkap</label>
            <input id="u-nama" className="input" value={form.nama} onChange={(e) => set('nama', e.target.value)} placeholder="Rani Putri" required />
          </div>
          <div className="field">
            <label htmlFor="u-email">Email</label>
            <input id="u-email" type="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@student.telkomuniversity.ac.id" required />
          </div>
          <div className="field">
            <label htmlFor="u-nim">NIM / NIP</label>
            <input id="u-nim" className="input" value={form.nim_nip} onChange={(e) => set('nim_nip', e.target.value)} placeholder="1301214001" required />
          </div>
          <div className="field">
            <label htmlFor="u-hp">No. HP</label>
            <input id="u-hp" className="input" value={form.no_hp || ''} onChange={(e) => set('no_hp', e.target.value)} placeholder="08xxxxxxxxxx" />
          </div>
          <div className="field">
            <label htmlFor="u-peran">Peran</label>
            <select id="u-peran" className="select" value={form.peran} onChange={(e) => set('peran', e.target.value)}>
              <option value="pengguna">Pengguna</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={Boolean(form.status_aktif)} onChange={(e) => set('status_aktif', e.target.checked)} style={{ width: 16, height: 16 }} />
              Akun aktif (dapat digunakan untuk login)
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function KelolaPengguna() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [q, setQ] = useState('');
  const [peran, setPeran] = useState('');
  const [form, setForm] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [busy, setBusy] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setItems(await api.listPengguna());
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

  const tampil = useMemo(() => items.filter((u) => {
    const cocokQ = !q || `${u.nama} ${u.email} ${u.nim_nip}`.toLowerCase().includes(q.toLowerCase());
    const cocokP = !peran || u.peran === peran;
    return cocokQ && cocokP;
  }), [items, q, peran]);

  const lakukanHapus = async () => {
    if (!hapus) return;
    setBusy(true);
    try {
      await api.deletePengguna(hapus.id_pengguna);
      setFlash(`Pengguna ${hapus.nama} dihapus.`);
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
          <h1 className="page-title">Kelola Pengguna</h1>
          <p className="page-sub">Tambah, ubah peran/status, atau hapus akun pengguna aplikasi.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setForm({ pengguna: null })}><IcPlus width={17} height={17} /> Tambah Pengguna</button>
      </div>

      {flash && <div style={{ marginBottom: 12 }}><Alert type="success" onClose={() => setFlash('')}>{flash}</Alert></div>}
      {error && <div style={{ marginBottom: 12 }}><Alert onClose={() => setError('')}>{error}</Alert></div>}

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Cari nama, email, atau NIM/NIP…" />
        <select className="select" style={{ width: 170 }} value={peran} onChange={(e) => setPeran(e.target.value)} aria-label="Filter peran">
          <option value="">Semua Peran</option>
          <option value="admin">Admin</option>
          <option value="pengguna">Pengguna</option>
        </select>
      </div>

      {loading ? <Spinner /> : tampil.length === 0 ? (
        <div className="card"><Empty icon={<IcUsers />} title="Pengguna tidak ditemukan" text="Coba ubah kata kunci atau filter peran." /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Pengguna</th><th>NIM / NIP</th><th>No. HP</th><th>Peran</th><th>Status</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {tampil.map((u) => (
                <tr key={u.id_pengguna}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="avatar" style={{ width: 34, height: 34, fontSize: 12.5, background: u.peran === 'admin' ? 'var(--amber-600)' : 'var(--navy)' }}>{inisial(u.nama)}</span>
                      <div>
                        <div className="cell-strong">{u.nama}</div>
                        <div className="cell-sub">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="mono">{u.nim_nip}</td>
                  <td>{u.no_hp || '-'}</td>
                  <td><span className={`badge badge-${u.peran === 'admin' ? 'admin' : 'pengguna'}`}>{PERAN_LABEL[u.peran]}</span></td>
                  <td>{u.status_aktif ? <Badge status="tersedia">Aktif</Badge> : <Badge status="nonaktif">Nonaktif</Badge>}</td>
                  <td className="col-actions">
                    <div className="actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ pengguna: u })}><IcEdit width={14} height={14} /> Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setHapus(u)}><IcTrash width={14} height={14} /> Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <FormPengguna
          awal={form.pengguna}
          onClose={() => setForm(null)}
          onSaved={async (msg) => { setForm(null); setFlash(msg); await muat(); }}
        />
      )}
      {hapus && (
        <ConfirmDialog
          title="Hapus Pengguna"
          message={`Hapus pengguna ${hapus.nama} (${hapus.email})? Pengguna yang masih memiliki peminjaman aktif tidak dapat dihapus.`}
          busy={busy}
          onConfirm={lakukanHapus}
          onCancel={() => setHapus(null)}
        />
      )}
    </>
  );
}
