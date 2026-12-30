#!/usr/bin/env bash
# ============================================================
# ec2-setup.sh — Script bash sederhana untuk EC2 Debian (t3.micro)
# Tugas 11 nomor 3 — Komputasi Awan dan Terdistribusi
#
# Fungsi:
#   1) Update paket sistem
#   2) Instal Nginx (web server) + Node.js 22 LTS
#   3) Deploy halaman uji "RuangKita on EC2" berisi hostname instance
#   4) Menampilkan informasi sistem (hostname, OS, CPU, RAM, disk, IP, uptime)
#
# Cara pakai (di dalam EC2):
#   chmod +x ec2-setup.sh && ./ec2-setup.sh
# ============================================================
set -euo pipefail

echo "== [1/4] Update paket =="
sudo apt-get update -y

echo "== [2/4] Instal Nginx, Node.js 22 LTS, dan utilitas =="
sudo apt-get install -y nginx curl ca-certificates gnupg
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo systemctl enable --now nginx
NGINX_VERSION="$(/usr/sbin/nginx -v 2>&1)"

echo "== [3/4] Deploy halaman uji RuangKita =="
HOST="$(hostname -f)"
sudo tee /var/www/html/index.html > /dev/null <<EOF
<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>RuangKita on EC2</title></head>
<body style="font-family:Segoe UI,Arial,sans-serif;padding:40px;color:#0f172a">
  <h1 style="color:#1e3a5f">Hello from RuangKita on EC2</h1>
  <p>Instance: <b>${HOST}</b></p>
  <p>Node.js: $(node -v) &middot; Nginx: ${NGINX_VERSION#nginx version: }</p>
  <p>Halaman ini dihasilkan oleh script bash <code>ec2-setup.sh</code>.</p>
</body>
</html>
EOF

echo "== [4/4] Info sistem =="
echo "Hostname : ${HOST}"
echo "OS       : $(. /etc/os-release && echo "$PRETTY_NAME")"
echo "Kernel   : $(uname -r)"
echo "CPU      : $(nproc) vCPU ($(lscpu | awk -F: '/Model name/{gsub(/^ +/,"",$2); print $2; exit}'))"
echo "RAM      : $(free -h | awk '/Mem:/{print $2 " total, " $7 " tersedia"}')"
echo "Disk /   : $(df -h / | awk 'NR==2{print $2 " total, " $4 " bebas (" $5 " terpakai)"}')"
echo "IP publik: $(curl -s --max-time 3 http://checkip.amazonaws.com || echo '-')"
echo "Uptime   : $(uptime -p)"
echo ""
echo "Selesai. Buka http://<IP-publik-instance>/ dari browser untuk melihat halaman uji."
