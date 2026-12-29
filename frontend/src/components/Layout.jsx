import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { inisial } from '../format.js';
import { IcLogout } from '../icons.jsx';

const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const keluar = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <Link to={isAdmin ? '/admin/dashboard' : '/ruangan'} className="brand" aria-label="RuangKita">
            <span className="brand-logo">RK</span>
            <span>RuangKita</span>
            {isAdmin && <span className="brand-badge">Admin</span>}
          </Link>

          <nav className="nav-links" aria-label="Navigasi utama">
            {isAdmin ? (
              <>
                <NavLink to="/admin/dashboard" className={navClass}>Dashboard</NavLink>
                <NavLink to="/admin/persetujuan" className={navClass}>Persetujuan</NavLink>
                <NavLink to="/admin/ruangan" className={navClass}>Ruangan</NavLink>
                <NavLink to="/admin/pengguna" className={navClass}>Pengguna</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/ruangan" end className={navClass}>Katalog</NavLink>
                <NavLink to="/peminjaman-saya" className={navClass}>Peminjaman Saya</NavLink>
                <NavLink to="/profil" className={navClass}>Profil</NavLink>
              </>
            )}
          </nav>

          <div className="nav-right">
            <div className="nav-user" title={user?.email}>
              <span className="avatar">{inisial(user?.nama)}</span>
              <div>
                <div className="nav-user-name">{user?.nama}</div>
                <div className="nav-user-role">{isAdmin ? 'Administrator' : 'Pengguna'}</div>
              </div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={keluar} title="Keluar">
              <IcLogout width={17} height={17} /> <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="footer">
        RuangKita — Sistem Peminjaman Ruangan Kampus · IF-XX-XX · Komputasi Awan dan Terdistribusi
      </footer>
    </div>
  );
}
