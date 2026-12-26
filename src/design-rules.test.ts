// The design rules that are easy to break by accident.
import { expect, test } from 'vitest'

const files = Object.entries(import.meta.glob(['./**/*.{ts,tsx,css}', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>)
const find = (pattern: RegExp, skip: RegExp = /$^/) =>
  files.filter(([f]) => !skip.test(f)).flatMap(([f, s]) => s.split('\n').flatMap((line, i) => (pattern.test(line) ? [`${f}:${i + 1} ${line.trim()}`] : [])))

test('no physical left/right classes', () => {
  expect(files.length).toBeGreaterThan(30)
  expect(find(/[\s"'`:-](left|right|pl|pr|ml|mr|text-left|text-right|rounded-[lr]|border-[lr]|rounded-[tb][lr])-?[\d[]|text-(left|right)\b|(margin|padding)-(left|right)/)).toEqual([])
})
test('no colors outside the tokens', () => {
  expect(find(/#[0-9a-f]{3,8}\b|rgba?\(/i, /tokens\.css|demo-images/)).toEqual([])
})
test('no technical words, hype or emoji in the UI', () => {
  expect(find(/פרומפט|טוקן|קרדיט|תפספס|מודל/, /\/lib\/api\//)).toEqual([])
  expect(find(/\p{Extended_Pictographic}/u)).toEqual([])
})
