// Logger sederhana (Twelve-Factor: Logs).
// Aplikasi tidak mengelola berkas log sendiri; setiap baris ditulis ke stdout
// sebagai JSON agar dapat ditangkap dan dirotasi oleh lingkungan (systemd, CloudWatch, dsb.).
import config from './config.js';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const ambang = LEVELS[config.logLevel] ?? LEVELS.info;

function tulis(level, pesan, data) {
  if (LEVELS[level] < ambang) return;
  const baris = {
    waktu: new Date().toISOString(),
    level,
    pesan,
    ...(data && Object.keys(data).length ? data : {}),
  };
  const out = level === 'error' || level === 'warn' ? console.error : console.log;
  out(JSON.stringify(baris));
}

export const logger = {
  debug: (pesan, data) => tulis('debug', pesan, data),
  info: (pesan, data) => tulis('info', pesan, data),
  warn: (pesan, data) => tulis('warn', pesan, data),
  error: (pesan, data) => tulis('error', pesan, data),
};

export default logger;
