# PRD — Student Budget Planner (Web)

> Sumber desain: Figma "Student Budget Planner — Mobile UI" (13 frame, 390×844).
> Tagline: *Satu Web, Semua Kebutuhan Keuangan Mahasiswa.*

## 1. Masalah

Mahasiswa biasanya hidup dari satu "uang masuk" berkala (kiriman orang tua, beasiswa, gaji part-time).
Masalahnya bukan "berapa yang sudah keluar", tapi **"uangku cukup sampai kapan?"**. Aplikasi pencatat
keuangan umum menjawab pertanyaan pertama; mahasiswa butuh jawaban yang kedua, *sebelum* uangnya habis.

## 2. Nilai inti (north star)

**Daya tahan uang (Financial Runway):** berapa hari uang bisa bertahan sampai uang masuk berikutnya,
setelah kebutuhan wajib dan biaya akademik disisihkan, beserta **batas aman belanja per hari**.

Contoh di desain:
- Saldo Rp600.000, wajib Rp180.000 → uang bebas Rp420.000
- 12 hari ke uang masuk → batas aman **Rp35.000/hari**
- Pola belanja nyata ±Rp50.000/hari → uang habis di hari ke-8 (5 Nov), **kurang Rp180.000**

## 3. Target pengguna

- Mahasiswa S1/D3 di Indonesia, 18–24 tahun, mobile-first.
- Sumber uang 1–3 (kiriman, beasiswa, part-time), biasanya bulanan.
- Pengeluaran kecil dan sering (makan, jajan/ngopi, transport, fotokopi, laundry).
- Ada biaya akademik musiman (UTS/UAS, praktikum, tugas kelompok, iuran organisasi).

## 4. Tujuan & metrik sukses

| Tujuan | Metrik | Target MVP |
|---|---|---|
| Onboarding cepat sampai angka runway pertama | Waktu daftar → layar "Hasil" | < 2 menit, completion ≥ 70% |
| Kebiasaan mencatat | Pengguna aktif mencatat ≥ 4 hari/minggu | ≥ 40% dari WAU |
| Catat transaksi secepat mungkin | Waktu buka sheet → simpan | < 10 detik |
| Mencegah "uang habis duluan" | % periode yang ditutup tanpa defisit | naik dari periode ke periode |

## 5. Ruang lingkup

### MVP (sesuai desain yang ada)

| # | Fitur | Frame Figma |
|---|---|---|
| F1 | Masuk / Daftar (email + kata sandi, Google) | 01 |
| F2 | Onboarding 4 langkah: saldo, uang masuk, kebutuhan wajib, jadwal akademik | 02–05 |
| F3 | Hasil onboarding: angka runway + "Cara kami menghitung" | 06 |
| F4 | Beranda pengguna baru (empty state) | 07 |
| F5 | Beranda — Financial Runway: kartu runway, batas aman hari ini, proyeksi uang bebas, radar "Akan datang", saran | 08 |
| F6 | Catat transaksi (bottom sheet): pengeluaran/pemasukan, nominal cepat, kategori, tanggal, catatan, preview dampak | 09 |
| F7 | Toast sukses + Batalkan (undo) | 10 |
| F8 | Peringatan anggaran 80% / 100% + saran geser anggaran | 11 |
| F9 | Riwayat transaksi: cari, filter kategori, ringkasan periode, grup per hari | 12 |
| F10 | Rencana — Anggaran bulanan: kalkulator pembagian (Hemat/Seimbang/Fleksibel), batas per kategori, toggle peringatan, Adaptive Budget | 13 |
| F11 | **Simulasi sebelum beli**: masukkan nama barang + harga (+ opsi cicil/patungan), lihat dampaknya ke batas harian, runway, dan kategori sebelum membeli | belum ada, perlu didesain |
| F12 | **Laporan**: ringkasan periode (masuk, keluar, sisa), pengeluaran per kategori, tren harian vs batas aman, perbandingan dengan periode lalu | belum ada, perlu didesain |

### F11 Simulasi: perilaku minimum
- Dibuka dari tab **Simulasi**, tombol "Coba beli sesuatu?" di Beranda, dan "Simulasi sebelum beli" di empty state.
- Input: nama (opsional), harga, kategori, tanggal beli (default hari ini).
- Output sebelum → sesudah: batas aman per hari, sisa hari ini, daya tahan (hari), status Aman/Kurang, pemakaian kategori (%).
- Vonis singkat: **Aman** (batas harian turun ≤ 10%), **Hati-hati** (runway tetap cukup tapi batas harian turun > 10% atau kategori ≥ 80%), **Belum sekarang** (bikin kurang sebelum uang masuk), plus saran tanggal paling aman untuk beli (misal setelah 9 Nov).
- Aksi: "Catat sebagai pengeluaran" (membuka sheet Catat yang sudah terisi) atau "Simpan ke rencana" (jadi item di Agenda Biaya).

### F12 Laporan: perilaku minimum
- Pilih periode (default periode berjalan, bisa ke periode sebelumnya).
- Kartu ringkasan: uang masuk, total keluar, sisa, rata-rata/hari vs batas aman.
- Donut/bar per kategori dengan nominal dan %.
- Grafik harian: pengeluaran per hari vs garis batas aman; hari yang melewati batas ditandai.
- Insight teks (maks 3): kategori terbesar, hari paling boros, perubahan vs periode lalu.

### Masih belum didesain (masuk MVP, desain menyusul dengan gaya yang sama)

- Layar Simulasi (F11) dan Laporan (F12).
- **Rencana → tab Agenda Biaya** dan halaman "Lihat Agenda Biaya".
- Profil/akun, lupa kata sandi, "Ubah data" onboarding.
- Layout desktop (desain hanya mobile; MVP pakai kolom tengah).

### Di luar lingkup

Sinkronisasi bank/e-wallet otomatis, multi-mata uang, berbagi anggaran dengan orang lain, aplikasi native.

## 6. User stories utama

1. Sebagai mahasiswa baru, aku memasukkan saldo, tanggal kiriman berikutnya, dan tagihan wajib, lalu langsung tahu **berapa yang boleh kupakai per hari**.
2. Sebagai pengguna harian, aku mencatat "Kopi susu Rp13.000" dalam beberapa ketukan dan langsung melihat sisa batas hari ini.
3. Saat kategori makan sudah 81%, aku diberi peringatan dan **saran konkret** (geser Rp40.000 dari Kebutuhan pribadi) yang bisa diterapkan dengan satu ketukan.
4. Aku melihat tagihan yang akan datang (laundry, iuran, cetak tugas UTS) sebelum jatuh tempo.
5. Aku bisa membatalkan transaksi yang salah catat langsung dari toast.
6. Sebelum beli sepatu Rp250.000, aku cek dulu: kalau beli sekarang, batas harianku jadi berapa dan apakah uangku masih cukup sampai kiriman berikutnya.
7. Di akhir periode, aku melihat ke mana uangku paling banyak pergi dan apakah aku lebih hemat dari bulan lalu.

## 7. Kebutuhan non-fungsional

- **Mobile-first**, PWA bisa di-install ke home screen; tetap rapi di desktop (kolom tengah max ~480px untuk MVP).
- Bahasa Indonesia, format Rupiah `Rp600.000` (titik ribuan, tanpa desimal), tanggal `Senin, 9 November 2026`, zona waktu Asia/Jakarta.
- Aksesibilitas: kontras AA, target sentuh ≥ 44px, bisa dipakai keyboard, `prefers-reduced-motion`.
- Performa: LCP < 2,5 dtk di 4G, Beranda interaktif < 3 dtk.
- Privasi: data keuangan hanya bisa diakses pemiliknya (Row Level Security).

## 8. Pertanyaan terbuka

1. ~~Simulasi & Laporan: ikut MVP atau fase 2?~~ **Diputuskan: masuk MVP** (22 Des 2026).
2. Periode anggaran mengikuti tanggal uang masuk (9 Okt – 8 Nov), bukan bulan kalender. Bagaimana kalau ada >1 sumber uang dengan tanggal beda?
3. Daftar kategori bisa diubah pengguna atau tetap?
4. Perlu notifikasi push (peringatan 80%) atau cukup in-app?
