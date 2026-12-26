import type { Address } from '@shared/types.ts'

export type T = (m: string, f: string, n: string) => string

/** Hebrew addresses people by gender. Every string that speaks to the user goes through t(m, f, n). */
export const makeT = (address: Address = 'n'): T => (m, f, n) => ({ m, f, n })[address]
