import { GEDUNG_WARNA } from '../format.js';
import { IcMonitor, IcWifi, IcVolume, IcSnow, IcTv, IcPc, IcBoard, IcBuilding } from '../icons.jsx';

function fasilitasIkon(f) {
  const s = String(f).toLowerCase();
  if (s.includes('proyektor')) return IcMonitor;
  if (s.includes('wifi')) return IcWifi;
  if (s.includes('sound')) return IcVolume;
  if (s.includes('ac')) return IcSnow;
  if (s.includes('tv')) return IcTv;
  if (s.includes('pc')) return IcPc;
  if (s.includes('papan')) return IcBoard;
  return IcBuilding;
}

export function FasilitasChip({ nama }) {
  const Ic = fasilitasIkon(nama);
  return <span className="chip"><Ic width={13} height={13} /> {nama}</span>;
}

// "Foto" ruangan berupa ilustrasi gradien + ikon gedung (tidak butuh aset eksternal)
export default function RoomCover({ ruangan, status, children }) {
  const [c1, c2] = GEDUNG_WARNA[ruangan.gedung] || ['#1e3a5f', '#3b6ea5'];
  return (
    <div className="room-cover" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
      <span className="cover-icon"><IcBuilding width={46} height={46} strokeWidth={1.4} /></span>
      <span className="cover-code">{ruangan.kode}</span>
      {status && <span className="cover-status">{status}</span>}
      {children}
    </div>
  );
}
