export const CATEGORIES = [
  { slug: 'makan', name: 'Makan & minum', kind: 'need' },
  { slug: 'jajan', name: 'Jajan & ngopi', kind: 'want' },
  { slug: 'pribadi', name: 'Kebutuhan pribadi', kind: 'need' },
  { slug: 'transport', name: 'Transport', kind: 'need' },
  { slug: 'fotokopi', name: 'Fotokopi & cetak', kind: 'need' },
  { slug: 'laundry', name: 'Laundry', kind: 'need' },
  { slug: 'iuran', name: 'Iuran organisasi', kind: 'need' },
  { slug: 'lainnya', name: 'Lainnya', kind: 'need' },
] as const
export type Slug = (typeof CATEGORIES)[number]['slug']
export const SLUGS = CATEGORIES.map((c) => c.slug) as [Slug, ...Slug[]]
export const categoryName = (s: Slug) => CATEGORIES.find((c) => c.slug === s)!.name
