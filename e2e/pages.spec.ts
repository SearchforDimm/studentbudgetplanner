import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function login(p: Page) {
  await p.goto('/masuk')
  await p.getByLabel('Email').fill('raka@mahasiswa.test')
  await p.getByLabel('Kata sandi', { exact: true }).fill('demo-lokal-123')
  await p.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(p.getByRole('heading', { name: 'Halo, Raka' })).toBeVisible()
}
const a11y = async (p: Page) => (await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.html.slice(0, 140)} ${n.any[0]?.message ?? ''}`).join(' | ')}`)

test('sandi salah ditolak tanpa membocorkan akun', async ({ page: p }) => {
  await p.goto('/masuk')
  await p.getByLabel('Email').fill('tidak-ada@mahasiswa.test')
  await p.getByLabel('Kata sandi', { exact: true }).fill('salah-sekali')
  await p.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(p.getByText('Email atau kata sandi salah.')).toBeVisible()
  await expect(p.getByLabel('Email')).toHaveValue('tidak-ada@mahasiswa.test')
  expect(await a11y(p)).toEqual([])
})

test('halaman dijaga, dan akun yang sudah siap tidak bisa kembali ke onboarding', async ({ page: p }) => {
  for (const u of ['/riwayat', '/rencana', '/simulasi', '/laporan', '/profil', '/tabungan', '/bantuan', '/ekspor', '/onboarding/hasil']) { await p.goto(u); await expect(p).toHaveURL(/\/masuk/) }
  await login(p)
  await p.goto('/onboarding/saldo')
  await expect(p.getByRole('heading', { name: 'Halo, Raka' })).toBeVisible()
})

test('Beranda demo sama dengan frame 08', async ({ page: p }) => {
  await login(p)
  for (const t of ['Kurang Rp180.000', 'dari 12 hari', '±Rp50.000/hari), uangmu habis sekitar Kamis, 5 Nov, 4 hari sebelum uang masuk Senin, 9 Nov.', 'Terapkan batas Rp35.000', 'Rp180.000 disisihkan']) await expect(p.getByText(t).filter({ visible: true }).first()).toBeVisible()
})

for (const width of [390, 360, 1024, 1440]) {
  test(`aksesibilitas dan lebar layar ${width}px`, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 844 })
    await login(p)
    for (const u of ['/', '/riwayat', '/rencana', '/rencana?tab=agenda', '/simulasi?harga=250000', '/simulasi?mode=darurat', '/laporan', '/laporan?rentang=3bulan', '/profil', '/tabungan', '/bantuan', '/?catat=1']) {
      await p.goto(u)
      await p.waitForLoadState('networkidle')
      if (u.includes('catat')) await expect(p.getByRole('dialog')).toBeVisible()
      expect(await p.evaluate(() => document.documentElement.scrollWidth), `${u} meluber`).toBeLessThanOrEqual(width)
      if (width === 390 || width === 1440) expect.soft(await a11y(p), u).toEqual([])
    }
  })
}

test('desktop: onboarding dengan panel ringkasan, simpan & lanjut nanti, dan form di samping', async ({ page: p }) => {
  test.setTimeout(90_000)
  await p.setViewportSize({ width: 1440, height: 900 })
  const mail = `dea-${Date.now()}@mahasiswa.test`, sandi = p.getByLabel('Kata sandi', { exact: true }), panel = p.getByRole('complementary', { name: 'Langkah pengaturan awal' })
  const next = () => p.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await p.goto('/masuk')
  await p.getByText('Daftar', { exact: true }).first().click()
  await p.getByLabel('Nama panggilan').fill('Dea')
  await p.getByLabel('Email').fill(mail)
  await sandi.fill('sandi-untuk-tes')
  await p.getByRole('button', { name: 'Daftar', exact: true }).click()
  await p.getByLabel('Saldo total').fill('600000')
  expect(await a11y(p)).toEqual([])

  await p.getByRole('button', { name: 'Simpan & lanjut nanti' }).click()
  await expect(p).toHaveURL(/\/masuk/)
  await p.evaluate(() => sessionStorage.clear()) // seperti membuka browser lagi besoknya
  await p.getByLabel('Email').fill(mail)
  await sandi.fill('sandi-untuk-tes')
  await p.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(p.getByLabel('Saldo total')).toHaveValue('Rp600.000')
  await next()

  await p.getByRole('button', { name: 'Sumber lain' }).click()
  await p.getByLabel('Tanggal masuk').fill('2026-11-09')
  await p.getByLabel('Jumlah').fill('1500000')
  await expect(panel.getByText('12 hari · Rp50.000/hari')).toBeVisible()
  expect(await a11y(p)).toEqual([])
  await next()

  await p.getByLabel('Nama', { exact: true }).fill('Bayar kos')
  await p.getByLabel('Biaya', { exact: true }).fill('140000')
  await p.getByLabel('Tanggal', { exact: true }).fill('2026-11-01')
  await p.getByRole('button', { name: 'Tambahkan ke daftar' }).click()
  await expect(panel.getByText('12 hari · Rp38.300/hari')).toBeVisible()
  expect(await a11y(p)).toEqual([])
  await next()

  await p.getByLabel('Nama kegiatan').fill('UTS Ganjil')
  await p.getByLabel('Mulai').fill('2026-11-02')
  await p.getByLabel('Selesai').fill('2026-11-06')
  await p.getByLabel('Estimasi biaya').fill('40000')
  await p.getByRole('button', { name: 'Tambahkan kegiatan' }).click()
  await expect(panel.getByText('12 hari · Rp35.000/hari')).toBeVisible()
  expect(await a11y(p)).toEqual([])
  await p.getByRole('button', { name: 'Lihat hasil' }).click()

  await expect(p.getByRole('heading', { name: 'Ini daya tahan uangmu, Dea' })).toBeVisible()
  expect(await a11y(p)).toEqual([])
  await p.getByRole('button', { name: /Cek agenda biaya/ }).click()
  await expect(p).toHaveURL(/tab=agenda/)
  await expect(p.getByText('sumber lain Rp1.500.000')).toBeVisible()
  expect(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('onboarding:')))).toEqual([])
})

test('desktop: menu samping menggantikan menu bawah', async ({ page: p }) => {
  await p.setViewportSize({ width: 1440, height: 900 })
  await login(p)
  await expect(p.getByRole('navigation', { name: 'Menu utama' })).toBeHidden()
  for (const [link, title] of [['Riwayat transaksi', 'Catat & Riwayat'], ['Tabungan & darurat', 'Tabungan & Dana Darurat'], ['Akun Raka', 'Akun']]) {
    await p.getByRole('link', { name: link }).click()
    await expect(p.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  }
})

test('riwayat: cari, filter, dan ubah lewat keyboard', async ({ page: p }) => {
  await login(p)
  await p.goto('/riwayat')
  await p.getByLabel('Cari transaksi').fill('nasi')
  await expect(p.getByText('Nasi padang')).toBeVisible()
  await expect(p.getByText('Martabak')).toHaveCount(0)
  await p.getByRole('button', { name: /Nasi padang/ }).focus()
  await p.keyboard.press('Enter')
  await expect(p.getByRole('dialog', { name: 'Ubah transaksi' })).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.getByLabel('Cari transaksi').fill('zzz')
  await expect(p.getByText('Tidak ada transaksi yang cocok')).toBeVisible()
})

test('offline menampilkan halaman cadangan, data keuangan tidak disimpan di cache', async ({ page: p, context }) => {
  await login(p)
  await p.evaluate(() => navigator.serviceWorker.ready)
  await p.reload()
  await context.setOffline(true)
  await p.goto('/rencana').catch(() => {})
  await expect(p.getByText('Kamu sedang offline')).toBeVisible()
  expect(await p.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)))).flat())).toEqual(['/offline.html'])
})
