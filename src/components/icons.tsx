import { Bus, CalendarClock, Coffee, Ellipsis, GraduationCap, Printer, Shirt, ShoppingBasket, Tag, Users, Utensils, type LucideIcon } from 'lucide-react'
import type { Slug } from '@/lib/categories'
import type { ObligationSource } from '@/lib/runway/runway'

export const CATEGORY_ICON: Record<Slug, LucideIcon> = {
  makan: Utensils, jajan: Coffee, pribadi: ShoppingBasket, transport: Bus, fotokopi: Printer, laundry: Shirt, iuran: Users, lainnya: Ellipsis,
}
export const SOURCE_ICON: Record<ObligationSource, LucideIcon> = { routine: CalendarClock, academic: GraduationCap, organization: Users, planned: Tag }
export const SOURCE_LABEL: Record<ObligationSource, string> = { routine: 'Rutin', academic: 'Kalender akademik', organization: 'Kegiatan organisasi', planned: 'Rencana beli' }
