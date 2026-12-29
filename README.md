# RuangKita — Sistem Peminjaman Ruangan Kampus

Aplikasi web peminjaman ruangan kampus untuk memenuhi **Tugas 9–15 mata kuliah Komputasi Awan dan Terdistribusi**.
Frontend dibangun dengan **React (Vite)** dan backend dengan **Node.js + Express**. Seluruh data disimpan sebagai
**file JSON/DICT tanpa database** (sesuai ketentuan tugas), serta berkomunikasi melalui **HTTP/JSON**.

> Status: Fitur inti Tugas 9 sudah berjalan di lokal (backend + frontend). Siap di-deploy ke AWS EC2 dan dipecah menjadi beberapa service pada tugas berikutnya.

![Dashboard Admin](docs/screenshots/hf_7_dashboard.png)

## Fitur

| Fitur | Deskripsi | Entitas |
|---|---|---|
| Login & pilih peran | Masuk dengan email dan peran (Admin/Pengguna); menu menyesuaikan peran | Pengguna |
| Katalog & detail ruangan | Daftar ruangan dengan pencarian, filter gedung, dan kapasitas minimum | Ruangan |
| Cek ketersediaan ruangan | Memeriksa bentrok tanggal & jam sebelum pengajuan disimpan | Ruangan, Peminjaman |
| Ajukan peminjaman | Mengirim pengajuan (tanggal, jam, keperluan); status awal `menunggu` | Pengguna, Ruangan, Peminjaman |
| Ubah pengajuan | Mengubah pengajuan milik sendiri selama masih `menunggu` | Ruangan, Peminjaman |
| Batalkan / hapus pengajuan | Membatalkan pengajuan atau menghapusnya dari riwayat | Peminjaman |
| Peminjaman saya & riwayat | Daftar peminjaman milik pengguna dengan filter status dan detail | Pengguna, Peminjaman |
| Kelola profil | Memperbarui nama dan nomor HP sendiri | Pengguna |
| Persetujuan peminjaman | Admin menyetujui/menolak pengajuan (wajib catatan jika menolak) | Pengguna, Ruangan, Peminjaman |
| Kelola data ruangan | CRUD ruangan; ruangan yang masih dirujuk peminjaman aktif tidak dapat dihapus | Ruangan, Peminjaman |
| Kelola data pengguna | CRUD pengguna (nama, email, NIM/NIP, no HP, peran, status aktif) | Pengguna, Peminjaman |
| Dashboard peminjaman | Statistik per status, tren bulanan, ruangan tersibuk, pengajuan terbaru | Pengguna, Ruangan, Peminjaman |

## Tangkapan Layar

| | |
|---|---|
| ![Login](docs/screenshots/hf_1_login.png) | ![Katalog](docs/screenshots/hf_2_katalog.png) |
| Login & pilih peran | Katalog ruangan (Pengguna) |
| ![Form](docs/screenshots/hf_3_form.png) | ![Peminjaman Saya](docs/screenshots/hf_4_peminjaman_saya.png) |
| Form ajukan peminjaman + cek ketersediaan | Peminjaman Saya |
| ![Persetujuan](docs/screenshots/hf_5_persetujuan.png) | ![Kelola Ruangan](docs/screenshots/hf_6_ruangan.png) |
| Persetujuan peminjaman (Admin) | Kelola ruangan (Admin) |
| ![Dashboard](docs/screenshots/hf_7_dashboard.png) | ![Kelola Pengguna](docs/screenshots/hf_8_pengguna.png) |
| Dashboard (Admin) | Kelola pengguna (Admin) |

## Teknologi

- **Frontend:** React 19, React Router, Vite, CSS murni (design system di `src/styles.css`)
- **Backend:** Node.js (>= 22), Express 5, CORS
- **Data:** file JSON di `backend/data/` (`pengguna.json`, `ruangan.json`, `peminjaman.json`)
- **Protokol:** HTTP + JSON (`http://localhost:3000/api/...`)
- **Twelve-Factor App:** Codebase (satu repo), Dependencies (`package.json` + lockfile + `engines`), Config (environment variable per `NODE_ENV`) — lihat `docs/TWELVE-FACTOR.md`

## Struktur Proyek

```
ruangkita/
├── backend/
│   ├── data/                  # "database" JSON/DICT
│   │   ├── pengguna.json
│   │   ├── ruangan.json
│   │   └── peminjaman.json
│   ├── src/
│   │   ├── server.js          # seluruh endpoint REST + aturan bisnis
│   │   ├── config.js          # Twelve-Factor: Config (baca environment variable per NODE_ENV)
│   │   ├── logger.js          # log JSON ke stdout (Twelve-Factor: Logs)
│   │   ├── store.js           # baca/tulis JSON ke memori
│   │   └── utils.js           # validasi & error handling
│   ├── .env.example / .env.development / .env.production / .env.test
│   ├── .nvmrc
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Layout, Modal, Badge, Alert, RoomCover, dll.
│   │   ├── context/           # AuthContext (sesi login di localStorage)
│   │   ├── pages/             # Login, Katalog, DetailRuangan, PeminjamanSaya, Profil
│   │   │   └── admin/         # Dashboard, Persetujuan, KelolaRuangan, KelolaPengguna
│   │   ├── api.js             # klien HTTP ke backend (VITE_API_BASE_URL)
│   │   ├── format.js          # format tanggal, inisial, label status
│   │   ├── icons.jsx          # ikon SVG inline
│   │   ├── App.jsx            # routing + proteksi peran
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   └── package.json
├── docs/
│   └── screenshots/           # tangkapan layar high-fidelity (juga dipakai di dokumen Tugas 11)
├── .gitignore
└── README.md
```

## Menjalankan di Lokal

Prasyarat: **Node.js 20+** dan npm.

### 1. Backend

```bash
cd backend
npm install
npm run dev                 # NODE_ENV=development, http://localhost:3000
# atau: npm start           # NODE_ENV=production (memakai .env.production)
```

Cek kesehatan: `GET http://localhost:3000/health`; info konfigurasi: `GET http://localhost:3000/api/info`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # mode development, http://localhost:5173
```

Build produksi: `npm run build` (mode production, hasil di `frontend/dist`).

### Akun Demo

Login hanya memerlukan email + pilihan peran (simulasi sesi, belum memakai password).

| Peran | Nama | Email |
|---|---|---|
| Admin | Admin Sarana | `admin@telkomuniversity.ac.id` |
| Pengguna | Rani Putri | `rani.putri@student.telkomuniversity.ac.id` |
| Pengguna | Dimas Aryo | `dimas.aryo@student.telkomuniversity.ac.id` |
| Pengguna | Sinta Maharani | `sinta.maharani@student.telkomuniversity.ac.id` |
| Pengguna | Budi Santoso | `budi.santoso@telkomuniversity.ac.id` |

> Data awal berada di `backend/data/*.json` dan dapat dikembalikan kapan pun dengan mengganti file tersebut.

## Environment Variables (Twelve-Factor: Config)

Konfigurasi dibaca dari environment variable; berkas `.env` hanya untuk pengembangan lokal dan tidak di-commit.
Contoh yang di-commit: `.env.example`, `.env.development`, `.env.production`, `.env.test`.
Backend memilih berkas berdasarkan `NODE_ENV` dengan urutan prioritas `.env.<env>.local` → `.env.local` →
`.env.<env>` → `.env`; environment variable sistem selalu menang. Lihat `docs/TWELVE-FACTOR.md`.

| File | Variable | development | production | Keterangan |
|---|---|---|---|---|
| `backend/.env.<env>` | `NODE_ENV` | `development` | `production` | Lingkungan aktif (`npm run dev` / `npm start`) |
| `backend/.env.<env>` | `PORT` | `3000` | `3000` | Port backend Express |
| `backend/.env.<env>` | `CORS_ORIGIN` | `http://localhost:5173` | `https://ruangkita.example.com` | Origin frontend yang diizinkan (pisahkan koma) |
| `backend/.env.<env>` | `DATA_DIR` | `./data` | `/mnt/efs/ruangkita-data` | Lokasi folder JSON (produksi: mount EFS) |
| `backend/.env.<env>` | `LOG_LEVEL` | `debug` | `info` | Tingkat log JSON ke stdout |
| `backend/.env.<env>` | `BODY_LIMIT` | `100kb` | `100kb` | Batas ukuran body JSON |
| `frontend/.env.<mode>` | `VITE_API_BASE_URL` | `http://localhost:3000` | `https://api.ruangkita.example.com` | Alamat dasar API backend |

Verifikasi konfigurasi yang sedang aktif: `GET http://localhost:3000/api/info`.

## API (HTTP/JSON)

Semua respons error berformat `{ "error": "pesan" }` dengan status `400`, `401`, `403`, `404`, atau `409`.

| Method | Endpoint | Fungsi | Peran |
|---|---|---|---|
| GET | `/health` | Health check (dipakai load balancer) | - |
| POST | `/api/auth/login` | Login `{ email, peran }` | - |
| GET | `/api/ruangan` | Daftar ruangan (`?q=&gedung=&kapasitas_min=&status=`) | Semua |
| GET | `/api/ruangan/:id` | Detail ruangan | Semua |
| POST | `/api/ruangan` | Tambah ruangan | Admin |
| PUT | `/api/ruangan/:id` | Ubah ruangan | Admin |
| DELETE | `/api/ruangan/:id` | Hapus ruangan (ditolak bila dirujuk peminjaman aktif) | Admin |
| GET | `/api/ketersediaan` | Cek bentrok (`?id_ruangan=&tanggal=&jam_mulai=&jam_selesai=&kecuali=`) | Semua |
| GET | `/api/pengguna` | Daftar pengguna | Admin |
| GET | `/api/pengguna/:id` | Detail pengguna | Semua |
| POST | `/api/pengguna` | Tambah pengguna | Admin |
| PUT | `/api/pengguna/:id` | Ubah pengguna / profil sendiri | Admin, Pengguna |
| DELETE | `/api/pengguna/:id` | Hapus pengguna (ditolak bila punya peminjaman aktif) | Admin |
| GET | `/api/peminjaman` | Daftar peminjaman (`?status=&id_pengguna=&id_ruangan=&tanggal=&q=`) | Semua |
| GET | `/api/peminjaman/:id` | Detail peminjaman | Semua |
| POST | `/api/peminjaman` | Ajukan peminjaman (validasi bentrok jadwal) | Semua |
| PUT | `/api/peminjaman/:id` | Ubah pengajuan (hanya saat `menunggu`) | Semua |
| PATCH | `/api/peminjaman/:id/status` | Setujui / tolak (`{ status, catatan_admin }`) | Admin |
| PATCH | `/api/peminjaman/:id/batal` | Batalkan pengajuan (`menunggu`/`disetujui`) | Semua |
| DELETE | `/api/peminjaman/:id` | Hapus pengajuan (`menunggu`/`dibatalkan`/`ditolak`) | Semua |
| GET | `/api/dashboard` | Ringkasan statistik | Semua |

Contoh:

```bash
curl -X POST http://localhost:3000/api/peminjaman \
  -H "Content-Type: application/json" \
  -d '{"id_pengguna":"USR-002","id_ruangan":"RKG-006","tanggal":"2026-01-20","jam_mulai":"09:00","jam_selesai":"11:00","keperluan":"Praktikum Struktur Data"}'
```

## Aturan Bisnis Penting

- **Bentrok jadwal:** dua peminjaman pada ruangan dan tanggal yang sama dianggap bentrok jika rentang jam beririsan dan salah satu berstatus `menunggu`/`disetujui` (`jam_mulai < jam_selesai_lain && jam_selesai > jam_mulai_lain`).
- **Transisi status:** `menunggu` → `disetujui` / `ditolak` / `dibatalkan`; `disetujui` → `dibatalkan`; status akhir tidak dapat diputuskan ulang.
- **Penolakan** wajib menyertakan `catatan_admin`; persetujuan memeriksa ulang bentrok jadwal.
- **Integritas data manual** (karena tanpa database): ruangan/pengguna yang masih dirujuk peminjaman aktif tidak dapat dihapus; email dan kode ruangan unik; minimal satu admin aktif.
- **ID otomatis:** `USR-0001`, `RKG-0001`, `PJM-0001` (prefix + nomor urut).

## Catatan Arsitektur (untuk Tugas 11)

- Aplikasi ini adalah **monolit dua bagian** (frontend + backend) yang dijalankan pada satu instance.
- Penyimpanan JSON berada di memori proses + file lokal; pada horizontal scaling perlu penyimpanan bersama (mis. Amazon EFS) atau database terkelola agar semua instance melihat data yang sama.
- Backend menyediakan `GET /health` agar dapat dipakai sebagai target group di belakang Application Load Balancer.

## Rencana Pengembangan

- [ ] Autentikasi dengan password/JWT dan manajemen sesi
- [ ] Deploy frontend ke Amazon S3 + CloudFront dan backend ke EC2 Auto Scaling Group
- [ ] Pemisahan konfigurasi untuk dev/prod (Twelve-Factor App, Tugas 13)
- [ ] Uji otomatis (API test) dan CI

---

**Kelompok:** XXX · **Kelas:** IF-XX-XX · **Dosen:** XXX  
Program Studi XXX — Fakultas Informatika — Universitas Telkom, Bandung, 2026
