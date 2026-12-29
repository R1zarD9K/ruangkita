import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, Badge, Empty, SearchInput, Spinner } from '../components/ui.jsx';
import RoomCover, { FasilitasChip } from '../components/RoomCover.jsx';
import { IcBuilding, IcUsers } from '../icons.jsx';

export default function Katalog() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ruangan, setRuangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [gedung, setGedung] = useState('');
  const [kapasitasMin, setKapasitasMin] = useState('');

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await api.listRuangan({ status: 'tersedia' });
      setRuangan(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const daftarGedung = useMemo(() => [...new Set(ruangan.map((r) => r.gedung))].sort(), [ruangan]);
  const hasil = useMemo(() => ruangan.filter((r) => {
    const cocokQ = !q || `${r.nama} ${r.kode} ${r.gedung} ${r.fasilitas.join(' ')}`.toLowerCase().includes(q.toLowerCase());
    const cocokGedung = !gedung || r.gedung === gedung;
    const cocokKapasitas = !kapasitasMin || r.kapasitas >= Number(kapasitasMin);
    return cocokQ && cocokGedung && cocokKapasitas;
  }), [ruangan, q, gedung, kapasitasMin]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Katalog Ruangan</h1>
          <p className="page-sub">Halo, {user?.nama?.split(' ')[0]}! Cari ruangan yang sesuai, lalu ajukan peminjaman.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/peminjaman-saya?baru=1')}>
          + Ajukan Peminjaman
        </button>
      </div>

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Cari nama, kode, gedung, atau fasilitas…" />
        <select className="select" style={{ width: 170 }} value={gedung} onChange={(e) => setGedung(e.target.value)} aria-label="Filter gedung">
          <option value="">Semua Gedung</option>
          {daftarGedung.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="select" style={{ width: 190 }} value={kapasitasMin} onChange={(e) => setKapasitasMin(e.target.value)} aria-label="Filter kapasitas minimum">
          <option value="">Semua Kapasitas</option>
          <option value="20">Kapasitas ≥ 20</option>
          <option value="30">Kapasitas ≥ 30</option>
          <option value="40">Kapasitas ≥ 40</option>
          <option value="100">Kapasitas ≥ 100</option>
        </select>
      </div>

      {error && <Alert>{error}</Alert>}
      {loading ? <Spinner /> : hasil.length === 0 ? (
        <div className="card"><Empty icon={<IcBuilding />} title="Ruangan tidak ditemukan" text="Coba ubah kata kunci atau filter pencarian." action={<button className="btn btn-secondary" onClick={() => { setQ(''); setGedung(''); setKapasitasMin(''); }}>Reset Filter</button>} /></div>
      ) : (
        <div className="room-grid">
          {hasil.map((r) => (
            <article key={r.id_ruangan} className="card room-card">
              <RoomCover ruangan={r} status={<Badge status="tersedia" />} />
              <div className="room-body">
                <div className="room-name">{r.nama}</div>
                <div className="room-meta">
                  <IcUsers width={15} height={15} /> {r.kapasitas} orang
                  <span>·</span>
                  <span>Gedung {r.gedung}, Lantai {r.lantai}</span>
                </div>
                <div className="chips">
                  {r.fasilitas.slice(0, 4).map((f) => <FasilitasChip key={f} nama={f} />)}
                  {r.fasilitas.length > 4 && <span className="chip">+{r.fasilitas.length - 4}</span>}
                </div>
                <div className="room-actions">
                  <button type="button" className="btn btn-primary btn-block" onClick={() => navigate(`/ruangan/${r.id_ruangan}`)}>
                    Ajukan Peminjaman
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
