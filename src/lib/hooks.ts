import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, type FeedbackValue } from './api'

export interface Loaded<T> {
  data: T | null
  failed: boolean
  reload: () => void
  setData: (data: T) => void
}

/** Loads once per key. */
export function useLoad<T>(load: () => Promise<T>, key = ''): Loaded<T> {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    setFailed(false)
    load().then(
      (d) => live && setData(d),
      (e) => {
        console.error(e)
        if (live) setFailed(true)
      },
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- "key" stands for everything load() depends on
  }, [key, attempt])
  return { data, failed, setData, reload: () => setAttempt((n) => n + 1) }
}

/** Back to the previous screen, or to a sensible parent when the app was opened here. */
export function useBack(fallback = '/') {
  const navigate = useNavigate()
  const { key } = useLocation()
  return useCallback(() => (key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1)), [key, navigate, fallback])
}

/** Saved tools, updated on screen first and put back if the save fails. */
export function useSaved() {
  const { data, setData } = useLoad(api.getSaved)
  const saved = data ?? []
  async function toggle(slug: string) {
    const on = !saved.includes(slug)
    setData(on ? [slug, ...saved] : saved.filter((s) => s !== slug))
    try {
      await api.setSaved(slug, on)
    } catch (e) {
      console.error(e)
      setData(saved)
    }
  }
  return { saved, loaded: data !== null, toggle }
}

export function useFeedback() {
  const { data, setData, failed, reload } = useLoad(api.getFeedback)
  const feedback = data ?? []
  const valueOf = (slug: string) => feedback.find((f) => f.slug === slug)?.value ?? null
  async function set(slug: string, value: FeedbackValue | null) {
    const rest = feedback.filter((f) => f.slug !== slug)
    setData(value ? [...rest, { slug, value, created_at: new Date().toISOString() }] : rest)
    try {
      await api.setFeedback(slug, value)
    } catch (e) {
      console.error(e)
      setData(feedback)
    }
  }
  return { feedback: data, valueOf, set, failed, reload }
}

/** Opens a new conversation. The first message travels in the navigation state. */
export function useStartChat() {
  const navigate = useNavigate()
  return (text: string) => navigate(`/chat/${crypto.randomUUID()}`, { state: { ask: text } })
}
