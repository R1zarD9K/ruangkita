import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';

const DEMO = [
  { label: 'Admin Sarana', email: 'admin@telkomuniversity.ac.id', peran: 'admin' },
  { label: 'Rani Putri', email: 'rani.putri@student.telkomuniversity.ac.id', peran: 'pengguna' },
  { label: 'Dimas Aryo', email: 'dimas.aryo@student.telkomuniversity.ac.id', peran: 'pengguna' },
];

export default function Login() {
  const [email, setEmail] = useState('rani.putri@student.telkomuniversity.ac.id');
  const [peran, setPeran] = useState('pengguna');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Email wajib diisi.'); return; }
    setLoading(true);
    try {
      const res = await api.login(email.trim(), peran);
      login(res.pengguna);
      navigate(res.pengguna.peran === 'admin' ? '/admin/dashboard' : '/ruangan');
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa email dan peran.');
    } finally {
      setLoading(false);
    }
  };

  const pakaiDemo = (akun) => {
    setEmail(akun.email);
    setPeran(akun.peran);
    setError('');
  };

  return (
    <div className="login-page">
      <div className="login-card card">
        <div className="login-brand">
          <span className="brand-logo">RK</span>
          <div>
            <div className="login-title">RuangKita</div>
            <div className="login-sub">Sistem Peminjaman Ruangan Kampus</div>
          </div>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <Alert>{error}</Alert>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@student.telkomuniversity.ac.id" autoComplete="username" />
          </div>
          <div className="field">
            <label>Masuk sebagai</label>
            <div className="segmented" role="tablist">
              <button type="button" className={peran === 'pengguna' ? 'on' : ''} onClick={() => setPeran('pengguna')}>Pengguna</button>
              <button type="button" className={peran === 'admin' ? 'on' : ''} onClick={() => setPeran('admin')}>Admin</button>
            </div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={loading}>
            {loading ? 'Memproses…' : 'Masuk'}
          </button>
        </form>

        <div className="demo-accounts">
          <div className="small muted">Akun demo untuk mencoba (klik untuk mengisi otomatis):</div>
          {DEMO.map((a) => (
            <button key={a.email} type="button" className="demo-btn" onClick={() => pakaiDemo(a)}>
              <b>{a.label}</b>
              <span className="muted">· {a.peran}</span>
            </button>
          ))}
          <div className="small muted" style={{ marginTop: 6 }}>Belum punya akun? Hubungi Admin Sarana &amp; Prasarana.</div>
        </div>
      </div>
    </div>
  );
}
