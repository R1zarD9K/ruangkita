# Infrastruktur EC2 — Tugas 11

Berkas di folder ini mendukung jawaban **Tugas 11 nomor 3** (EC2 Linux + script bash) dan **nomor 6** (destroy resource).

## Spesifikasi instance (studi kasus)

| Komponen | Nilai | Alasan |
|---|---|---|
| AMI | Debian 13 (trixie) 64-bit (x86) — atau Debian 12 (bookworm) bila belum tersedia | Ringan, tanpa systemd bloat berlebih, paket `apt` lengkap |
| Instance type | `t3.micro` — 2 vCPU (burstable), 1 GiB RAM | Masuk Free Plan; cukup untuk Nginx + Node.js + data JSON |
| Storage | 8 GiB `gp3` (root volume) | Debian ±2 GB + Node.js/Nginx < 1 GB + log; jauh di bawah batas 30 GB Free Tier |
| Region / AZ | Asia Pacific (Jakarta) `ap-southeast-3` / `ap-southeast-3a` | Terdekat dengan pengguna (latency rendah) |
| Key pair | `ruangkita-key` (`.pem`) | Akses SSH |
| Security group | `ruangkita-ec2-sg`: port 22 (SSH, IP sendiri), 80 (HTTP), 3000 (API, untuk uji) | Hanya port yang dibutuhkan |
| Elastic IP | 1 alamat (opsional) | IP tetap agar mudah diakses & dihitung di analisis biaya |

## Langkah pembuatan di AWS Console

1. Buka **EC2 → Launch instance**.
2. **Name:** `ruangkita-ec2`; **AMI:** Debian 13 (trixie) 64-bit (x86); **Instance type:** `t3.micro`.
3. **Key pair:** buat `ruangkita-key` (RSA, `.pem`) lalu simpan.
4. **Network settings:** VPC & subnet default (publik), *Auto-assign public IP: Enable*; buat security group `ruangkita-ec2-sg` dengan aturan:
   - SSH (22) — sumber *My IP*
   - HTTP (80) — sumber `0.0.0.0/0`
   - Custom TCP 3000 — sumber `0.0.0.0/0` (untuk uji API)
5. **Configure storage:** 8 GiB, tipe `gp3`.
6. Klik **Launch instance**, tunggu status *Running*, lalu buka **Instance summary** dan catat *Public IPv4 address*.
7. Hubungkan: `ssh -i ruangkita-key.pem debian@<IP-publik>`.
8. Salin script: `scp -i ruangkita-key.pem infra/ec2-setup.sh debian@<IP-publik>:~/`, lalu di EC2 jalankan:

```bash
chmod +x ec2-setup.sh && ./ec2-setup.sh
```

9. Buka `http://<IP-publik>/` di browser → halaman **Hello from RuangKita on EC2** dengan hostname instance.

## Destroy (nomor 6)

Urutan penghapusan agar tidak ada resource tertinggal:

1. **EC2 → Instances** → pilih `ruangkita-ec2` → *Instance state → Terminate instance*.
2. Tunggu sampai status **Terminated** (dan *Volume* EBS ikut terhapus karena *Delete on termination: Yes*).
3. **Elastic IPs** (bila dibuat) → *Release Elastic IP address*.
4. **Security groups** → hapus `ruangkita-ec2-sg` (setelah tidak dipakai).
5. **Key pairs** → hapus `ruangkita-key` (opsional).
6. Periksa **EC2 → Volumes, Snapshots, Elastic IPs** kosong; **Billing → Cost Explorer** tidak ada biaya berjalan.
7. Ambil screenshot bukti: daftar instance kosong/terminated, volume kosong, Elastic IP kosong.
