// Klien HTTP untuk berkomunikasi dengan backend RuangKita.
// Alamat backend adalah konfigurasi (Twelve-Factor: Config), bukan nilai yang ditulis mati di kode.
// Nilainya dibaca dari environment variable VITE_API_BASE_URL yang berbeda untuk tiap mode:
//   .env.development → http://localhost:3000   (dipakai `npm run dev`)
//   .env.production  → URL ALB/domain API      (dipakai `npm run build`)
const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

async function request(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { error: text }; }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function qs(params) {
  const p = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const api = {
  // auth
  login: (email, peran) => request('POST', '/api/auth/login', { email, peran }),

  // ruangan
  listRuangan: (params) => request('GET', `/api/ruangan${qs(params)}`),
  getRuangan: (id) => request('GET', `/api/ruangan/${id}`),
  createRuangan: (data) => request('POST', '/api/ruangan', data),
  updateRuangan: (id, data) => request('PUT', `/api/ruangan/${id}`, data),
  deleteRuangan: (id) => request('DELETE', `/api/ruangan/${id}`),

  // pengguna
  listPengguna: () => request('GET', '/api/pengguna'),
  createPengguna: (data) => request('POST', '/api/pengguna', data),
  updatePengguna: (id, data) => request('PUT', `/api/pengguna/${id}`, data),
  deletePengguna: (id) => request('DELETE', `/api/pengguna/${id}`),

  // ketersediaan
  cekKetersediaan: (params) => request('GET', `/api/ketersediaan${qs(params)}`),

  // peminjaman
  listPeminjaman: (params) => request('GET', `/api/peminjaman${qs(params)}`),
  createPeminjaman: (data) => request('POST', '/api/peminjaman', data),
  updatePeminjaman: (id, data) => request('PUT', `/api/peminjaman/${id}`, data),
  putuskanPeminjaman: (id, status, catatan_admin) => request('PATCH', `/api/peminjaman/${id}/status`, { status, catatan_admin }),
  batalkanPeminjaman: (id) => request('PATCH', `/api/peminjaman/${id}/batal`),
  deletePeminjaman: (id) => request('DELETE', `/api/peminjaman/${id}`),

  // dashboard
  dashboard: () => request('GET', '/api/dashboard'),
};

export { BASE as API_BASE };
