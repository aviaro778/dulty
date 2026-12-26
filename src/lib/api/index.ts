import { createDemoApi } from './demo'
import { createLiveApi } from './live'

const url = import.meta.env.SUPABASE_URL as string | undefined
const key = import.meta.env.SUPABASE_ANON_KEY as string | undefined
const configured = /^https?:\/\//.test(url ?? '') && !!key && !key.startsWith('<')

/** Real backend when Supabase is configured, otherwise a demo that lives in this browser. */
export const api = configured ? createLiveApi(url!, key!) : createDemoApi()
export * from './types'
