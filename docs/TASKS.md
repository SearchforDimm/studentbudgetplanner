# Tasks — Student Budget Planner (Web)

Format: `[ ] ID — tugas` · *acceptance criteria*. Ukuran: S (≤ ½ hari), M (1 hari), L (2 hari).

## Fase 0 — Fondasi
- [x] T0.1 (S) Init Next.js 15 + TS + pnpm, ESLint, Prettier · *`pnpm dev` jalan* — **Next.js 16 + npm; tanpa Prettier**
- [x] T0.2 (M) Tailwind v4 + design tokens dari Figma (warna, radius, font via `next/font`) · *halaman `/dev/tokens` menampilkan semua token*
- [x] T0.3 (S) Pasang shadcn/ui: Button, Tabs, Sheet, Switch, Input, Toast (Sonner), Dialog — **komponen ditulis di atas Radix, bukan shadcn CLI**
- [x] T0.4 (M) Komponen dasar dari Figma: `Button`, `Chip`, `NavBar`, `Card`, `AmountInput`, `formatRupiah` · *cocok dengan komponen di Figma*
- [x] T0.5 (S) Vitest + Playwright terpasang, 1 test contoh hijau
- [ ] T0.6 (S) Supabase project (lokal via CLI + cloud), env vars, deploy preview Vercel — **kode dan `.env.example` siap; project cloud dan Vercel butuh akunmu**

## Fase 1 — Auth & data
- [x] T1.1 (L) Migrasi SQL semua tabel di SPEC §4 + index · *`supabase db reset` sukses* — **dites di Postgres lokal (PGlite), belum di `supabase db reset`**
- [x] T1.2 (M) Policy RLS semua tabel + test dua user · *user B dapat 0 baris dari data user A*
- [x] T1.3 (S) Seed kategori default (8 kategori + ikon)
- [x] T1.4 (M) Halaman `/masuk` (frame 01): tab Masuk/Daftar, email + sandi, lihat/sembunyi sandi, error state
- [ ] T1.5 (S) Login Google via Supabase — **kode siap, belum dites; butuh Google OAuth + Supabase**
- [x] T1.6 (S) Middleware redirect: belum login → `/masuk`, belum onboarding → onboarding
- [x] T1.7 (S) Lupa kata sandi (email reset Supabase) — *belum ada desain, pakai pola halaman 01* — **mode lokal mencetak link reset di terminal; email asli butuh Supabase**

## Fase 2 — Engine runway
- [x] T2.1 (M) `computeRunway()` sesuai SPEC §5
- [x] T2.2 (M) Unit test skenario desain: saldo 600k, wajib 180k, 12 hari → 35k/hari; pola 50k/hari → 8 hari, habis 5 Nov, kurang 180k; pengguna baru → 12 dari 12, Aman
- [x] T2.3 (S) Test batas: hari uang masuk = hari ini, saldo < wajib, transaksi 23.59 WIB
- [x] T2.4 (S) `computeProjection()` untuk data chart (dua garis + titik habis)
- [x] T2.5 (S) `computeCategoryUsage()` + status badge (netral / 80% / Habis / tanggal jatuh tempo)

## Fase 3 — Onboarding (frame 02–06)
- [x] T3.1 (M) `OnboardingStepper` + layout (tombol kembali, progres "Langkah x dari 4"), state disimpan di `sessionStorage` supaya refresh aman
- [x] T3.2 (M) 02 Saldo: total besar + rincian opsional Tunai/Bank/E-wallet yang otomatis menjumlah
- [x] T3.3 (M) 03 Uang masuk: chip sumber (multi), date picker, jumlah, toggle rutin bulanan, info "Sisa 12 hari…"
- [x] T3.4 (M) 04 Kebutuhan wajib: chip tambah cepat (Laundry, Transport, Iuran, Kos, Pulsa), daftar item dengan jadwal, "Tambah kebutuhan lain", ringkasan "Wajib sampai 9 Nov"
- [x] T3.5 (M) 05 Jadwal akademik: event (UTS Ganjil) + estimasi biaya, chip UAS/Praktikum/Tugas kelompok/Kegiatan organisasi, "Lewati dulu"
- [x] T3.6 (M) 06 Hasil: kartu runway + "Cara kami menghitung", `completeOnboarding` action, "Ubah data" kembali ke langkah 1

## Fase 4 — Beranda + Catat (frame 07–10)
- [x] T4.1 (S) `AppShell` + NavBar 5 tab dengan tombol Catat menonjol
- [x] T4.2 (M) `RunwayCard` + `SegmentBar` + badge Aman/Kurang + baris Saldo/Wajib tersisa/Uang bebas
- [x] T4.3 (M) 07 Empty state: "Belum ada pengeluaran tercatat" + daftar "Coba juga"
- [x] T4.4 (M) `DailyLimitCard`: batas aman, sisa hari ini, progress bar, ringkasan "Terpakai Rp22.000 · makan siang, fotokopi"
- [x] T4.5 (M) `ProjectionChart` (Recharts) sesuai frame 08
- [x] T4.6 (M) `UpcomingList` "Akan datang" (Radar) dari `obligations`, warna per sumber (rutin/akademik/organisasi)
- [x] T4.7 (S) `SuggestionCard` "Biar cukup sampai 9 Nov" + "Terapkan batas Rp35.000"
- [x] T4.8 (L) 09 `TransactionSheet`: tab Pengeluaran/Pemasukan, nominal besar, chip Rp5rb/10rb/20rb/50rb, kategori, tanggal, catatan, preview "sisa hari ini Rp31.000 → Rp13.000", buka dari NavBar & tombol Beranda · *simpan < 10 dtk*
- [x] T4.9 (M) `createTransaction` action + revalidate Beranda
- [x] T4.10 (M) 10 `UndoToast` "Tersimpan · Kopi susu Rp13.000" + Batalkan (soft delete)
- [x] T4.11 (S) E2E: login → catat → angka Beranda berubah → batalkan → angka kembali

## Fase 5 — Riwayat (frame 12)
- [x] T5.1 (M) Daftar transaksi dikelompokkan per hari + total harian, pagination/infinite scroll
- [x] T5.2 (S) Pencarian teks + chip filter kategori (scroll horizontal) + tombol filter lanjutan
- [x] T5.3 (S) Kartu ringkasan: terpakai periode ini, rata-rata/hari, 7 hari terakhir
- [x] T5.4 (S) Edit/hapus transaksi dari detail (belum didesain → sheet yang sama dengan 09)

## Fase 6 — Rencana & peringatan (frame 11, 13)
- [x] T6.1 (M) Halaman Rencana: header periode, tab Anggaran / Agenda Biaya, kartu anggaran periode
- [x] T6.2 (M) `SplitCalculator` Hemat/Seimbang/Fleksibel + bar 3 warna + tombol Ubah
- [x] T6.3 (M) Daftar "Batas per kategori" dengan badge status (T2.5) + edit limit
- [x] T6.4 (S) Toggle peringatan 80% / 100% (`alert_settings`)
- [x] T6.5 (L) 11 `BudgetAlertSheet`: deteksi setelah simpan transaksi, sekali per ambang per periode, saran geser + action `moveBudget`
- [x] T6.6 (L) Adaptive Budget card + bar chart harian + "Pakai saran ini"
- [x] T6.7 (M) Tab Agenda Biaya (daftar obligations & event akademik) — *belum didesain*

## Fase 7 — Simulasi (PRD F11)
- [ ] T7.1 (M) Desain layar Simulasi di Figma: form, perbandingan sebelum/sesudah, 3 vonis · *gaya sama dengan frame 08* — **layar sudah jadi di kode; ekspor ke Figma tertahan kuota MCP paket Starter**
- [x] T7.2 (M) `simulatePurchase()` + unit test: beli Rp250rb dari kondisi desain (bebas 420rb, 12 hari) → batas 35rb → 14rb/hari, vonis `hati-hati`; beli Rp500rb → `belum-sekarang` + `saferDate` = 9 Nov
- [x] T7.3 (M) Halaman `/simulasi`: `SimulationForm` (hitung instan saat mengetik), `BeforeAfterCompare`, `VerdictBanner`
- [x] T7.4 (S) Sambungkan pintu masuk: tombol "Coba beli sesuatu?" (08), "Simulasi sebelum beli" (07), tab NavBar
- [x] T7.5 (S) Aksi "Catat sebagai pengeluaran" (buka sheet 09 terisi) & "Simpan ke rencana" (`saveSimulationAsPlan`)
- [x] T7.6 (S) E2E: simulasi → simpan ke rencana → muncul di radar "Akan datang"

## Fase 8 — Laporan (PRD F12)
- [ ] T8.1 (M) Desain layar Laporan di Figma: ringkasan, per kategori, grafik harian, insight — **layar sudah jadi di kode; ekspor ke Figma tertahan kuota MCP paket Starter**
- [x] T8.2 (M) RPC `report_summary`, `report_by_category`, `report_daily` (`security invoker`) + test RLS
- [x] T8.3 (S) `buildInsights()` + unit test (kategori terbesar, hari paling boros, perubahan vs periode lalu)
- [x] T8.4 (M) Halaman `/laporan`: `PeriodPicker`, `ReportSummaryCard`, `CategoryBreakdownChart`
- [x] T8.5 (M) `DailyVsLimitChart` (bar harian + garis batas aman, hari lewat batas diwarnai terakota) + `InsightList`
- [x] T8.6 (S) Empty state periode pertama (belum ada pembanding)

## Fase 9 — Polish & rilis
- [x] T9.1 (M) PWA: manifest, ikon, offline fallback
- [x] T9.2 (M) Loading skeleton & error state semua halaman
- [x] T9.3 (M) Audit aksesibilitas (axe), kontras, fokus, `aria-label` ikon
- [x] T9.4 (S) Layout desktop: kolom tengah max 480px + latar
- [x] T9.5 (M) E2E alur penuh: daftar → onboarding → catat → peringatan 80% → geser anggaran → simulasi → laporan
- [x] T9.6 (S) Analytics event untuk metrik PRD §4 (tanpa data nominal) — **tabel `app_events`**
- [ ] T9.7 (S) Rilis produksi + domain + redirect URL Google OAuth — **butuh akun dan persetujuanmu**

## Backlog (setelah MVP)
- [ ] B1 Profil & pengaturan lengkap (kategori kustom, tambah/hapus sumber uang) — **versi dasar `/profil` sudah ada**
- [ ] B2 Ringkasan akhir periode — **pindah periode lewat konfirmasi di Beranda sudah ada**
- [ ] B3 Notifikasi push peringatan anggaran
- [x] B4 Layout desktop khusus (frame Desktop 01–10), termasuk Tabungan, Bantuan, dan Stress Test
- [x] B6 Onboarding desktop dan 6 layar HP versi baru (Figma section "new")
- [x] B5 Ekspor laporan (PDF lewat cetak browser, CSV lewat `/ekspor`)
