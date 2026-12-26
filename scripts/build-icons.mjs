// Renders the PNG app icons from public/icon.svg. Needs Playwright with Chromium.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const svg = readFileSync('public/icon.svg', 'utf8')
const square = svg.replace(' rx="15"', '') // the phone applies its own mask
const browser = await chromium.launch()
for (const [file, size, source] of [
  ['icon-192.png', 192, svg], ['icon-512.png', 512, svg], ['icon-maskable-512.png', 512, square], ['apple-touch-icon.png', 180, square],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${source}`)
  await page.screenshot({ path: `public/${file}`, omitBackground: true })
}
await browser.close()
