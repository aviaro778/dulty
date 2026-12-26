import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, type Profile, type ProfileEdit, type User } from './api'
import { makeT, type T } from './t'

interface Session {
  status: 'loading' | 'signed-out' | 'ready' | 'error'
  user: User | null
  profile: Profile | null
  balance: number
  t: T
  retry: () => void
  updateProfile: (patch: Partial<ProfileEdit>) => Promise<void>
  refreshBalance: () => Promise<void>
}

const Context = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Session['status']>('loading')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [balance, setBalance] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const current = useRef<string | null | undefined>(undefined)

  useEffect(
    () =>
      api.onUser((next) => {
        // Token refreshes report the same user again; only a real change matters.
        if (current.current === (next?.id ?? null)) return
        current.current = next?.id ?? null
        setUser(next)
        setProfile(null)
        setStatus(next ? 'loading' : 'signed-out')
      }),
    [],
  )

  useEffect(() => {
    if (!user) return
    let live = true
    setStatus('loading')
    Promise.all([api.getProfile(), api.getBalance()])
      .then(([p, b]) => {
        if (!live) return
        setProfile(p)
        setBalance(b)
        setStatus('ready')
      })
      .catch((e) => {
        console.error(e)
        if (live) setStatus('error')
      })
    return () => {
      live = false
    }
  }, [user, attempt])

  const updateProfile = useCallback(async (patch: Partial<ProfileEdit>) => setProfile(await api.updateProfile(patch)), [])
  const refreshBalance = useCallback(async () => {
    try {
      setBalance(await api.getBalance())
    } catch (e) {
      console.error(e) // the number stays as it was; the next refresh fixes it
    }
  }, [])

  const value = useMemo<Session>(
    () => ({ status, user, profile, balance, t: makeT(profile?.address), retry: () => setAttempt((n) => n + 1), updateProfile, refreshBalance }),
    [status, user, profile, balance, updateProfile, refreshBalance],
  )
  return <Context value={value}>{children}</Context>
}

export function useSession(): Session {
  const s = useContext(Context)
  if (!s) throw new Error('SessionProvider is missing')
  return s
}

/** For screens behind the guard, where a profile always exists. */
export function useMe() {
  const s = useSession()
  if (!s.profile || !s.user) throw new Error('No profile')
  return { ...s, profile: s.profile, user: s.user }
}
