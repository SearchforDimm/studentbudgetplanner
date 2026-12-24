import type { NextRequest } from 'next/server'
import { requireUser } from '@/lib/auth'
import { categoryName } from '@/lib/categories'
import { today } from '@/lib/clock'
import { loadExport } from '@/lib/data'
import { asUser } from '@/lib/db'
import { day } from '@/lib/schemas'

/** Unduh transaksi sebagai CSV; tanpa rentang berarti semuanya. */
export async function GET(req: NextRequest) {
  const user = await requireUser(), p = req.nextUrl.searchParams
  const pick = (k: string) => day.safeParse(p.get(k)).data ?? null
  const rows = await asUser(user.id, (q) => loadExport(q, pick('dari'), pick('sampai')))
  // Awalan ' mencegah catatan seperti "=1+1" dijalankan sebagai rumus oleh Excel.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`
  const lines = [['Tanggal', 'Jam', 'Jenis', 'Kategori', 'Catatan', 'Jumlah'].map(cell).join(';'),
    ...rows.map((t) => [cell(t.day), cell(t.time), cell(t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'), cell(t.category ? categoryName(t.category) : ''), cell(t.note), t.amount].join(';'))]
  // BOM dan titik koma supaya langsung terbaca di Excel berbahasa Indonesia.
  return new Response(`\uFEFF${lines.join('\r\n')}`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': `attachment; filename="transaksi-${today()}.csv"` } })
}
