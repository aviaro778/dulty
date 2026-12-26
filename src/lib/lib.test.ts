import { matchTools, parseReply, pickWeekly, ruleBasedReply } from '@shared/catalog.ts'
import type { Tool } from '@shared/types.ts'
import { describe, expect, test } from 'vitest'
import { buildSeed } from '../../scripts/build-seed.mjs'
import seedSql from '../../supabase/seed.sql?raw'
import json from '../../supabase/seed/tools.json'
import { createDemoApi } from './api/demo'
import { normalizeEmail, normalizePhone } from './contact'
import { makeT } from './t'

const catalog = json as Tool[]
const taste = { role: null, interests: [] }
const slugs = (tools: { slug: string }[]) => tools.map((t) => t.slug)

test('t picks the chosen form of address, plural by default', () => {
  expect(['m', 'f', 'n'].map((a) => makeT(a as 'm')('תראה', 'תראי', 'תראו'))).toEqual(['תראה', 'תראי', 'תראו'])
  expect(makeT()('תראה', 'תראי', 'תראו')).toBe('תראו')
})

test.each([
  ['050-1234567', '+972501234567'],
  ['050 123 4567', '+972501234567'],
  ['+972-50-1234567', '+972501234567'],
  ['9720501234567', '+972501234567'],
  ['+1 (212) 555-0100', '+12125550100'],
  ['050-12345', null],
  ['+97250123', null],
  ['03-1234567', null],
  ['שלום', null],
])('phone %s', (input, out) => expect(normalizePhone(input)).toBe(out))

test('email', () => {
  expect(normalizeEmail(' a@b.co ')).toBe('a@b.co')
  expect(normalizeEmail('a@b')).toBeNull()
})

test('seed.sql matches tools.json', () => expect(seedSql).toBe(buildSeed()))

describe('catalog', () => {
  test('matches Hebrew words with glued prefixes', () => {
    expect(slugs(matchTools('סרטון לבר מצווה של הבן', catalog, taste))[0]).toBe('capcut')
    expect(slugs(matchTools('יש לי מסמך, אפשר לעזור בסיכום?', catalog, taste))[0]).toBe('notebooklm')
    expect(matchTools('בלה בלה', catalog, taste)).toEqual([])
  })

  test('weekly picks 3, skips known and dismissed tools, prefers interests', () => {
    const pool = ['notebooklm', 'suno', 'perplexity', 'capcut']
    expect(slugs(pickWeekly(catalog, pool, { role: null, interests: ['video'], currentTools: [] }, []))[0]).toBe('capcut')
    const picked = slugs(pickWeekly(catalog, pool, { ...taste, currentTools: ['suno'] }, ['capcut']))
    expect(picked).toHaveLength(3)
    expect(picked).not.toContain('suno')
    expect(picked).not.toContain('capcut')
  })

  test('unusable service output is rejected', () => {
    for (const bad of [null, 'x', {}, { kind: 'recommend', text: 'x', tools: [{ slug: 'nope' }] }, { kind: 'recommend', text: 'x', tools: [null] }, { kind: 'create', text: 'x' }, { kind: 'other', text: 'x' }]) {
      expect(parseReply(bad, catalog, true)).toBeNull()
    }
    expect(parseReply({ kind: 'clarify', text: 'מה?' }, catalog, false)).toBeNull()
    expect(parseReply({ kind: 'create', text: 'x', create: { template: 'constructor', description: 'y' } }, catalog, true)?.create?.template).toBe('free')
    expect(parseReply({ kind: 'recommend', text: 'x', tools: catalog }, catalog, true)?.tools).toHaveLength(3)
  })

  test('asks at most one question, then recommends', () => {
    const first = ruleBasedReply(['אני צריך עזרה'], [], catalog, taste)
    expect(first.kind).toBe('clarify')
    expect(ruleBasedReply(['אני צריך עזרה', 'לא יודע'], [first], catalog, taste).kind).toBe('recommend')
    expect(ruleBasedReply(['הזמנה ליום הולדת'], [], catalog, taste)).toMatchObject({ kind: 'create', create: { template: 'invitation' } })
    expect(ruleBasedReply(['סרטון מהתמונה שלי'], [], catalog, taste).kind).toBe('recommend')
  })
})

test('demo: credits go down by 4 and stop at zero', async () => {
  const store = new Map<string, string>()
  const api = createDemoApi({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) }, 0)
  await api.signInWithGoogle()
  const make = () => api.createImages({ id: crypto.randomUUID(), template: 'free', style: 'drawn', description: 'חתול' })
  expect((await make()).images).toHaveLength(4)
  await make()
  expect(await api.getBalance()).toBe(2)
  await expect(make()).rejects.toMatchObject({ code: 'insufficient' })
  expect(await api.getGallery()).toHaveLength(2)
})
