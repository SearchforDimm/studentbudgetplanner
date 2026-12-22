import 'server-only'
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { cookies } from 'next/headers'
import { db } from './db'

// Pengganti Supabase Auth untuk mode lokal saja.
const COOKIE = 'sbp_session'
const WEEK = 7 * 86_400

async function secret() {
  await db() // memastikan folder data ada
  const file = path.join(process.cwd(), process.env.LOCAL_DATA_DIR || '.data', 'secret')
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'))
  return readFileSync(file, 'utf8')
}
async function sign(kind: string, id: string, seconds: number) {
  const body = `${kind}.${id}.${Math.floor(Date.now() / 1000) + seconds}`
  return `${body}.${createHmac('sha256', await secret()).update(body).digest('hex')}`
}
async function verify(kind: string, token = '') {
  const [k, id, exp, mac] = token.split('.')
  const good = createHmac('sha256', await secret()).update(`${k}.${id}.${exp}`).digest()
  const given = Buffer.from(mac ?? '', 'hex')
  return given.length === good.length && timingSafeEqual(given, good) && k === kind && Number(exp) > Date.now() / 1000 ? id : null
}
const hash = (pw: string, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(pw, salt, 32).toString('hex')}`

type Row = { id: string; email: string; pw: string; name: string | null }
const find = async (col: 'id' | 'email', v: string) =>
  (await (await db()).tx((q) => q<Row>(`select id::text, email, encrypted_password pw, raw_user_meta_data->>'name' "name" from auth.users where ${col}::text = $1`, [v])))[0]

async function start(id: string) {
  (await cookies()).set(COOKIE, await sign('session', id, WEEK), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: WEEK })
}

export const localAuth = {
  async user() {
    const id = await verify('session', (await cookies()).get(COOKIE)?.value)
    const u = id ? await find('id', id) : null
    return u ? { id: u.id, email: u.email, name: u.name } : null
  },
  async signIn(email: string, password: string) {
    const u = await find('email', email)
    const [salt, digest] = (u?.pw ?? hash('-')).split(':')
    if (!timingSafeEqual(scryptSync(password, salt, 32), Buffer.from(digest, 'hex')) || !u) return false
    await start(u.id)
    return true
  },
  async signUp(email: string, password: string, name: string) {
    if (await find('email', email)) return false
    const [u] = await (await db()).tx((q) => q<{ id: string }>(
      'insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1, $2, $3::text::jsonb) returning id::text', [email, hash(password), JSON.stringify({ name })]))
    await start(u.id)
    return true
  },
  async signOut() { (await cookies()).delete(COOKIE) },
  async resetToken(email: string) {
    const u = await find('email', email)
    return u ? sign('reset', u.id, 3600) : null
  },
  async startReset(token: string) {
    const id = await verify('reset', token)
    if (id) await start(id)
    return !!id
  },
  async setPassword(id: string, password: string) {
    await (await db()).tx((q) => q('update auth.users set encrypted_password = $2 where id = $1::text::uuid', [id, hash(password)]))
  },
}
