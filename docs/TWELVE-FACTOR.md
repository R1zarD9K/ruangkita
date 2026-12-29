# Penerapan Twelve-Factor App pada RuangKita

Dokumen ini menjelaskan bagaimana kode RuangKita (`backend/` dan `frontend/`) menerapkan tiga prinsip
Twelve-Factor App yang diminta pada **Tugas 13 nomor 4**: **Codebase**, **Dependencies**, dan **Config**
(*Development Configuration*). Contoh perintah ditulis untuk PowerShell/CMD dan juga berlaku di Linux.

---

## 1. Codebase — satu aplikasi, satu repositori, banyak deployment

**Prinsip:** satu aplikasi selalu berada dalam satu repositori Git yang dilacak; deployment yang berbeda
(development, staging, production) berasal dari *codebase* yang sama, bukan salinan yang berbeda-beda.

**Penerapan di RuangKita:**

- Seluruh kode frontend, backend, script infrastruktur, dan dokumentasi berada dalam **satu repositori Git**:
  <https://github.com/R1zarD9K/ruangkita> (branch `main`).
- Frontend (`frontend/`) dan backend (`backend/`) adalah dua proses dari satu aplikasi yang sama; keduanya
  di-commit bersama dan dirilis dengan tag/commit yang sama.
- Tidak ada berkas salinan seperti `server-final.js`, `server-backup.js`, atau folder `backend-v2/`.
- Lingkungan berbeda (lokal, EC2, CloudFront) hanya berbeda **konfigurasi** (lihat bagian Config), bukan kode.
- Repositori dilengkapi `.gitignore` (mengabaikan `node_modules/`, `dist/`, `.env` asli) dan `README.md`.

**Bukti:**

```bash
git remote -v          # origin  https://github.com/R1zarD9K/ruangkita.git
git branch             # * main
git log --oneline -5
```

```text
ee8875a feat: RuangKita - Sistem Peminjaman Ruangan Kampus (React + Express, data JSON)
ad7e63a docs(infra): tambah script EC2 Debian dan panduan pembuatan/destroy instance
cdb7b9e docs: perkecil ukuran screenshot high-fidelity
```

Struktur satu codebase:

```text
ruangkita/
├── backend/      # satu proses API (Express)
├── frontend/     # satu proses web (React + Vite)
├── infra/        # script EC2
└── docs/         # dokumentasi & screenshot
```

---

## 2. Dependencies — deklarasi eksplisit, tidak bergantung pada paket sistem

**Prinsip:** semua dependensi dideklarasikan secara eksplisit dan dikunci versinya; aplikasi tidak boleh
bergantung pada keberadaan paket yang "kebetulan" terpasang di mesin.

**Penerapan di RuangKita:**

| Bagian | Manifest | Versi dikunci | Isolasi |
|---|---|---|---|
| Backend | `backend/package.json` (`dependencies`: `express`, `cors`; `devDependencies`: `cross-env`) | `backend/package-lock.json` | `backend/node_modules/` (tidak di-commit) |
| Frontend | `frontend/package.json` (`react`, `react-dom`, `react-router-dom`, `vite`, `@vitejs/plugin-react`) | `frontend/package-lock.json` | `frontend/node_modules/` |
| Runtime | `engines` di kedua `package.json` (`node >= 22`, `npm >= 10`) dan `.nvmrc` berisi `22` | — | versi Node.js seragam |

- Dependensi diinstal dengan `npm install` (atau `npm ci` di CI/produksi) yang membaca `package-lock.json`
  sehingga versi yang terpasang identik di semua mesin.
- Kode backend tidak memakai modul bawaan di luar Node.js kecuali `node:fs`, `node:path`, `node:url`; tidak ada
  `require` tersembunyi atau ketergantungan pada paket global (`npm install -g`).
- Pemuat `.env` ditulis sendiri di `backend/src/config.js` sehingga tidak menambah dependensi `dotenv`.
- Frontend tidak memuat pustaka dari CDN (ikon berupa SVG inline, font memakai font sistem), sehingga tidak
  ada dependensi eksternal saat runtime.

**Bukti:**

```bash
cd backend && npm ls --depth=0
# ruangkita-backend@1.0.0
# ├── cors@2.8.5
# ├── cross-env@10.1.0
# └── express@5.3.0

cd ../frontend && npm ls --depth=0
# ruangkita-frontend@1.0.0
# ├── @vitejs/plugin-react@5.x
# ├── react@19.x
# ├── react-dom@19.x
# ├── react-router-dom@7.x
# └── vite@7.x
```

---

## 3. Config (Development Configuration) — konfigurasi disimpan di environment, bukan di kode

**Prinsip:** konfigurasi yang berbeda antar-lingkungan (port, alamat API, CORS, lokasi data, tingkat log)
disimpan di *environment variable*, bukan ditulis mati di kode. Berkas `.env` hanya alat bantu lokal dan
tidak di-commit; contohnya disediakan sebagai `.env.example`.

**Penerapan di backend (`backend/src/config.js`):**

- Semua konfigurasi dibaca dari `process.env` dan dibekukan dalam objek `config` (`Object.freeze`).
- Pemilihan berkas `.env` mengikuti `NODE_ENV` dengan prioritas:
  `.env.<env>.local` → `.env.local` → `.env.<env>` → `.env`; variabel yang sudah ada di environment sistem
  tidak ditimpa (environment OS menang).
- Tidak ada kredensial/rahasia di kode; nilai produksi yang sensitif diisi lewat environment sistem.

| Variabel | Default | `development` | `production` | Keterangan |
|---|---|---|---|---|
| `NODE_ENV` | `development` | `development` | `production` | Lingkungan aktif |
| `PORT` | `3000` | `3000` | `3000` | Port HTTP backend |
| `CORS_ORIGIN` | `*` | `http://localhost:5173` | `https://ruangkita.example.com` | Origin frontend yang diizinkan |
| `DATA_DIR` | `./data` | `./data` | `/mnt/efs/ruangkita-data` | Lokasi file JSON (produksi: mount EFS) |
| `LOG_LEVEL` | `info` | `debug` | `info` | Tingkat log JSON ke stdout |
| `BODY_LIMIT` | `100kb` | `100kb` | `100kb` | Batas ukuran body JSON |

Berkas contoh yang di-commit: `backend/.env.example`, `backend/.env.development`, `backend/.env.production`,
`backend/.env.test`. Berkas `.env` dan `.env.local` (nilai asli) diabaikan `.gitignore`.

**Penerapan di frontend (Vite):**

| Variabel | `development` (`.env.development`) | `production` (`.env.production`) |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000` | `https://api.ruangkita.example.com` (alamat ALB hasil deploy) |
| `VITE_APP_NAME` | `RuangKita` | `RuangKita` |

- `frontend/src/api.js` membaca `import.meta.env.VITE_API_BASE_URL`; tidak ada URL backend yang ditulis mati
  di komponen.
- `npm run dev` memakai mode `development`; `npm run build` memakai mode `production` sehingga alamat API
  produksi tertanam di bundle tanpa mengubah kode.

**Bukti konfigurasi bekerja (diuji):**

```text
# development  → npm run dev
GET /api/info → {"environment":"development","cors_origin":"http://localhost:5173",
                 "data_dir":"...\\ruangkita\\backend\\data","log_level":"debug"}

# production   → npm start (NODE_ENV=production)
GET /api/info → {"environment":"production","cors_origin":"https://ruangkita.example.com",
                 "data_dir":"C:\\mnt\\efs\\ruangkita-data","log_level":"info"}
```

Log ditulis ke stdout dalam format JSON (baris per permintaan) sehingga dapat dikumpulkan systemd,
CloudWatch Logs, atau platform lain tanpa mengubah kode — mendukung prinsip *Logs*.

---

## Ringkasan pemetaan

| Prinsip Twelve-Factor | Wujud di RuangKita |
|---|---|
| **Codebase** | Satu repo GitHub `R1zarD9K/ruangkita`, branch `main`, `.gitignore`, README |
| **Dependencies** | `package.json` + `package-lock.json` di backend & frontend, `engines`, `.nvmrc`, tanpa paket global/CDN |
| **Config** | `backend/src/config.js` + `.env.example`/`.env.development`/`.env.production`/`.env.test`, `VITE_API_BASE_URL` per mode, `GET /api/info` untuk verifikasi |
