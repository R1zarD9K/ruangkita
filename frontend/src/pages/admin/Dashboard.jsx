import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { Alert, Badge, Empty, Spinner } from '../../components/ui.jsx';
import { IcCalendar, IcCheckCircle, IcClock, IcClipboard, IcDashboard, IcXCircle } from '../../icons.jsx';
import { formatTanggal } from '../../format.js';

const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function labelBulan(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${NAMA_BULAN[m - 1]} ${String(y).slice(2)}`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const muat = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setData(await api.dashboard());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  if (loading) return <Spinner />;
  if (error || !data) return <Alert>{error || 'Gagal memuat dashboard.'}</Alert>;

  const { per_status: ps } = data;
  const maxBar = Math.max(1, ...data.tren_bulanan.map((b) => b.jumlah));
  const maxRank = Math.max(1, ...data.ruangan_tersibuk.map((r) => r.jumlah));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Ringkasan peminjaman ruangan kampus.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/admin/persetujuan')}>
          <IcClipboard width={17} height={17} /> Tinjau Persetujuan
        </button>
      </div>

      <div className="stats">
        <div className="card stat">
          <div className="stat-label"><span className="stat-icon blue"><IcClipboard width={17} height={17} /></span> Total Peminjaman</div>
          <div className="stat-value">{data.total_peminjaman}</div>
          <div className="stat-sub">seluruh pengajuan tercatat</div>
        </div>
        <div className="card stat">
          <div className="stat-label"><span className="stat-icon amber"><IcClock width={17} height={17} /></span> Menunggu</div>
          <div className="stat-value">{ps.menunggu}</div>
          <div className="stat-sub">perlu ditinjau</div>
        </div>
        <div className="card stat">
          <div className="stat-label"><span className="stat-icon green"><IcCheckCircle width={17} height={17} /></span> Disetujui</div>
          <div className="stat-value">{ps.disetujui}</div>
          <div className="stat-sub">{ps.ditolak} ditolak · {ps.dibatalkan} dibatalkan</div>
        </div>
        <div className="card stat">
          <div className="stat-label"><span className="stat-icon slate"><IcDashboard width={17} height={17} /></span> Ruangan</div>
          <div className="stat-value">{data.ruangan_tersedia}<span className="muted" style={{ fontSize: 18, fontWeight: 700 }}> / {data.total_ruangan}</span></div>
          <div className="stat-sub">tersedia · {data.total_pengguna} pengguna</div>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card card-pad">
          <h2 className="section-title">Tren Peminjaman per Bulan</h2>
          {data.tren_bulanan.length === 0 ? <Empty title="Belum ada data" /> : (
            <div className="chart-bars">
              {data.tren_bulanan.map((b) => (
                <div key={b.bulan} className="chart-bar-col" title={`${labelBulan(b.bulan)}: ${b.jumlah} peminjaman`}>
                  <div className="chart-bar-value">{b.jumlah}</div>
                  <div className="chart-bar" style={{ height: `${Math.round((b.jumlah / maxBar) * 100)}%` }} />
                  <div className="chart-bar-label">{labelBulan(b.bulan)}</div>
                </div>
              ))}
            </div>
          )}
          <div className="small muted" style={{ marginTop: 8 }}>Jumlah peminjaman berdasarkan tanggal pemakaian ruangan.</div>
        </section>

        <section className="card card-pad">
          <h2 className="section-title">Ruangan Tersibuk</h2>
          {data.ruangan_tersibuk.length === 0 ? <Empty title="Belum ada data" /> : (
            <div className="rank-list">
              {data.ruangan_tersibuk.map((r, i) => (
                <div key={r.nama} className="rank-item">
                  <span className="rank-no">{i + 1}</span>
                  <div>
                    <div className="rank-name">{r.nama}</div>
                    <div className="rank-bar"><span style={{ width: `${Math.round((r.jumlah / maxRank) * 100)}%` }} /></div>
                  </div>
                  <span className="rank-count">{r.jumlah}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card-pad" style={{ gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h2 className="section-title" style={{ marginBottom: 0 }}>Pengajuan Terbaru</h2>
            <button type="button" className="link-btn" onClick={() => navigate('/admin/persetujuan')}>Lihat semua →</button>
          </div>
          {data.terbaru.length === 0 ? <Empty icon={<IcCalendar />} title="Belum ada pengajuan" /> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>ID</th><th>Pemohon</th><th>Ruangan</th><th>Tanggal</th><th>Jam</th><th>Status</th></tr></thead>
                <tbody>
                  {data.terbaru.map((p) => (
                    <tr key={p.id_peminjaman}>
                      <td className="mono cell-strong">{p.id_peminjaman}</td>
                      <td>{p.nama_pemohon}</td>
                      <td>{p.nama_ruangan}</td>
                      <td>{formatTanggal(p.tanggal)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{p.jam_mulai}–{p.jam_selesai}</td>
                      <td><Badge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
