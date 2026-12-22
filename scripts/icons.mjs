// Membuat ikon PWA: node scripts/icons.mjs
import sharp from 'sharp'
const svg = (pad, r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="${r}" fill="#2f5241"/><g transform="translate(${pad} ${pad}) scale(${(24 - 2 * pad) / 24})" fill="none" stroke="#fdfcf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></g></svg>`)
const png = (s, size, out) => sharp(s, { density: 72 * (size / 24) }).resize(size).png().toFile(out)
await Promise.all([png(svg(5, 5.5), 192, 'public/icon-192.png'), png(svg(5, 5.5), 512, 'public/icon-512.png'), png(svg(6.5, 0), 512, 'public/icon-maskable-512.png'), png(svg(5, 0), 180, 'src/app/apple-icon.png'), png(svg(5, 5.5), 64, 'src/app/icon.png')])
