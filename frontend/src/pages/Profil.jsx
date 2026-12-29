import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { inisial } from '../format.js';

export default function Profil() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ nama: '', no_hp: '' });
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ nama: user?.nama || '', no_hp: user?.no_hp || '' });
  }, [user]);

  const simpan = async (e) => {
    e.preventDefault();
    setErr(''); setFlash('');
    if (!form.nama.trim()) { setErr('Nama wajib diisi.'); return; }
    setBusy(true);
    try {
      const res = await api.updatePengguna(user.id_pengguna, { nama: form.nama.trim(), no_hp: form.no_hp.trim() });
      updateUser(res);
      setFlash('Profil berhasil diperbarui.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Profil</h1>
          <p className="page-sub">Perbarui data diri yang digunakan saat mengajukan peminjaman.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 18, alignItems: 'start' }} className="dash-grid">
        <section className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="avatar" style={{ width: 76, height: 76, fontSize: 26, margin: '6px auto 12px' }}>{inisial(user?.nama)}</div>
          <div style={{ fontSize: 19, fontWeight: 800 }}>{user?.nama}</div>
          <div className="muted small" style={{ marginTop: 2 }}>{user?.email}</div>
          <div style={{ marginTop: 10 }}><span className="badge badge-pengguna">Pengguna</span></div>
          <div style={{ borderTop: '1px solid var(--slate-200)', marginTop: 16, paddingTop: 12, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div><div className="muted small">NIM / NIP</div><div className="cell-strong">{user?.nim_nip}</div></div>
            <div><div className="muted small">No. HP</div><div className="cell-strong">{user?.no_hp || '-'}</div></div>
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="section-title" style={{ fontSize: 19 }}>Ubah Data Profil</h2>
          <p className="muted small" style={{ marginBottom: 14 }}>Email, NIM/NIP, dan peran hanya dapat diubah oleh Admin Sarana &amp; Prasarana.</p>
          {flash && <div style={{ marginBottom: 12 }}><Alert type="success" onClose={() => setFlash('')}>{flash}</Alert></div>}
          {err && <div style={{ marginBottom: 12 }}><Alert>{err}</Alert></div>}
          <form onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-nama">Nama lengkap</label>
                <input id="p-nama" className="input" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="p-hp">No. HP</label>
                <input id="p-hp" className="input" value={form.no_hp} onChange={(e) => setForm({ ...form, no_hp: e.target.value })} placeholder="08xxxxxxxxxx" />
              </div>
              <div className="field">
                <label>Email</label>
                <input className="input" value={user?.email || ''} disabled />
              </div>
              <div className="field">
                <label>NIM / NIP</label>
                <input className="input" value={user?.nim_nip || ''} disabled />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setForm({ nama: user?.nama || '', no_hp: user?.no_hp || '' })} disabled={busy}>Reset</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Profil'}</button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
