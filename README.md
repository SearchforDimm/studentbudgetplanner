# Student Budget Planner

Web app untuk mahasiswa yang menjawab dua pertanyaan: **uangku cukup sampai kapan**, dan **berapa yang aman dibelanjakan hari ini**.

Coba di **[studentbudgetplanner.vercel.app](https://studentbudgetplanner.vercel.app)**. Bisa dibuka dari HP maupun laptop.

![Beranda di laptop: uang bertahan 8 dari 12 hari, batas aman Rp35.000 per hari](docs/gambar/beranda-desktop.png)

## Tujuan

Banyak mahasiswa hidup dari uang yang masuk sebulan sekali: kiriman orang tua, beasiswa, atau gaji part-time. Aplikasi pencatat keuangan biasanya menunjukkan uang yang sudah keluar. Student Budget Planner menghitung ke depan, supaya kamu tahu uangmu bakal kurang selagi masih sempat mengatur ulang.

Contoh hitungannya:

| | |
|---|---|
| Saldo sekarang | Rp600.000 |
| Kebutuhan wajib sebelum uang masuk (laundry, iuran, cetak tugas) | −Rp180.000 |
| **Uang bebas** | **Rp420.000** |
| Dibagi 12 hari sampai uang masuk | **Rp35.000 per hari** |

Kalau kenyataannya kamu belanja sekitar Rp50.000 per hari, app memberi tahu bahwa uangmu habis di hari ke-8, bukan hari ke-12.

## Yang bisa dilakukan

- **Beranda**: daya tahan uang, batas aman hari ini, dan biaya yang akan datang.
- **Catat**: pengeluaran dan pemasukan, dengan peringatan saat batas kategori terpakai 80% dan 100%.
- **Rencana**: pembagian anggaran per kategori, plus agenda biaya rutin, kuliah, dan organisasi.
- **Simulasi**: bandingkan beli sekarang, tunda, atau batal. Stress Test menguji kondisi darurat seperti kiriman telat.
- **Laporan**: pengeluaran per kategori, tren mingguan, dan pola kebiasaan. Bisa diekspor ke PDF atau CSV.
- **Tabungan**: dana darurat dan target tabungan yang terpisah dari saldo harian.

<p>
  <img src="docs/gambar/beranda-hp.png" width="32%" alt="Beranda di HP">
  <img src="docs/gambar/simulasi-hp.png" width="32%" alt="Simulasi sebelum membeli sepatu Rp250.000">
  <img src="docs/gambar/laporan-hp.png" width="32%" alt="Laporan pengeluaran per kategori">
</p>

## Cara pakai

### 1. Daftar dan isi data awal

Daftar dengan email atau akun Google, lalu jawab empat langkah singkat:

1. **Saldo sekarang**: uang tunai, rekening, dan e-wallet.
2. **Uang masuk berikutnya**: dari mana, berapa, dan tanggal berapa.
3. **Kebutuhan wajib**: kos, laundry, transport, dan sejenisnya.
4. **Jadwal akademik** (boleh dilewati): UTS, praktikum, atau kegiatan organisasi yang butuh biaya.

Setelah itu kamu langsung melihat daya tahan uangmu dan cara menghitungnya.

### 2. Catat setiap belanja

Ketuk **+ Catat** di HP atau **Catat pengeluaran** di laptop, isi nominal dan kategori, lalu simpan. Salah catat? Tekan **Batalkan** di notifikasi, atau ubah lewat Riwayat.

Prediksi memakai batas aman harian sampai catatanmu cukup untuk membaca pola, minimal 3 hari.

### 3. Cek batas hari ini

Lihat **Batas aman hari ini** di Beranda sebelum belanja. Batasnya dihitung ulang setiap hari, jadi kalau hari ini hemat, batas besok naik.

### 4. Simulasikan sebelum beli yang mahal

Buka **Simulasi**, isi harga barang, lalu bandingkan tiga pilihannya. Barang yang belum jadi dibeli bisa disimpan ke daftar **Nanti dulu**.

### 5. Masukkan biaya yang akan datang

Di **Rencana > Agenda Biaya**, tambahkan tagihan atau kegiatan. Biaya yang jatuh tempo sebelum uang masuk berikutnya langsung disisihkan dari uang bebas. Setelah dibayar, tekan **Bayar**.

### 6. Konfirmasi saat uang masuk

Pada tanggalnya, Beranda menanyakan apakah uangmu sudah masuk. Tekan **Sudah masuk** untuk memulai periode baru. Kalau tanggalnya berubah, ganti di **Akun > Uang masuk**.

Di HP, Akun dibuka lewat ikon profil di kanan atas; Tabungan dan Bantuan ada di dalamnya. Di laptop semuanya ada di menu samping.

## Data dan privasi

- Semua transaksi dicatat sendiri. App tidak tersambung ke rekening bank atau e-wallet.
- Data setiap akun dipisahkan di database dengan Row Level Security.
- Kamu bisa mengunduh transaksi atau menghapus akun beserta isinya di **Akun > Data & privasi**.
- Pengingat hanya muncul saat app dibuka. Belum ada notifikasi HP atau email.

---

## Untuk developer

Dibuat dengan Next.js 16, React 19, TypeScript, Tailwind CSS 4, dan Supabase (Postgres dan login). Dokumen produk dan teknis: [PRD](docs/PRD.md), [Plan](docs/PLAN.md), [Spec](docs/SPEC.md), [Tasks](docs/TASKS.md).

### Jalankan di komputer sendiri

Butuh Node.js 22+. Tidak perlu Docker atau akun apa pun; data disimpan di `.data/`.

```powershell
npm install
npm run dev
```

Buka http://localhost:3000, lalu daftar dengan email apa saja.

**Data contoh sesuai desain (28 Okt 2026).** Matikan server dulu karena database lokal hanya bisa dibuka satu proses.

```powershell
npm run seed:demo
$env:FAKE_TODAY = "2026-10-28"; npm run dev
```

Masuk dengan `raka@mahasiswa.test` / `demo-lokal-123`. Akun ini hanya ada di komputermu. Untuk kembali ke tanggal asli: `Remove-Item Env:FAKE_TODAY`.

### Tes

| Perintah | Isi |
|---|---|
| `npm run typecheck`, `npm run lint` | Tipe dan gaya kode |
| `npm test` | Hitungan, RLS, dan alur data di Postgres |
| `npm run build`, lalu `npm run e2e` | Alur penuh dan aksesibilitas di Chrome yang terpasang |

### Rilis (Supabase + Vercel)

1. Buat project Supabase, lalu `npx supabase link` dan `npx supabase db push`. `supabase/local/` jangan ikut dijalankan; itu tiruan Supabase untuk mode lokal. Setiap ada file baru di `supabase/migrations/`, jalankan `npx supabase db push` lagi **sebelum** deploy kodenya.
2. Di Supabase > Authentication, aktifkan Google, isi Site URL, dan tambahkan `https://DOMAIN/auth/callback` ke Redirect URLs.
3. Di Vercel, isi empat variabel pertama dari `.env.example`. `DATABASE_URL` memakai **Transaction pooler**.
4. Supaya layar login Google menampilkan domain web (bukan `*.supabase.co`), tambahkan `https://DOMAIN/auth/google` ke **Authorized redirect URIs** di Google Cloud, lalu isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di Vercel. Provider Google di Supabase tetap menyala dengan Client ID yang sama.
5. Deploy, lalu coba daftar, login Google, dan reset sandi.

### Struktur

- `src/lib/runway/`: semua hitungan, fungsi murni dengan tes angka dari desain
- `src/lib/mutations.ts`, `data.ts`: tulis dan baca database
- `src/app/actions.ts`: Server Actions (validasi, sesi, transaksi)
- `supabase/migrations/`: skema, RLS, fungsi laporan
