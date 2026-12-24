'use client'

import { CalendarDays, CircleCheck, Pencil, Repeat, TriangleAlert } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { createContext, use, useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react'
import { toast } from 'sonner'
import { createTransaction, moveBudget, setTransactionDeleted, updateTransaction } from '@/app/actions'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import { fmtRange, fmtShort, jakartaDay, type Day } from '@/lib/date'
import type { Tx } from '@/lib/data'
import { rupiah, rupiahShort } from '@/lib/format'
import type { Alert } from '@/lib/mutations'
import { CATEGORY_ICON } from './icons'
import { AmountInput, Button, Card, CardTitle, Chip, DateInput, IconTile, Progress, Segmented, Sheet, inputClass } from './ui'
import { useAction } from './use-action'

type Prefill = { amount?: number; category?: Slug; note?: string }
type Opened = { tx?: Tx; prefill?: Prefill; at: number }
type Info = { today: Day; fake: boolean; remainingToday: number; balance: number; usage: { slug: Slug; spent: number; limit: number }[] }
type OnAlert = (a: Alert, then: () => void) => void

const Ctx = createContext<{ open: (o?: Omit<Opened, 'at'>) => void; info: Info; onAlert: OnAlert } | null>(null)
export const useCatat = () => use(Ctx)!.open

export function CatatButton({ prefill, onClick, ...p }: ComponentProps<typeof Button> & { prefill?: Prefill }) {
  const open = useCatat()
  return <Button {...p} onClick={(e) => { onClick?.(e); open({ prefill }) }} />
}

export function CatatProvider({ info, children }: { info: Info; children: ReactNode }) {
  const router = useRouter(), path = usePathname()
  const fromUrl = useSearchParams().get('catat') === '1'
  const [opened, setOpened] = useState<Opened | null>(null)
  const [alert, setAlert] = useState<{ alert: Alert; then: () => void } | null>(null)
  const close = () => { setOpened(null); if (fromUrl) router.replace(path, { scroll: false }) }

  // App yang dibiarkan terbuka semalaman harus pindah ke hari baru.
  useEffect(() => {
    if (info.fake) return
    const check = () => { if (document.visibilityState === 'visible' && jakartaDay(new Date()) !== info.today) router.refresh() }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [info.today, info.fake, router])

  const onAlert: OnAlert = (alert, then) => setAlert({ alert, then })
  return (
    <Ctx value={{ open: (o) => setOpened({ ...o, at: Date.now() }), info, onAlert }}>
      {children}
      {(opened || fromUrl) && <Sheet key={opened?.at} title={opened?.tx ? 'Ubah transaksi' : 'Catat transaksi'} onClose={close}><CatatForm tx={opened?.tx} pre={opened?.prefill} onDone={close} /></Sheet>}
      {alert && <BudgetAlertSheet alert={alert.alert} onClose={() => { setAlert(null); alert.then() }} />}
    </Ctx>
  )
}

const QUICK = [5_000, 10_000, 20_000, 50_000]
const LAST = 'kategori-terakhir'
function lastCategory(): Slug {
  const v = typeof window === 'undefined' ? null : localStorage.getItem(LAST)
  return CATEGORIES.find((c) => c.slug === v)?.slug ?? 'makan'
}

/** Form yang selalu terbuka di halaman Riwayat versi desktop. */
export function CatatCard() {
  const [n, setN] = useState(0)
  return <Card><CardTitle className="mb-4">Catat transaksi</CardTitle><CatatForm key={n} inline onDone={() => setN(n + 1)} /></Card>
}

function CatatForm({ tx, pre, inline, onDone }: { tx?: Tx; pre?: Prefill; inline?: boolean; onDone: () => void }) {
  const { info, onAlert } = use(Ctx)!
  const nominal = useId()
  const [type, setType] = useState(tx?.type ?? 'expense')
  const [amount, setAmount] = useState(tx?.amount ?? pre?.amount ?? 0)
  const [category, setCategory] = useState<Slug>(() => tx?.category ?? pre?.category ?? (inline ? 'makan' : lastCategory()))
  const [day, setDay] = useState(tx?.day ?? info.today)
  const [note, setNote] = useState(tx?.note ?? pre?.note ?? '')
  const [startedAt] = useState(() => Date.now())
  const [busy, run] = useAction()

  const previousToday = tx?.type === 'expense' && tx.day === info.today && !tx.isObligation ? tx.amount : 0
  const available = info.remainingToday + previousToday
  const preview = tx?.isObligation || !amount ? null
    : type === 'income' ? `Setelah dicatat, saldo jadi ${rupiah(info.balance + amount - (tx?.type === 'income' ? tx.amount : tx ? -tx.amount : 0))}`
    : day !== info.today ? 'Pengeluaran hari lain tidak mengurangi batas hari ini'
    : `Setelah dicatat, sisa hari ini ${rupiah(available)} → ${rupiah(Math.max(0, available - amount))}`

  const save = () => {
    const input = { type, amount, category: type === 'expense' ? category : null, day, note }
    if (tx) return run(() => updateTransaction(tx.id, input), () => { onDone(); toast.success('Perubahan tersimpan') })
    run(() => createTransaction(input, Math.round((Date.now() - startedAt) / 1000)), (r) => {
      localStorage.setItem(LAST, category)
      onDone()
      const besok = r.limitTomorrow === null ? '' : ` Batas besok ${r.limitTomorrow === r.limitToday ? 'tetap ' : ''}${rupiah(r.limitTomorrow)}.`
      const undo = () => undoToast(r.id, `Tersimpan · ${r.title} ${rupiah(amount)}`,
        r.isToday ? `Sisa hari ini ${rupiah(r.remainingBefore)} → ${rupiah(r.remainingAfter)}.${besok}` : `Saldo sekarang ${rupiah(r.balance)}.`)
      // Toast menunggu sheet peringatan ditutup supaya tidak menutupi tombolnya.
      if (r.alert) onAlert(r.alert, undo)
      else undo()
    })
  }

  const cat = info.usage.find((u) => u.slug === category)
  const catPct = inline && type === 'expense' && amount && cat?.limit ? Math.floor(((cat.spent + amount) / cat.limit) * 100) : 0

  return (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save() }}>
        {!tx?.isObligation && <Segmented label="Jenis transaksi" value={type} onChange={setType} options={[['expense', 'Pengeluaran'], ['income', 'Pemasukan']]} />}
        <div>
          <label className={`block text-[13px] font-medium ${inline ? 'mb-1.5' : 'text-center'}`} htmlFor={nominal}>Nominal</label>
          <AmountInput id={nominal} autoFocus={!inline} value={amount} onChange={setAmount} className={inline ? 'text-[28px]! font-extrabold! tracking-tight' : 'border-transparent! bg-transparent! text-center text-[38px]! font-extrabold! tracking-tight'} />
          <div className="mt-2 grid grid-cols-4 gap-2">
            {QUICK.map((q) => <button key={q} type="button" onClick={() => setAmount(q)} className="min-h-11 rounded-full bg-hint text-[13px] font-semibold text-primary hover:bg-soft">{rupiahShort(q)}</button>)}
          </div>
        </div>
        {type === 'expense' && (
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">Kategori</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => <Chip key={c.slug} on={category === c.slug} icon={inline ? undefined : CATEGORY_ICON[c.slug]} onClick={() => setCategory(c.slug)}>{c.name}</Chip>)}
            </div>
          </fieldset>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Tanggal</span>
            <DateInput label="Tanggal" icon={CalendarDays} value={day} max={info.today} onChange={setDay} text={day === info.today ? 'Hari ini' : fmtShort(day)} />
          </div>
          <label>
            <span className="mb-1.5 block text-[13px] font-medium">Catatan (opsional)</span>
            <span className="relative block">
              <Pencil size={16} className="absolute top-1/2 left-4 -translate-y-1/2 text-primary" aria-hidden />
              <input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="Makan siang" className={`${inputClass} pl-10! text-[14px]!`} />
            </span>
          </label>
        </div>
        {preview && <p aria-live="polite" className="flex items-center gap-2.5 rounded-btn bg-hint px-4 py-3 text-[13px]"><CircleCheck size={18} className="shrink-0 text-primary" aria-hidden /><span>{preview}{catPct >= 80 && <span className={`block font-semibold ${catPct >= 100 ? 'text-danger-ink' : 'text-amber-ink'}`}>{categoryName(category)} jadi {catPct}% dari batas</span>}</span></p>}
        <Button type="submit" className="w-full" busy={busy} disabled={!amount}>Simpan</Button>
        {tx && <Button variant="danger" className="w-full" disabled={busy}
          onClick={() => run(() => setTransactionDeleted(tx.id, true), () => { onDone(); undoToast(tx.id, 'Transaksi dihapus') })}>Hapus transaksi</Button>}
      </form>
  )
}

/** "Batalkan" menghapus transaksi baru, atau memulihkan transaksi yang barusan dihapus. */
export function undoToast(id: string, title: string, description?: string) {
  const deleted = !description
  toast.success(title, {
    description, duration: 8000,
    action: {
      label: 'Batalkan',
      onClick: async () => {
        const r = await setTransactionDeleted(id, !deleted).catch(() => ({ ok: false as const, error: 'Tidak terhubung. Coba lagi.' }))
        if (r.ok) toast(deleted ? 'Transaksi dikembalikan' : 'Transaksi dibatalkan')
        else toast.error(r.error)
      },
    },
  })
}

function BudgetAlertSheet({ alert: a, onClose }: { alert: Alert; onClose: () => void }) {
  const [busy, run] = useAction()
  const over = a.threshold === 100
  const name = categoryName(a.category)
  return (
    <Sheet title={over ? `Anggaran ${name} sudah habis` : `Anggaran ${name} sudah ${a.pct}%`} onClose={onClose}
      icon={<span className={`grid size-12 place-items-center rounded-full ${over ? 'bg-danger-soft text-danger-ink' : 'bg-amber-soft text-amber-ink'}`}><TriangleAlert size={22} aria-hidden /></span>}>
      <p className="text-muted">Kamu sudah memakai {rupiah(a.spent)} dari {rupiah(a.limit)} untuk {name} periode ini ({fmtRange(a.periodStart, a.periodEnd)}).</p>
      <div className="my-5">
        <Progress value={a.pct} tone={over ? 'over' : 'warn'} label={`Pemakaian ${name}`} />
        <div className="mt-2 flex justify-between text-[13px] font-medium"><span>{rupiah(a.spent)} terpakai</span><span>{a.spent > a.limit ? `Lewat ${rupiah(a.spent - a.limit)}` : `Sisa ${rupiah(a.limit - a.spent)}`}</span></div>
      </div>
      {a.move && (
        <div className="mb-5 flex gap-3 rounded-btn bg-hint p-4">
          <IconTile icon={Repeat} />
          <div>
            <p className="font-semibold">Saran: geser {rupiah(a.move.amount)} dari {categoryName(a.move.from)}</p>
            <p className="text-[13px] text-muted">Kategori itu baru terpakai {a.move.fromPct}%, jadi masih ada ruang.</p>
          </div>
        </div>
      )}
      <div className="grid gap-3">
        {a.move && <Button busy={busy} onClick={() => run(() => moveBudget(a.move!.from, a.move!.to, a.move!.amount), () => { onClose(); toast.success(`${rupiah(a.move!.amount)} digeser ke ${name}`) })}>Geser anggaran</Button>}
        <Button variant={a.move ? 'outline' : 'primary'} onClick={onClose}>Oke, mengerti</Button>
      </div>
    </Sheet>
  )
}
