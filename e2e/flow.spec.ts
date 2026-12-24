import { expect, test, type Page } from '@playwright/test'

const amount = (p: Page, v: number) => p.getByRole('dialog').getByLabel(/^(Nominal|Jumlah)/).fill(String(v))

test('daftar → onboarding → catat → peringatan → geser → simulasi → laporan', async ({ page: p }) => {
  test.setTimeout(120_000)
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
  await expect(p.getByText('dari 12 hari').filter({ visible: true })).toBeVisible()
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
  await expect(p.getByRole('radio', { name: /Beli sekarang Berisiko/ })).not.toBeChecked()
  await expect(p.getByRole('radio', { name: /Tunda ke 16 Nov Disarankan/ })).toBeChecked()
  await p.getByLabel('Harga').fill('10000')
  await p.getByLabel(/Nama barang/).fill('Buku catatan')
  await expect(p.getByRole('radio', { name: /Beli sekarang Aman/ })).toBeChecked()
  await p.getByRole('radio', { name: /Batal beli/ }).check({ force: true })
  await p.getByRole('button', { name: 'Simpan ke Nanti dulu' }).click()
  await expect(p.getByRole('button', { name: 'Sudah tersimpan' })).toBeDisabled()
  await p.getByRole('radio', { name: /Tunda ke/ }).check({ force: true })
  await p.getByRole('button', { name: 'Sisihkan di Agenda Biaya' }).click()
  await expect(p).toHaveURL(/tab=agenda/)
  await expect(p.getByRole('button', { name: /Buku catatan/ })).toBeVisible()

  // Tabungan: dana darurat keluar dari saldo, lalu kembali
  await p.goto('/tabungan')
  await expect(p.getByText('Buku catatan')).toBeVisible()
  await p.getByRole('button', { name: /^Mulai dengan/ }).click()
  await expect(p.getByText('Terkunci')).toBeVisible()
  await p.getByRole('button', { name: 'Pakai saat darurat' }).click()
  await amount(p, 9_999_999)
  await expect(p.getByText(/Paling banyak/)).toBeVisible()
  await amount(p, 10_000)
  await p.getByRole('dialog').getByRole('button', { name: 'Ambil', exact: true }).click()
  await expect(p.getByText('Rp10.000 kembali ke saldo')).toBeVisible()

  // Laporan
  await p.getByRole('link', { name: 'Laporan' }).click()
  await expect(p.getByText('Pengeluaran terbesar: Jajan & ngopi, Rp55.000 (100% dari total).').first()).toBeVisible()
  await expect(p.getByText('Perbandingan muncul setelah periode ini selesai.')).toBeVisible()

  // Desktop: form selalu terbuka di Riwayat, dan ekspor CSV aman dari rumus
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.goto('/riwayat')
  await p.getByLabel('Nominal').fill('5000')
  await p.getByLabel('Catatan (opsional)').fill('=1+1')
  await expect(p.getByText('sisa hari ini')).toBeVisible()
  await p.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(p.getByRole('button', { name: /=1\+1/ })).toBeVisible()
  await expect(p.getByLabel('Nominal')).toHaveValue('')
  const csv = await (await p.request.get('/ekspor?dari=2026-10-28&sampai=2026-10-28')).text()
  expect(csv).toContain(`"Makan & minum";"'=1+1";5000`)
  expect(await (await p.request.get('/ekspor?sampai=2026-10-27')).text()).not.toContain('5000')
  await p.setViewportSize({ width: 390, height: 844 })

  // Akun: foto, masukan, lalu hapus akun
  await p.goto('/profil')
  await p.getByLabel('Ganti foto').setInputFiles('src/app/icon.png')
  await expect(p.getByText('Foto diganti')).toBeVisible()
  await expect(p.getByRole('button', { name: 'Hapus foto' })).toBeVisible()
  await p.goto('/bantuan')
  await p.getByLabel('Pesan').fill('Bagus')
  await p.getByRole('button', { name: 'Kirim' }).click()
  await expect(p.getByText('Masukan terkirim. Terima kasih!')).toBeVisible()
  await p.goto('/profil')
  await p.getByRole('button', { name: 'Hapus akun' }).click()
  await expect(p.getByRole('button', { name: 'Hapus akun permanen' })).toBeDisabled()
  await p.getByLabel('Ketik HAPUS untuk melanjutkan').fill('hapus')
  await p.getByRole('button', { name: 'Hapus akun permanen' }).click()
  await expect(p).toHaveURL(/\/masuk/)
})
