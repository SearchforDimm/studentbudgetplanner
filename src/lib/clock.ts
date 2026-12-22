import 'server-only'
import { jakartaDay, jakartaTime } from './date'
import { isLocal } from './db'

/** FAKE_TODAY hanya berlaku di mode lokal, untuk E2E dan data demo. */
export function now(): Date {
  const d = new Date()
  return isLocal && process.env.FAKE_TODAY ? new Date(`${process.env.FAKE_TODAY}T${jakartaTime(d)}+07:00`) : d
}
export const today = () => jakartaDay(now())
