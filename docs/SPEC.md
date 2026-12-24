# Spec Teknis — Student Budget Planner (Web)

> **Status 24 Des 2026:** MVP dan versi desktop (frame Desktop 01–10) sudah dibangun. Bagian 0 mencatat keputusan yang berbeda dari rencana awal; kalau ada yang bertentangan dengan bagian lain, bagian 0 yang berlaku.

## 0. Keputusan saat implementasi

**Teknologi**
- Next.js 16 dan npm. Tab, sheet, dan switch ditulis langsung di atas Radix, tanpa shadcn CLI. react-hook-form, date-fns, TanStack Query, dan serwist tidak dipakai karena fungsi bawaan sudah cukup.
- Semua query adalah SQL di server lewat `asUser()`, dengan role `authenticated` dan klaim JWT, jadi RLS tetap berlaku. Satu transaksi DB per aksi.
- Tanpa `DATABASE_URL`, app memakai Postgres lokal (PGlite, folder `.data/`) dan login lokal dengan migrasi yang sama. Mode ini menolak jalan di produksi.
- Skema final ada di `supabase/migrations/`. Kategori memakai slug tetap; saldo punya jenis tambahan `total`.
- Service worker hanya menyimpan halaman offline. Data keuangan tidak pernah masuk cache.

**Hitungan**
- `safeDailyLimit` dihitung dari uang bebas di **awal hari** (`saldo − wajib + belanja hari ini`), dibulatkan ke bawah Rp100, supaya batas tidak menyusut setiap kali mencatat.
- Kebutuhan wajib yang disisihkan adalah yang jatuh tempo **sebelum** tanggal uang masuk. Yang jatuh tempo tepat di hari itu dibayar dari uang baru.
- Pola belanja = rata-rata 7 hari penuh terakhir tanpa hari ini, dibulatkan ke ribuan. Butuh minimal 3 hari; rata-rata nol dianggap belum ada pola.
- Pembayaran kebutuhan wajib tidak dihitung sebagai belanja harian.
- Periode pertama mulai di hari onboarding dengan anggaran = saldo saat itu. Periode berikutnya mulai saat pengguna mengonfirmasi uang masuk di Beranda.
- Daya tahan mengikuti uang masuk terdekat; periode anggaran mengikuti sumber terbesar.
- Preset (kebutuhan/keinginan/tabungan): Hemat 70/10/20, Seimbang 70/13,33/16,67, Fleksibel 65/25/10.
- Saran geser memilih kategori paling longgar yang tidak punya tagihan, jadi di skenario frame 11 donornya bisa berbeda dari gambar.
- Laporan: periode berjalan dibandingkan dengan batas aman hari ini; periode lama dengan jatah rata-rata dari anggarannya, karena batas per hari tidak disimpan.

**Desktop dan fitur baru (24 Des 2026)**
- Menu samping mulai 1024px, grid beberapa kolom mulai 1280px. Di bawah 1024px tetap kolom mobile 480px. Satu DOM untuk keduanya sebisa mungkin; `data-wide` di layout melepas batas 480px.
- Simulasi What-If membandingkan beli sekarang, tunda (uang masuk + 7 hari), dan batal, lewat `compareOptions()`. Ini menggantikan `simulatePurchase()` dan tiga vonis lama. Batas turun kurang dari 10% = aman, lebih dari 40% = berisiko.
- Stress Test (`/simulasi?mode=darurat`) ikut menghitung biaya wajib yang jatuh di hari-hari keterlambatan.
- Tabungan disimpan sebagai pindahan (`savings_moves`), jadi saldo = saldo awal + transaksi − pindahan. `from_balance = false` untuk uang yang memang sudah terpisah sebelum dicatat. Menghapus target mengembalikan isinya ke saldo.
- "Minggu ini" dihitung per 7 hari dari awal periode, bukan dari Senin. "3 bulan" = tiga periode anggaran terakhir.
- Pengingat hanya muncul di Beranda saat app dibuka. Belum ada push atau email.
- Foto profil dikecilkan di browser ke JPEG 128px dan disimpan di tabel `profiles`, jadi tidak perlu bucket Storage.
- Masukan pengguna masuk ke tabel `feedback`; dibaca dari dashboard Supabase.
- Onboarding desktop (Figma section "new"): panel kiri menghitung ringkasan sementara dari jawaban yang belum disimpan. "Simpan & lanjut nanti" menyimpan jawaban di `localStorage` perangkat itu lalu keluar; belum ikut ke perangkat lain. Terhapus setelah "Mulai pakai".
- Sumber uang keempat `other` ("Sumber lain") butuh migrasi `20261225000001_other_source.sql`.
- Versi HP baru untuk Agenda, Stress Test, Laporan, Tabungan, Akun, dan Bantuan memakai komponen yang sama dengan desktop. Tombol yang tidak ada di gambar (Bayar, Ubah/Ambil/Tambah dana, Ganti foto, Samakan saldo) tetap ada. Grafik belanja per hari di Laporan HP diganti tren mingguan.
- Tidak dibuat dari desain: "[email kelompok]" di Bantuan (alamatnya belum ada), centang "Ingat saya" dan baris syarat & privasi (dokumennya belum ada).

## 1. Tech stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | SSR untuk Beranda yang cepat, Server Actions untuk mutasi, satu repo frontend+backend |
| Styling | **Tailwind CSS v4** + **shadcn/ui** (Radix) | Token desain gampang dipetakan; Sheet, Tabs, Switch, Toast, Dialog sudah ada dan aksesibel |
| Backend & DB | **Supabase** (Postgres, Auth email + Google, RLS) | Auth Google siap pakai, RLS untuk privasi data keuangan |
| Validasi & form | **Zod** + **react-hook-form** | Satu skema untuk validasi client & server |
| Data fetching | Server Components + Server Actions; **TanStack Query** hanya kalau perlu optimistic update | Minim boilerplate |
| Chart | **Recharts** (proyeksi garis, bar adaptive) | Cukup untuk 2 chart sederhana |
| Tanggal | **date-fns** + `date-fns-tz` (Asia/Jakarta) | Ringan, locale `id` |
| Ikon | **lucide-react** | Gaya ikon di desain cocok dengan Lucide |
| Font | Cek di Figma (terlihat seperti *Plus Jakarta Sans*), muat via `next/font` | |
| Testing | **Vitest** (engine hitung), **Playwright** (alur E2E) | Engine runway wajib punya unit test |
| PWA | `@serwist/next` + manifest | Bisa di-install ke home screen |
| Deploy | **Vercel** + Supabase Cloud | Gratis untuk skala awal |

Alternatif lebih ringan kalau tidak butuh SSR: Vite + React + React Router + Supabase. Rekomendasi tetap Next.js karena kamu sudah pakai Next.js + Supabase di proyek lain.

## 2. Design tokens (perkiraan dari screenshot, cocokkan dengan Figma)

```css
--bg:            #F2EFE6;  /* krem latar */
--surface:       #FBFAF6;  /* kartu */
--primary:       #2F4F3E;  /* hijau tua: kartu runway, tombol utama */
--primary-soft:  #DCE5DB;  /* chip/aksen hijau muda */
--warning:       #C9973F;  /* oker: 80% */
--danger:        #C0573E;  /* terakota: 100% / defisit */
--danger-soft:   #F6DCD3;  /* badge "Kurang Rp180.000" */
--text:          #1F2A24;
--text-muted:    #6B7268;
--radius-card:   16px;  --radius-btn: 12px;  --radius-chip: 999px;
```

Komponen di Figma: `Chip`, `Button`, `NavBar`. Petakan ke komponen React dengan nama sama.

## 3. Rute

| Rute | Frame | Catatan |
|---|---|---|
| `/masuk` | 01 | Tab Masuk / Daftar |
| `/onboarding/saldo` | 02 | Langkah 1/4 |
| `/onboarding/uang-masuk` | 03 | Langkah 2/4 |
| `/onboarding/kebutuhan` | 04 | Langkah 3/4 |
| `/onboarding/akademik` | 05 | Langkah 4/4, bisa dilewati |
| `/onboarding/hasil` | 06 | |
| `/` (Beranda) | 07 / 08 | Empty state kalau belum ada transaksi |
| `?catat=1` (sheet di atas layar mana pun) | 09, 10 | Bottom sheet + toast |
| `/riwayat` | 12 | |
| `/rencana` | 13 | Tab Anggaran / Agenda Biaya |
| `/simulasi` | — | MVP, desain menyusul (PRD F11). Bisa dibuka dengan `?harga=` dari Beranda |
| `/laporan` | — | MVP, desain menyusul (PRD F12). `?periode=<id>` |

Middleware: belum login → `/masuk`; login tapi onboarding belum selesai → langkah onboarding terakhir.

## 4. Model data (Postgres)

Semua nominal disimpan sebagai **`bigint` rupiah** (tanpa desimal). Semua tabel punya `user_id uuid references auth.users` dan policy RLS `user_id = auth.uid()`.

```sql
profiles        (id uuid pk = auth.uid, display_name text, onboarded_at timestamptz, timezone text default 'Asia/Jakarta')

accounts        (id, user_id, kind text check (kind in ('cash','bank','ewallet')), name, opening_balance bigint)
-- Saldo total = sum(opening_balance) + sum(pemasukan) - sum(pengeluaran)

income_sources  (id, user_id, kind text check (kind in ('parents','scholarship','parttime','other')),
                 amount bigint, next_date date, recurring boolean, recurrence_day smallint)

categories      (id, user_id null = default, slug, name, icon, kind text check (kind in ('need','want','saving')))
-- Default: makan-minum, jajan-ngopi, kebutuhan-pribadi, transport, fotokopi-cetak, laundry, iuran-organisasi, lainnya

obligations     (id, user_id, name, category_id, amount bigint, due_date date,
                 recurrence text check (recurrence in ('once','weekly','monthly')),
                 source text check (source in ('routine','academic','organization','planned')),
                 paid_tx_id uuid null)
-- "Kebutuhan wajib" (04) dan "biaya akademik" (05) masuk ke sini

academic_events (id, user_id, name, start_date, end_date, tag text)   -- UTS Ganjil, UAS, Praktikum
-- obligations.academic_event_id menunjuk ke sini (Cetak tugas & makalah → UTS Ganjil)

periods         (id, user_id, start_date, end_date, budget_total bigint,
                 split_preset text check (split_preset in ('hemat','seimbang','fleksibel')),
                 daily_limit_override bigint null)

category_budgets(id, period_id, category_id, limit_amount bigint)

transactions    (id, user_id, type text check (type in ('expense','income')), amount bigint check (amount > 0),
                 category_id, account_id null, occurred_at timestamptz, note text,
                 deleted_at timestamptz null)       -- soft delete supaya "Batalkan" bisa dipulihkan

alert_settings  (user_id pk, warn_80 boolean default true, warn_100 boolean default true)
alert_events    (id, user_id, category_budget_id, threshold smallint, shown_at, dismissed_at)
```

Index: `transactions (user_id, occurred_at desc) where deleted_at is null`, `obligations (user_id, due_date)`.

## 5. Engine perhitungan (`lib/runway/`)

Pure function TypeScript tanpa I/O, dipakai di server dan client (untuk preview di sheet). **Wajib ada unit test dengan angka dari desain.**

```ts
type RunwayInput = {
  today: Date;                 // tanggal lokal Asia/Jakarta
  balance: number;             // saldo total sekarang
  nextIncomeDate: Date;
  obligations: { amount: number; dueDate: Date; paid: boolean }[];
  recentDailySpend: number[];  // pengeluaran non-wajib per hari, 7 hari terakhir
  spentToday: number;
};

type RunwayResult = {
  daysToIncome: number;        // 12
  reservedObligations: number; // 180_000 (belum dibayar, jatuh tempo < nextIncomeDate)
  freeMoney: number;           // 420_000 = balance - reserved
  safeDailyLimit: number;      // 35_000 = floor(freeMoney / daysToIncome)
  remainingToday: number;      // 13_000 = safeDailyLimit - spentToday (min 0)
  avgDailySpend: number;       // 50_000
  runwayDays: number;          // 8 = floor(freeMoney / avgDailySpend), maks daysToIncome
  runOutDate: Date | null;     // 5 Nov
  shortfall: number;           // 180_000 = max(0, avgDailySpend*daysToIncome - freeMoney)
  status: 'aman' | 'kurang';
};
```

Aturan:
- `daysToIncome` dihitung inklusif hari ini sampai H-1 uang masuk (28 Okt → 9 Nov = 12).
- Pengguna baru (belum ada riwayat): `avgDailySpend = safeDailyLimit`, jadi runway = daysToIncome, status **Aman** (frame 07: "12 dari 12 hari").
- Bar segmen di kartu: `daysToIncome` segmen; `runwayDays` pertama hijau muda, sisanya terakota.
- **Proyeksi uang bebas** (08): dua garis dari `freeMoney` hari ini → pola sekarang (`avgDailySpend`) vs sesuai batas (`safeDailyLimit`), sumbu x sampai `nextIncomeDate`, area merah di bawah Rp0.
- **Preview di sheet** (09): "sisa hari ini Rp31.000 → Rp13.000" = `remainingToday` sebelum dan sesudah nominal.

### Anggaran per kategori (13)
- Preset pembagian (Kebutuhan / Keinginan / Tabungan & dana darurat). Desain "Seimbang" = 70 / 13 / 17 dari Rp1.500.000. Tentukan angka Hemat & Fleksibel (usulan: Hemat 70/10/20, Fleksibel 65/25/10).
- Persentase kategori = terpakai / limit. Badge: < 80% netral, ≥ 80% oker, ≥ 100% "Habis" terakota, belum ada transaksi tapi ada tagihan → tanggal jatuh tempo ("1 Nov").

### Peringatan (11)
- Dicek setelah transaksi disimpan. Kalau kategori menembus 80% / 100% untuk pertama kali di periode itu dan toggle-nya aktif, tampilkan bottom sheet sekali (`alert_events`).
- **Saran geser anggaran:** cari kategori lain dengan pemakaian terendah (< 80%) dan sisa terbesar; usulkan nominal = min(sisa kategori donor × 50%, kekurangan untuk kembali ke < 80%), dibulatkan ke Rp5.000. "Geser anggaran" = update dua `category_budgets` dalam satu transaksi DB.

### Adaptive Budget (13)
- Dari 4 minggu terakhir, bandingkan rata-rata pengeluaran makan di hari kuliah penuh vs hari ringan (hari kuliah penuh diambil dari setelan jadwal; default Sen–Kam).
- Sebar `freeMoney` dengan bobot rasio tersebut, totalnya tetap sama (6×42.000 + 6×28.000 = 420.000).
- Hanya muncul kalau data ≥ 14 hari dan selisih ≥ 20%.

### Simulasi sebelum beli (F11)
Tidak menulis ke DB. Jalankan `computeRunway()` dua kali: kondisi sekarang dan kondisi dengan pembelian hipotetis.

```ts
type SimulationInput = RunwayInput & {
  price: number; categoryId: string; date: Date; // date > today = beli nanti
  categoryUsage: { limit: number; spent: number };
};
type SimulationResult = {
  before: RunwayResult; after: RunwayResult;
  categoryPctBefore: number; categoryPctAfter: number;
  verdict: 'aman' | 'hati-hati' | 'belum-sekarang';
  saferDate: Date | null;   // tanggal paling awal yang membuat verdict 'aman', biasanya hari uang masuk
};
```
- `after.freeMoney = before.freeMoney - price`; `after.safeDailyLimit` dihitung ulang.
- Vonis: `belum-sekarang` kalau `after.freeMoney < 0` atau `after.status = 'kurang'` padahal `before` aman; `hati-hati` kalau limit harian turun > 10% atau kategori ≥ 80%; selain itu `aman`.
- Dihitung di client (instan saat mengetik), data input diambil sekali dari server.

### Laporan (F12)
Query agregat di Postgres lewat view/RPC supaya tidak menarik semua transaksi ke client:

```sql
-- report_summary(period_id) → total_in, total_out, avg_daily, safe_daily_limit, days_over_limit
-- report_by_category(period_id) → category_id, spent, limit_amount, pct
-- report_daily(period_id) → day, spent   (untuk grafik harian vs batas aman)
```
- Fungsi RPC `security invoker` supaya RLS tetap berlaku.
- `buildInsights(current, previous)` (pure TS, dites) → maks 3 kalimat: kategori terbesar, hari paling boros, perubahan total vs periode lalu (%).
- Periode lalu = `periods` sebelumnya milik user; kalau belum ada, insight perbandingan disembunyikan.

## 6. Mutasi (Server Actions)

| Action | Input (Zod) | Efek |
|---|---|---|
| `completeOnboarding` | saldo per akun, sumber uang, kebutuhan wajib, event akademik | Insert semua + buat `period` pertama, set `onboarded_at` |
| `createTransaction` | type, amount, categoryId, occurredAt, note | Insert, cek peringatan, `revalidatePath('/')`, return id + ringkasan untuk toast |
| `undoTransaction` | id | Set `deleted_at` (hanya ≤ 10 dtk setelah dibuat atau milik user) |
| `updateCategoryBudget` / `moveBudget` | from, to, amount | Satu transaksi DB |
| `applySuggestedDailyLimit` | amount | Set `periods.daily_limit_override` |
| `applyAdaptiveBudget` | — | Simpan batas harian per hari |
| `saveSimulationAsPlan` | name, price, categoryId, date | Insert `obligations` (source `'planned'`) supaya muncul di Agenda Biaya & radar Beranda |

## 7. Komponen utama

`AppShell` (NavBar bawah dengan tombol Catat di tengah), `RunwayCard`, `SegmentBar`, `DailyLimitCard`, `ProjectionChart`, `UpcomingList` (badge Radar), `SuggestionCard`, `TransactionSheet`, `AmountInput` (format Rupiah saat mengetik), `QuickAmountChips`, `CategoryChips`, `UndoToast`, `BudgetAlertSheet`, `CategoryBudgetRow`, `SplitCalculator`, `AdaptiveBudgetCard`, `OnboardingStepper`, `EmptyState`, `SimulationForm`, `BeforeAfterCompare`, `VerdictBanner`, `ReportSummaryCard`, `CategoryBreakdownChart`, `DailyVsLimitChart`, `InsightList`, `PeriodPicker`.

## 8. Format & lokal

- `formatRupiah(600000)` → `Rp600.000`; negatif → `−Rp180.000`; singkat untuk chart → `Rp420rb`.
- `Intl.NumberFormat('id-ID')` + `date-fns/locale/id`.
- Semua "hari ini" dihitung di zona Asia/Jakarta (jangan pakai tanggal server UTC).

## 9. Keamanan

- RLS aktif di semua tabel, test policy dengan dua user.
- Server Actions selalu ambil `user_id` dari sesi, tidak pernah dari input.
- Google OAuth via Supabase; redirect URL dibatasi ke domain produksi + localhost.
