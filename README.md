# EcoCycle — Bank Sampah Digital

Aplikasi web bank sampah berbasis HTML, CSS, JavaScript (ES Module), dan Supabase. Dirancang sederhana agar mudah dipahami siapa saja, responsif di ponsel maupun komputer, dan sudah mendukung **penjemputan otomatis** saat nasabah mengajukan setoran sampah.

## 3 Peran Pengguna
1. **Nasabah** — Menyetor sampah (dengan estimasi nilai otomatis), penjemputan langsung terjadwal otomatis, memantau saldo tabungan, menarik saldo, melihat daftar harga, dan mengirim pengaduan.
2. **Pengepul** — Memantau jadwal jemput & transaksi pembelian sampah, serta status pembayaran.
3. **Admin** — Mengelola seluruh pengguna (Admin, Nasabah, Pengepul), setoran, penjemputan, harga sampah, gudang, penjualan, pengaduan, catatan aktivitas, dan ekspor laporan CSV/PDF.

> **Catatan keamanan:** Database sudah terpasang di proyek Supabase `ecocycle` dan `js/config.js` sudah terisi. Jangan jalankan `supabase/migrations/001_init.sql` maupun `supabase/test.py` karena keduanya skema lama.

## Cara Menjalankan Lokal
```bash
npx serve .
```
Atau gunakan ekstensi Live Server di VS Code.

## Cara Publish (Gratis & Cepat)
- **GitHub Pages:** Masuk ke *Settings → Pages* di repositori GitHub Anda, pilih branch `main` dan folder `/ (root)`, lalu klik *Save*.
- **Netlify / Vercel:** Hubungkan repositori `ReyAdam/ecocycle-project` tanpa build command (output directory: `.`).
- **Wajib di Supabase:** Setelah situs tayang (HTTPS), buka **Supabase Dashboard → Authentication → URL Configuration** dan tambahkan URL situs Anda ke **Site URL** serta **Redirect URLs**.

## Membuat 3 Akun Pengguna
- **Nasabah** bisa mendaftar sendiri langsung dari halaman **Daftar**.
- **Admin** dan **Pengepul** dibuat melalui menu **Pengguna** di akun Admin (Edge Function `admin-users`).
