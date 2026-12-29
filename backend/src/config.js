// Konfigurasi aplikasi (Twelve-Factor: Config).
// Semua nilai yang berbeda antar-lingkungan dibaca dari environment variable,
// bukan ditulis mati di kode. Berkas .env hanya untuk pengembangan lokal.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

// Muat berkas .env sesuai NODE_ENV dengan urutan prioritas (yang pertama menang):
//   .env.<env>.local  >  .env.local  >  .env.<env>  >  .env
// Variabel yang sudah ada di process.env tidak ditimpa (environment OS menang).
function loadEnvFiles(env) {
  const candidates = [`.env.${env}.local`, '.env.local', `.env.${env}`, '.env'];
  for (const name of candidates) {
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || m[1].startsWith('#')) continue;
      if (process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

const NODE_ENV = process.env.NODE_ENV || 'development';
loadEnvFiles(NODE_ENV);

const env = process.env.NODE_ENV || 'development';
const toInt = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v !== undefined ? Number(v) : fallback);

export const config = Object.freeze({
  env,
  isProduction: env === 'production',
  appName: pkg.name,
  version: pkg.version,
  port: toInt(process.env.PORT, 3000),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // DATA_DIR relatif terhadap folder backend; di produksi diarahkan ke mount EFS
  dataDir: process.env.DATA_DIR
    ? path.resolve(ROOT, process.env.DATA_DIR)
    : path.resolve(ROOT, 'data'),
  logLevel: (process.env.LOG_LEVEL || (env === 'production' ? 'info' : 'debug')).toLowerCase(),
  // Batas ukuran body JSON (mis. "100kb") — dapat diatur per lingkungan
  bodyLimit: process.env.BODY_LIMIT || '100kb',
});

export default config;
