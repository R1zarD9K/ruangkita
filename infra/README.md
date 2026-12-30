# Infrastruktur EC2 — Tugas 11

Berkas di folder ini mendukung jawaban **Tugas 11 nomor 3** (EC2 Linux + script bash) dan **nomor 6** (destroy resource).

## Spesifikasi instance (studi kasus)

| Komponen | Nilai | Alasan |
|---|---|---|
| AMI | Debian 13 (trixie) 64-bit (x86) | Paket `apt` untuk web server |
| Instance type | `t3.micro` — 2 vCPU (burstable), 1 GiB RAM | Masuk Free Plan; cukup untuk Nginx + Node.js + data JSON |
| Storage | 8 GiB `gp3` (root volume) | Sistem, log, dan paket untuk pengujian singkat |
| Region / AZ | Asia Pacific (Jakarta) `ap-southeast-3` / `ap-southeast-3a` | Terdekat dengan pengguna (latency rendah) |
| Key pair | `ruangkita-key` (`.pem`) | Akses SSH |
| Security group | TCP 22 dari IP penguji saja (rekomendasi) | HTTP melalui terowongan SSH |
| IPv4 | Otomatis | Alamat sementara selama praktik |

## Langkah pembuatan di AWS Console

1. Buka **EC2 → Launch instance**.
2. **Name:** `ruangkita-ec2`; **AMI:** Debian 13 (trixie) 64-bit (x86); **Instance type:** `t3.micro`.
3. **Key pair:** pilih kunci yang dimiliki. Simpan `.pem` di luar repositori.
4. **Network settings:** VPC & subnet publik, *Auto-assign public IP: Enable*. Batasi SSH (22) ke *My IP*. Port 80 dan 3000 tidak perlu dibuka ke internet.
5. **Configure storage:** 8 GiB, tipe `gp3`.
6. Klik **Launch instance**, tunggu status *Running*, lalu buka **Instance summary** dan catat *Public IPv4 address*.
7. Dari direktori proyek, salin skrip: `scp -i /path/ruangkita-key.pem infra/ec2-setup.sh admin@<IP-publik>:~/` (sesuaikan lokasi kunci dan IP). Cocokkan sidik jari host dengan log sistem EC2.
8. Hubungkan: `ssh -i /path/ruangkita-key.pem -L 127.0.0.1:18111:127.0.0.1:80 admin@<IP-publik>`, lalu di EC2 jalankan:

```bash
chmod +x ec2-setup.sh && ./ec2-setup.sh
```

9. Selama sesi SSH aktif, buka `http://127.0.0.1:18111/` di browser lokal. Halaman **Hello from RuangKita on EC2** menampilkan hostname dan versi perangkat lunak. Ini menguji Nginx, bukan deployment aplikasi penuh.

## Destroy (nomor 6)

Urutan penghapusan agar tidak ada resource tertinggal:

1. **EC2 → Instances** → pilih `ruangkita-ec2` → *Instance state → Terminate instance*.
2. Tunggu sampai status **Terminated** (dan *Volume* EBS ikut terhapus karena *Delete on termination: Yes*).
3. **Elastic IPs** (bila dibuat) → *Release Elastic IP address*.
4. **Security groups** → hapus grup khusus pengujian setelah tidak digunakan.
5. Pertahankan kunci dan resource milik pengguna yang sudah ada.
6. Periksa **EC2 → Volumes, Snapshots, Elastic IPs** untuk memastikan tidak ada sisa praktik. Data biaya di Billing dapat tertunda.
7. Ambil screenshot bukti: daftar instance kosong/terminated, volume kosong, Elastic IP kosong.
