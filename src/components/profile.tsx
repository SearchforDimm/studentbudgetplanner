'use client'

import { CalendarDays, Download } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { adjustBalance, deleteAccount, setAvatar, updateProfile, updateSource } from '@/app/actions'
import { signOut } from '@/app/auth-actions'
import type { Alerts, Profile, Source } from '@/lib/data'
import { addDays, fmtShort, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { useAlerts } from './budget'
import { buttonClass } from './button-class'
import { AmountInput, Avatar, Button, Card, CardTitle, Chip, DateInput, Field, Row, Segmented, Sheet, Switch, inputClass } from './ui'
import { useAction } from './use-action'

export function BalanceForm({ balance }: { balance: number }) {
  const [v, set] = useState(Math.max(0, balance))
  const [busy, run] = useAction()
  return (
    <Card className="space-y-4">
      <div><CardTitle>Samakan saldo</CardTitle><p className="text-[13px] text-muted">Kalau uang aslimu beda dengan catatan, isi jumlah yang benar. Tabungan tidak termasuk.</p></div>
      <div className="space-y-4 lg:flex lg:items-end lg:gap-3 lg:space-y-0"><Field label="Saldo sekarang" className="flex-1"><AmountInput value={v} onChange={set} /></Field>
        <Button className="w-full lg:w-auto" variant="soft" busy={busy} disabled={v === balance} onClick={() => run(() => adjustBalance(v), () => toast.success('Saldo diperbarui'))}>Simpan saldo</Button></div>
    </Card>
  )
}

export function SourcesCard({ sources, today }: { sources: (Source & { name: string })[]; today: Day }) {
  const [edit, setEdit] = useState<(typeof sources)[number] | null>(null)
  return (
    <Card className="pb-2!">
      <CardTitle className="mb-1">Uang masuk</CardTitle>
      {sources.map((s) => (
        <div key={s.id} className="border-t border-line py-3 first-of-type:border-t-0 lg:hidden">
          <dl>{([['Sumber', s.name], ['Jumlah', rupiah(s.amount)], ['Tanggal', `${s.recurring ? `Tiap tgl ${s.recurrenceDay} · ` : 'Sekali · '}${fmtShort(s.nextDate)}`]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="text-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl>
          <Button variant="outline" className="mt-1 w-full" onClick={() => setEdit(s)}>{sources.length > 1 ? `Ubah ${s.name.toLowerCase()}` : 'Ubah uang masuk'}</Button>
        </div>
      ))}
      <div className="hidden lg:block">{sources.map((s) => <Row key={s.id} title={s.name} sub={`${s.recurring ? 'Tiap bulan, berikutnya' : 'Sekali,'} ${fmtShort(s.nextDate)}`}
        right={<span className="flex items-center gap-3">{rupiah(s.amount)}<button type="button" aria-label={`Ubah ${s.name}`} onClick={() => setEdit(s)} className="min-h-11 rounded-full bg-soft px-4 text-[13px] font-semibold text-primary hover:bg-mint">Ubah</button></span>} />)}</div>
      {edit && <SourceSheet source={edit} name={edit.name} today={today} onClose={() => setEdit(null)} />}
    </Card>
  )
}

function SourceSheet({ source, name, today, onClose }: { source: Source; name: string; today: Day; onClose: () => void }) {
  const [v, set] = useState({ amount: source.amount, nextDate: source.nextDate, recurring: source.recurring })
  const [busy, run] = useAction()
  return (
    <Sheet title={name} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Jumlah"><AmountInput value={v.amount} onChange={(amount) => set({ ...v, amount })} /></Field>
        <div><span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Masuk berikutnya</span><DateInput label={`Tanggal ${name} berikutnya`} icon={CalendarDays} value={v.nextDate} min={addDays(today, 1)} onChange={(nextDate) => set({ ...v, nextDate })} /></div>
        <div className="flex items-center justify-between"><span className="font-medium">Masuk rutin tiap bulan</span><Switch label={`${name} masuk rutin tiap bulan`} checked={v.recurring} onChange={(recurring) => set({ ...v, recurring })} /></div>
        <Button className="w-full" busy={busy} disabled={!v.amount} onClick={() => run(() => updateSource(source.id, v), () => { onClose(); toast.success(`${name} diperbarui`) })}>Simpan</Button>
      </div>
    </Sheet>
  )
}

/** Potong kotak di tengah dan kecilkan ke 128px supaya muat disimpan bersama profil. */
async function toAvatar(file: File) {
  const img = await createImageBitmap(file), side = Math.min(img.width, img.height), c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 128, 128)
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128)
  return c.toDataURL('image/jpeg', 0.8)
}

const DAYS = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab'], [0, 'Min']] as const
/** `main` = kepala halaman Akun di HP. */
export function Identity({ profile: { name, avatar }, email, main }: { profile: Profile; email: string; main?: boolean }) {
  const [saving, runPhoto] = useAction()
  const pick = async (file?: File) => {
    if (!file) return
    const data = await toAvatar(file).catch(() => null)
    if (!data) return void toast.error('Fotonya tidak bisa dibaca. Coba JPG atau PNG.')
    runPhoto(() => setAvatar(data), () => toast.success('Foto diganti'))
  }
  return (
      <div className="flex items-center gap-4">
        <Avatar name={name} src={avatar} dark={main} className="size-16 text-[26px]" />
        <div className="min-w-0 flex-1">{main ? <h1 className="truncate pt-2 text-[24px] leading-tight font-extrabold">{name}</h1> : <p className="truncate text-[18px] font-extrabold">{name}</p>}<p className="truncate text-[13px] text-muted">{email}</p>
          <div className="flex gap-4 text-[13px] font-semibold text-primary">
            <label className="flex min-h-11 cursor-pointer items-center rounded has-focus-visible:outline-2 has-focus-visible:outline-primary">{saving ? 'Sebentar…' : 'Ganti foto'}<input type="file" accept="image/*" className="sr-only" disabled={saving} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} /></label>
            {avatar && <button type="button" className="min-h-11 text-muted" disabled={saving} onClick={() => runPhoto(() => setAvatar(null), () => toast.success('Foto dihapus'))}>Hapus foto</button>}
          </div></div>
      </div>
  )
}

export function ProfileForm({ profile, busyDays, email }: { profile: Profile; busyDays: number[]; email: string }) {
  const { name, campus, study, residence } = profile
  const [v, set] = useState({ name, campus, study, residence, busyDays })
  const [busy, run] = useAction()
  return (
    <Card>
      <div className="mb-5 hidden lg:block"><Identity profile={profile} email={email} /></div>
      <CardTitle className="mb-3 lg:hidden">Profil</CardTitle>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => updateProfile(v), () => toast.success('Profil diperbarui')) }}>
        <Field label="Nama panggilan"><input required value={v.name} maxLength={40} onChange={(e) => set({ ...v, name: e.target.value })} className={inputClass} /></Field>
        <Field label="Email" className="lg:hidden"><input readOnly value={email} className={`${inputClass} bg-hint! text-muted`} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kampus"><input value={v.campus} maxLength={80} placeholder="Contoh: UNJ" onChange={(e) => set({ ...v, campus: e.target.value })} className={inputClass} /></Field>
          <Field label="Program studi · angkatan"><input value={v.study} maxLength={80} placeholder="Contoh: PTIK 2024" onChange={(e) => set({ ...v, study: e.target.value })} className={inputClass} /></Field>
        </div>
        <div><p className="mb-1.5 text-[13px] font-medium" aria-hidden>Status tinggal</p>
          <Segmented label="Status tinggal" value={v.residence ?? ''} onChange={(residence) => set({ ...v, residence: residence || null })} options={[['kos', 'Kos/merantau'], ['ortu', 'Bersama orang tua']]} />
          <p className="mt-1.5 text-[12px] text-muted">Dipakai untuk menyarankan kebutuhan wajib di Agenda Biaya, misalnya laundry dan kos.</p></div>
        <fieldset><legend className="mb-2 text-[13px] font-medium">Hari kuliah penuh</legend>
          <div className="flex flex-wrap gap-2">{DAYS.map(([d, text]) => <Chip key={d} on={v.busyDays.includes(d)} onClick={() => set({ ...v, busyDays: v.busyDays.includes(d) ? v.busyDays.filter((x) => x !== d) : [...v.busyDays, d] })}>{text}</Chip>)}</div></fieldset>
        <Button type="submit" className="w-full" busy={busy}>Simpan perubahan</Button>
      </form>
    </Card>
  )
}

export function NotificationCard({ alerts }: { alerts: Alerts }) {
  const [v, change] = useAlerts(alerts)
  const rows = [
    ['Pengingat catat harian', 'Mulai 20.00 kalau hari itu belum ada catatan', v.daily, (on: boolean) => change({ daily: on })],
    ['Peringatan anggaran', 'Saat kategori mencapai 80% dan 100%', v.warn80 || v.warn100, (on: boolean) => change({ warn80: on, warn100: on })],
    ['Agenda biaya', 'Sehari sebelum jatuh tempo', v.agenda, (on: boolean) => change({ agenda: on })],
    ['Ringkasan mingguan', 'Minggu malam, sisa uang dan agenda minggu depan', v.weekly, (on: boolean) => change({ weekly: on })],
  ] as const
  return (
    <Card>
      <CardTitle>Notifikasi</CardTitle><p className="mb-2 text-[13px] text-muted">Muncul di dalam app saat kamu membukanya, belum berupa notifikasi HP.</p>
      {rows.map(([title, sub, on, set]) => <div key={title} className="flex items-center gap-3 border-t border-line py-3 first-of-type:border-t-0"><div className="flex-1"><p className="font-semibold">{title}</p><p className="text-[12px] text-muted">{sub}</p></div><Switch label={title} checked={on} onChange={set} /></div>)}
    </Card>
  )
}

export function DataCard() {
  const [typed, setTyped] = useState<string | null>(null)
  const [busy, run] = useAction()
  return (
    <Card>
      <CardTitle>Data & privasi</CardTitle><p className="mt-1 mb-4 text-muted">Semua transaksi dicatat manual. Tidak ada rekening bank yang disambungkan.</p>
      <div className="grid grid-cols-2 gap-3">
        <a href="/ekspor" download className={buttonClass('outline', 'px-2!')}><Download size={18} aria-hidden />Ekspor CSV</a>
        <Button variant="danger" className="bg-danger-soft" onClick={() => setTyped('')}>Hapus akun</Button>
      </div>
      {typed !== null && (
        <Sheet title="Hapus akun?" onClose={() => setTyped(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(deleteAccount, () => signOut()) }}>
            <p>Akun, transaksi, anggaran, agenda, dan tabunganmu dihapus permanen. Ini tidak bisa dibatalkan, jadi ekspor dulu kalau masih butuh datanya.</p>
            <Field label="Ketik HAPUS untuk melanjutkan"><input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} className={inputClass} /></Field>
            <Button type="submit" variant="danger" className="w-full bg-danger-soft" busy={busy} disabled={typed.trim().toUpperCase() !== 'HAPUS'}>Hapus akun permanen</Button>
          </form>
        </Sheet>
      )}
    </Card>
  )
}
