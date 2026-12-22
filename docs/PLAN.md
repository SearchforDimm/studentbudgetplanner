# Plan — Student Budget Planner (Web)

Estimasi untuk 1 developer full-stack. Tiap fase diakhiri sesuatu yang bisa didemokan.

| Fase | Isi | Hasil yang bisa dicek | Estimasi |
|---|---|---|---|
| **0. Fondasi** | Setup Next.js, Tailwind + token, shadcn/ui, Supabase, lint/test, deploy preview | Halaman kosong dengan font & warna sesuai Figma, ter-deploy di Vercel | 2–3 hari |
| **1. Auth & data** | Skema DB + RLS, seed kategori, login email + Google, middleware | Bisa daftar, masuk, keluar; user A tidak bisa baca data user B | 3 hari |
| **2. Engine runway** | `lib/runway` + unit test pakai angka desain | `pnpm test` hijau untuk skenario 12 hari / 8 hari / kurang Rp180.000 | 2 hari |
| **3. Onboarding** | Frame 02–06 | User baru sampai layar "Uangmu kuat 12 hari" | 4 hari |
| **4. Beranda + Catat** | Frame 07–10 | Catat kopi Rp13.000 → kartu & batas hari ini berubah, bisa dibatalkan | 5 hari |
| **5. Riwayat** | Frame 12 | Cari & filter transaksi, ringkasan periode | 2 hari |
| **6. Rencana & peringatan** | Frame 11, 13 | Kategori tembus 80% → muncul sheet, "Geser anggaran" jalan | 5 hari |
| **7. Simulasi** | Desain layar di Figma + engine simulasi + halaman | Cek beli Rp250.000 → lihat batas harian sebelum/sesudah + vonis | 3–4 hari |
| **8. Laporan** | Desain layar di Figma + RPC agregat + chart + insight | Laporan periode berjalan & perbandingan periode lalu | 4 hari |
| **9. Polish & rilis** | PWA, aksesibilitas, E2E, empty/error/loading state, analytics | Lighthouse ≥ 90 mobile, E2E alur utama hijau | 3–4 hari |

**Total MVP (fase 0–9): ± 7 minggu.**

## Urutan & ketergantungan

```
0 Fondasi ─► 1 Auth & data ─┬─► 3 Onboarding ─► 4 Beranda+Catat ─┬─► 5 Riwayat
                            │                                     └─► 6 Rencana & peringatan
2 Engine runway ────────────┘ (bisa paralel dengan 1)                         │
                                                                              ├─► 7 Simulasi (butuh 2 + 4)
                                                                              ├─► 8 Laporan  (butuh 5)
                                                                  9 Polish ◄──┘
```

Desain Figma untuk Simulasi & Laporan sebaiknya dikerjakan paralel selama fase 3–4, supaya siap waktu fase 7–8 mulai.

## Risiko

| Risiko | Mitigasi |
|---|---|
| Rumus runway membingungkan pengguna | Layar "Cara kami menghitung" (06) wajib ada; angka engine dikunci dengan unit test |
| Bug zona waktu (transaksi jam 23.30 masuk hari besok) | Semua tanggal dihitung di Asia/Jakarta, ada test khusus |
| Pengguna malas mencatat | Sheet catat ≤ 3 ketukan, nominal cepat, kategori terakhir dipilih otomatis |
| Layar Simulasi/Laporan belum didesain | Desain di Figma paralel dengan fase 3–4 pakai komponen yang sudah ada (Card, Chip, RunwayCard); kalau telat, bangun dulu pakai komponen yang ada lalu dirapikan |
| Laporan lambat kalau transaksi banyak | Agregasi di Postgres (RPC), bukan di client |
| Desain hanya mobile | MVP: layout kolom tengah di desktop; desain desktop di fase berikutnya |

## Definition of Done (per fitur)

- Cocok dengan frame Figma (spacing, warna, tipografi) di viewport 390px dan tetap rapi di 360px & desktop.
- Loading, empty, dan error state ada.
- Bisa dipakai pakai keyboard; label aksesibel di ikon.
- Unit test untuk logika, minimal satu E2E untuk alur utama fitur.
- RLS dites.
