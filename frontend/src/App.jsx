import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Katalog from './pages/Katalog.jsx';
import DetailRuangan from './pages/DetailRuangan.jsx';
import PeminjamanSaya from './pages/PeminjamanSaya.jsx';
import Profil from './pages/Profil.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Persetujuan from './pages/admin/Persetujuan.jsx';
import KelolaRuangan from './pages/admin/KelolaRuangan.jsx';
import KelolaPengguna from './pages/admin/KelolaPengguna.jsx';

function ButuhLogin({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function ButuhPeran({ peran, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.peran !== peran) return <Navigate to={user.peran === 'admin' ? '/admin/dashboard' : '/ruangan'} replace />;
  return children;
}

function Beranda() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.peran === 'admin' ? '/admin/dashboard' : '/ruangan'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Area Pengguna */}
      <Route element={<ButuhLogin><Layout /></ButuhLogin>}>
        <Route path="/ruangan" element={<Katalog />} />
        <Route path="/ruangan/:id" element={<DetailRuangan />} />
        <Route path="/peminjaman-saya" element={<PeminjamanSaya />} />
        <Route path="/profil" element={<Profil />} />
      </Route>

      {/* Area Admin */}
      <Route element={<ButuhPeran peran="admin"><Layout /></ButuhPeran>}>
        <Route path="/admin/dashboard" element={<Dashboard />} />
        <Route path="/admin/persetujuan" element={<Persetujuan />} />
        <Route path="/admin/ruangan" element={<KelolaRuangan />} />
        <Route path="/admin/pengguna" element={<KelolaPengguna />} />
      </Route>

      <Route path="/" element={<Beranda />} />
      <Route path="*" element={<Beranda />} />
    </Routes>
  );
}
