# Student Budget Planner

Web app untuk mahasiswa: uangmu cukup sampai kapan, dan berapa batas aman belanja hari ini. Dokumen produk ada di `docs/`.

## Jalankan di komputer sendiri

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

Masuk dengan `raka@mahasiswa.test` / `demo-lokal-123`. Untuk kembali ke tanggal asli: `Remove-Item Env:FAKE_TODAY`.

## Cek

| Perintah | Isi |
|---|---|
| `npm run typecheck`, `npm run lint` | Tipe dan gaya kode |
| `npm test` | Hitungan, RLS, dan alur data di Postgres |
| `npm run build`, lalu `npm run e2e` | Alur penuh dan aksesibilitas di Chrome yang terpasang |

## Rilis (Supabase + Vercel)

1. Buat project Supabase, lalu `npx supabase link` dan `npx supabase db push`. `supabase/local/` jangan ikut dijalankan; itu tiruan Supabase untuk mode lokal. Setiap ada file baru di `supabase/migrations/`, jalankan `npx supabase db push` lagi **sebelum** deploy kodenya.
2. Di Supabase > Authentication, aktifkan Google, isi Site URL, dan tambahkan `https://DOMAIN/auth/callback` ke Redirect URLs.
3. Di Vercel, isi empat variabel pertama dari `.env.example`. `DATABASE_URL` memakai **Transaction pooler**.
4. Supaya layar login Google menampilkan domain web (bukan `*.supabase.co`), tambahkan `https://DOMAIN/auth/google` ke **Authorized redirect URIs** di Google Cloud, lalu isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di Vercel. Provider Google di Supabase tetap menyala dengan Client ID yang sama.
5. Deploy, lalu coba daftar, login Google, dan reset sandi. Tiga alur ini belum pernah dites dengan Supabase asli.

## Struktur

- `src/lib/runway/`: semua hitungan, fungsi murni dengan tes angka dari desain
- `src/lib/mutations.ts`, `data.ts`: tulis dan baca database
- `src/app/actions.ts`: Server Actions (validasi, sesi, transaksi)
- `supabase/migrations/`: skema, RLS, fungsi laporan
