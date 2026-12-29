import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, Badge, Spinner } from '../components/ui.jsx';
import RoomCover, { FasilitasChip } from '../components/RoomCover.jsx';
import { IcArrowLeft, IcBuilding, IcCalendar, IcClock, IcUsers, IcInfo } from '../icons.jsx';
import { hariIni } from '../format.js';

function cekJam(jamMulai, jamSelesai) {
  if (!jamMulai || !jamSelesai) return 'Isi jam mulai dan jam selesai.';
  if (jamSelesai <= jamMulai) return 'Jam selesai harus lebih besar dari jam mulai.';
  return '';
}

export default function DetailRuangan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ruangan, setRuangan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tanggal, setTanggal] = useState(hariIni());
  const [jamMulai, setJamMulai] = useState('09:00');
  const [jamSelesai, setJamSelesai] = useState('11:00');
  const [keperluan, setKeperluan] = useState('');
  const [cek, setCek] = useState({ state: 'idle', pesan: '' });
  const [submitErr, setSubmitErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const data = await api.getRuangan(id);
        if (aktif) setRuangan(data);
      } catch (e) {
        if (aktif) setError(e.message);
      } finally {
        if (aktif) setLoading(false);
      }
    })();
    return () => { aktif = false; };
  }, [id]);

  const jamError = useMemo(() => cekJam(jamMulai, jamSelesai), [jamMulai, jamSelesai]);

  // Cek ketersediaan otomatis (debounce 350 ms) setiap kali slot berubah
  useEffect(() => {
    if (!ruangan || jamError || !tanggal) { setCek({ state: 'idle', pesan: '' }); return undefined; }
    let batal = false;
    setCek({ state: 'loading', pesan: '' });
    const t = setTimeout(async () => {
      try {
        const res = await api.cekKetersediaan({ id_ruangan: ruangan.id_ruangan, tanggal, jam_mulai: jamMulai, jam_selesai: jamSelesai });
        if (batal) return;
        if (res.tersedia) setCek({ state: 'ok', pesan: `Ruangan tersedia pada ${tanggal} pukul ${jamMulai}–${jamSelesai}.` });
        else setCek({ state: 'bentrok', pesan: res.alasan || 'Ruangan tidak tersedia pada slot tersebut.' });
      } catch (e) {
        if (!batal) setCek({ state: 'bentrok', pesan: e.message });
      }
    }, 350);
    return () => { batal = true; clearTimeout(t); };
  }, [ruangan, tanggal, jamMulai, jamSelesai, jamError]);

  const kirim = async (e) => {
    e.preventDefault();
    setSubmitErr('');
    if (jamError) { setSubmitErr(jamError); return; }
    if (!keperluan.trim()) { setSubmitErr('Keperluan wajib diisi.'); return; }
    if (cek.state !== 'ok') { setSubmitErr('Ruangan belum dinyatakan tersedia pada slot yang dipilih.'); return; }
    setBusy(true);
    try {
      await api.createPeminjaman({
        id_pengguna: user.id_pengguna,
        id_ruangan: ruangan.id_ruangan,
        tanggal,
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
        keperluan: keperluan.trim(),
      });
      navigate('/peminjaman-saya', { state: { flash: 'Pengajuan berhasil dikirim dan menunggu persetujuan Admin.' } });
    } catch (err) {
      setSubmitErr(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (error || !ruangan) {
    return (
      <>
        <Link to="/ruangan" className="back-link"><IcArrowLeft width={16} height={16} /> Kembali ke Katalog</Link>
        <Alert>{error || 'Ruangan tidak ditemukan.'}</Alert>
      </>
    );
  }

  const nonaktif = ruangan.status !== 'tersedia';

  return (
    <>
      <Link to="/ruangan" className="back-link"><IcArrowLeft width={16} height={16} /> Kembali ke Katalog</Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 22, alignItems: 'start' }} className="detail-grid">
        <section className="card" style={{ overflow: 'hidden' }}>
          <RoomCover ruangan={ruangan} status={<Badge status={ruangan.status} />} />
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <h1 className="page-title" style={{ fontSize: 24 }}>{ruangan.nama}</h1>
              </div>
              <div className="room-meta" style={{ marginTop: 4 }}>
                <span className="mono">{ruangan.kode}</span> · Gedung {ruangan.gedung}, Lantai {ruangan.lantai}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="chip"><IcUsers width={14} height={14} /> Kapasitas {ruangan.kapasitas} orang</span>
              <span className="chip"><IcBuilding width={14} height={14} /> {ruangan.gedung}</span>
              <span className="chip"><IcCalendar width={14} height={14} /> {ruangan.jumlah_peminjaman_aktif} peminjaman aktif</span>
            </div>
            <div>
              <div className="section-title" style={{ fontSize: 15 }}>Fasilitas</div>
              <div className="chips">{ruangan.fasilitas.map((f) => <FasilitasChip key={f} nama={f} />)}</div>
            </div>
            <div className="alert alert-info">
              <IcInfo width={17} height={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>Pengajuan akan berstatus <b>Menunggu</b> sampai disetujui Admin Sarana &amp; Prasarana. Anda dapat mengubah atau membatalkan pengajuan selama belum diputuskan.</div>
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="section-title" style={{ fontSize: 19 }}>Form Ajukan Peminjaman</h2>
          <p className="muted small" style={{ marginBottom: 14 }}>Isi tanggal, jam, dan keperluan. Ketersediaan ruangan diperiksa otomatis.</p>

          {nonaktif && <div style={{ marginBottom: 12 }}><Alert>Ruangan ini sedang nonaktif dan tidak dapat dipinjam.</Alert></div>}
          {submitErr && <div style={{ marginBottom: 12 }}><Alert>{submitErr}</Alert></div>}

          <form onSubmit={kirim} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="tanggal">Tanggal</label>
              <input id="tanggal" type="date" className="input" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="jamMulai">Jam mulai</label>
                <input id="jamMulai" type="time" className="input" value={jamMulai} onChange={(e) => setJamMulai(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="jamSelesai">Jam selesai</label>
                <input id="jamSelesai" type="time" className="input" value={jamSelesai} onChange={(e) => setJamSelesai(e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="keperluan">Keperluan</label>
              <textarea id="keperluan" className="textarea" value={keperluan} onChange={(e) => setKeperluan(e.target.value)} placeholder="Contoh: Praktikum Jaringan Komputer — Kelas IF-45-01" maxLength={200} required />
              <div className="field-hint">{keperluan.length}/200 karakter</div>
            </div>

            {jamError ? (
              <Alert>{jamError}</Alert>
            ) : cek.state === 'loading' ? (
              <div className="alert alert-info"><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Memeriksa ketersediaan…</div>
            ) : cek.state === 'ok' ? (
              <div className="alert alert-success">✓ {cek.pesan}</div>
            ) : cek.state === 'bentrok' ? (
              <Alert>{cek.pesan}</Alert>
            ) : null}

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/ruangan')}>Batal</button>
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy || nonaktif || cek.state !== 'ok'}>
                {busy ? 'Mengirim…' : 'Kirim Pengajuan'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
