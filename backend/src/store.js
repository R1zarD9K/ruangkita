// Penyimpanan JSON sederhana tanpa database.
// Data dibaca dari file JSON ke memori saat server start, lalu ditulis ulang setiap ada perubahan.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.cwd(), process.env.DATA_DIR)
  : path.resolve(__dirname, '..', 'data');

const FILES = {
  pengguna: 'pengguna.json',
  ruangan: 'ruangan.json',
  peminjaman: 'peminjaman.json',
};

const db = { pengguna: [], ruangan: [], peminjaman: [] };

function readJson(file) {
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) return [];
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function writeJson(file, data) {
  const full = path.join(DATA_DIR, file);
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export function loadDb() {
  for (const key of Object.keys(FILES)) {
    db[key] = readJson(FILES[key]);
  }
  return db;
}

export function save(key) {
  writeJson(FILES[key], db[key]);
}

export function nextId(key, prefix) {
  const nums = db[key]
    .map((item) => parseInt(String(item[`id_${key}`]).replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}-${String(next).padStart(4, '0')}`;
}

export function findById(key, id) {
  const field = `id_${key}`;
  return db[key].find((item) => item[field] === id);
}

export function nowIso() {
  // Format lokal +07:00 agar mudah dibaca (server diasumsikan WIB)
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const offset = 7 * 60;
  const local = new Date(d.getTime() + (offset + d.getTimezoneOffset()) * 60000);
  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}:${pad(local.getSeconds())}+07:00`;
}

export { db, DATA_DIR };
