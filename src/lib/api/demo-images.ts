import { STYLES, TEMPLATES } from '@shared/types.ts'
import type { ImageRequest } from './types'

const LOOKS = [
  ['#1E44C2', '#A9BEFA', '#FFFFFF'],
  ['#EAF0FF', '#2B59E8', '#0E1525'],
  ['#0E1525', '#A9BEFA', '#FFFFFF'],
  ['#FFF4E5', '#B54708', '#0E1525'],
]

/** Drawn placeholders for demo mode. They say so on the image. */
export function demoImages(req: ImageRequest): string[] {
  const label = `${TEMPLATES[req.template].label} · ${STYLES[req.style].label}`
  return LOOKS.map(([bg, accent, ink], i) => {
    const dots = Array.from({ length: 14 }, (_, n) => {
      const x = (n * 137 + i * 61) % 480 + 16
      const y = (n * 89 + i * 43) % 190 + (n % 2 ? 16 : 300)
      return `<circle cx="${x}" cy="${y}" r="${5 + ((n + i) % 4) * 4}" fill="${accent}" opacity=".7"/>`
    }).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024"><rect width="512" height="512" fill="${bg}"/>${dots}<g text-anchor="middle" font-family="Rubik,Heebo,sans-serif" fill="${ink}"><text x="256" y="250" font-size="44" font-weight="700">${label}</text><text x="256" y="290" font-size="22">תמונת הדגמה ${i + 1}</text></g></svg>`
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}
