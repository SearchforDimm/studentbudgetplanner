import { expect, test, type Page } from '@playwright/test'

const amount = (p: Page, v: number) => p.getByRole('dialog').getByLabel(/^(Nominal|Jumlah)$/).fill(String(v))

test('daftar → onboarding → catat → peringatan → geser → simulasi → laporan', async ({ page: p }) => {
  test.setTimeout(90_000)
  await p.goto('/')
  await expect(p).toHaveURL(/\/masuk/)
  await p.getByText('Daftar', { exact: true }).first().click()
  await p.getByLabel('Nama panggilan').fill('Sari')
  await p.getByLabel('Email').fill(`sari-${Date.now()}@mahasiswa.test`)
  await p.getByLabel('Kata sandi', { exact: true }).fill('sandi-untuk-tes')
  await p.getByRole('button', { name: 'Daftar', exact: true }).click()

  // 02 Saldo: rincian menjumlah otomatis, dan selamat dari refresh
  await expect(p).toHaveURL(/saldo/)
  await p.getByLabel('Tunai').fill('150000')
  await p.getByLabel('Rekening bank').fill('300000')
  await p.getByLabel('E-wallet').fill('150000')
  await expect(p.getByLabel('Saldo total')).toHaveValue('Rp600.000')
  await p.reload()
  await expect(p.getByLabel('Saldo total')).toHaveValue('Rp600.000')
  await p.getByRole('button', { name: 'Lanjut' }).click()

  // 03 Uang masuk
  await expect(p.getByRole('button', { name: 'Lanjut' })).toBeDisabled()
  await p.getByRole('button', { name: 'Kiriman orang tua' }).click()
  await p.getByLabel('Tanggal masuk').fill('2026-11-09')
  await p.getByLabel('Jumlah').fill('1500000')
  await expect(p.getByText('Sisa 12 hari sampai uang masuk (28 Okt – 8 Nov).')).toBeVisible()
  await p.getByRole('button', { name: 'Lanjut' }).click()

  // 04 Kebutuhan wajib
  for (const [chip, value, date] of [['Laundry', 60_000, '2026-11-01'], ['Transport', 25_000, '2026-10-31'], ['Iuran', 30_000, '2026-11-06']] as const) {
    await p.getByRole('button', { name: chip, exact: true }).click()
    await amount(p, value)
    await p.getByRole('dialog').getByLabel('Tanggal bayar').fill(date)
    await p.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  }
  await expect(p.getByText('2× Rp25.000')).toBeVisible()
  await expect(p.getByText('Rp140.000')).toBeVisible()
  await p.getByRole('button', { name: 'Lanjut' }).click()

  // 05 Jadwal akademik
  await p.getByRole('button', { name: 'UTS' }).click()
  await p.getByLabel('Tanggal mulai').fill('2026-11-02')
  await p.getByLabel('Tanggal selesai').fill('2026-11-06')
  await p.getByRole('button', { name: 'Simpan kegiatan' }).click()
  await p.getByRole('button', { name: 'Tambah estimasi biaya' }).click()
  await p.getByLabel('Nama biaya').fill('Cetak tugas')
  await amount(p, 40_000)
  await p.getByRole('dialog').getByLabel('Tanggal bayar').fill('2026-11-03')
  await p.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  await expect(p.getByText('Termasuk Rp40.000 dari jadwal akademik')).toBeVisible()
  await p.getByRole('button', { name: 'Lanjut' }).click()

  // 06 Hasil
  await expect(p.getByText('Data tersimpan')).toBeVisible()
  await expect(p.getByText('Rp35.000/hari').last()).toBeVisible()
  await expect(p.getByText('−Rp180.000')).toBeVisible()
  await p.getByRole('button', { name: 'Mulai pakai' }).click()

  // 07 Beranda kosong
  await expect(p.getByRole('heading', { name: 'Halo, Sari' })).toBeVisible()
  await expect(p.getByText('dari 12 hari')).toBeVisible()
  await expect(p.getByText('Belum ada pengeluaran tercatat')).toBeVisible()

  // 09–10 Catat, lalu batalkan
  await p.getByRole('button', { name: 'Catat pengeluaran pertama' }).click()
  await amount(p, 13_000)
  await p.getByRole('dialog').getByRole('button', { name: 'Jajan & ngopi' }).click()
  await p.getByLabel('Catatan (opsional)').fill('Kopi susu')
  await expect(p.getByText('sisa hari ini Rp35.000 → Rp22.000')).toBeVisible()
  await p.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  await expect(p.getByText('Tersimpan · Kopi susu Rp13.000')).toBeVisible()
  await expect(p.getByText('Terpakai Rp13.000 · kopi susu')).toBeVisible()
  await expect(p.getByText('Rp587.000')).toBeVisible()
  await p.getByRole('button', { name: 'Batalkan' }).click()
  await expect(p.getByText('Transaksi dibatalkan')).toBeVisible()
  await expect(p.getByText('Rp600.000')).toBeVisible()

  // 11 Peringatan 80% dan geser anggaran
  await p.getByRole('navigation').getByRole('button', { name: 'Catat' }).click()
  await amount(p, 55_000)
  await p.getByRole('dialog').getByRole('button', { name: 'Jajan & ngopi' }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  const alert = p.getByRole('dialog', { name: /Anggaran Jajan & ngopi sudah 8\d%/ })
  await expect(alert).toBeVisible()
  // Toast tidak boleh menutupi tombol di sheet peringatan; baru muncul setelah sheet ditutup.
  await expect(p.getByText('Tersimpan · Jajan & ngopi Rp55.000')).toHaveCount(0)
  await alert.getByRole('button', { name: 'Geser anggaran' }).click()
  await expect(p.getByText(/digeser ke Jajan & ngopi/)).toBeVisible()
  await expect(p.getByText('Tersimpan · Jajan & ngopi Rp55.000')).toBeVisible()

  // Simulasi → Agenda → radar
  await p.getByRole('link', { name: 'Simulasi', exact: true }).click()
  await p.getByLabel('Harga').fill('500000')
  await expect(p.getByRole('heading', { name: 'Belum sekarang' })).toBeVisible()
  await p.getByLabel('Harga').fill('10000')
  await p.getByLabel(/Mau beli apa/).fill('Buku catatan')
  await expect(p.getByRole('heading', { name: 'Aman dibeli' })).toBeVisible()
  await p.getByRole('button', { name: 'Simpan ke rencana' }).click()
  await expect(p).toHaveURL(/tab=agenda/)
  await p.getByRole('link', { name: 'Beranda' }).click()
  await expect(p.getByText('Buku catatan')).toBeVisible()

  // Laporan
  await p.getByRole('link', { name: 'Laporan' }).click()
  await expect(p.getByText('Pengeluaran terbesar: Jajan & ngopi, Rp55.000 (100% dari total).')).toBeVisible()
  await expect(p.getByText('Perbandingan muncul setelah periode ini selesai.')).toBeVisible()
})
