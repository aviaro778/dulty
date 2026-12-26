import type { Reply, Tool } from '@shared/types.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BackButton, Loading, Screen } from '@/components/layout/Screen'
import { Button, ChatBubble, CompactToolCard, CreditPill, FeedbackButtons, InputBar, LoadFailed, Notice, RecommendedToolCard, TypingBubble } from '@/components/ui'
import { api, ApiError, type Message } from '@/lib/api'
import { useBack, useLoad, useSaved } from '@/lib/hooks'
import { useMe } from '@/lib/session'
import type { T } from '@/lib/t'

export function Chat({ id }: { id: string }) {
  const { balance, t } = useMe()
  const location = useLocation()
  const navigate = useNavigate()
  const back = useBack()
  const tools = useLoad(api.getTools)
  const { saved, toggle } = useSaved()

  const [messages, setMessages] = useState<Message[] | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<'load' | 'send' | 'limit' | null>(null)
  const started = useRef(false)
  const lastQuestion = useRef<HTMLDivElement>(null)

  const send = useCallback(async (text: string) => {
    setPending(text)
    setError(null)
    try {
      const answer = await api.sendMessage(id, text)
      setMessages((m) => [...(m ?? []), { id: -answer.id, role: 'user', content: text, reply: null, helpful: null }, answer])
      setPending(null)
    } catch (e) {
      console.error(e)
      setError(e instanceof ApiError && e.code === 'daily_limit' ? 'limit' : 'send')
    }
  }, [id])

  const load = useCallback(async () => {
    setError(null)
    try {
      setMessages(await api.getMessages(id))
    } catch (e) {
      console.error(e)
      setError('load')
    }
  }, [id])

  useEffect(() => {
    if (started.current) return
    started.current = true
    const ask = (location.state as { ask?: string } | null)?.ask
    if (!ask) return void load()
    // Clear the state, so refreshing the page does not ask again.
    navigate('.', { replace: true, state: null })
    setMessages([])
    void send(ask)
  }, [load, location.state, navigate, send])

  // Keep the latest question at the top, with its answer below it.
  useEffect(() => {
    lastQuestion.current?.scrollIntoView({ block: 'start' })
  }, [messages, pending])

  async function rate(message: Message, helpful: boolean) {
    const set = (value: boolean | null) => setMessages((list) => list!.map((m) => (m.id === message.id ? { ...m, helpful: value } : m)))
    set(helpful)
    try {
      await api.rateMessage(message.id, helpful)
    } catch (e) {
      console.error(e)
      set(message.helpful)
    }
  }

  const title = messages?.[0]?.content ?? pending ?? 'שיחה'
  const lastAnswer = messages?.findLast((m) => m.reply?.kind === 'recommend' || m.reply?.kind === 'create')?.id
  const lastUser = messages?.findLast((m) => m.role === 'user')?.id

  return (
    <Screen
      title="שיחה"
      header={<><BackButton onClick={back} /><h1 className="type-body min-w-0 flex-1 truncate font-semibold!">{title}</h1><CreditPill balance={balance} /></>}
      footer={<InputBar placeholder="אפשר לשאול עוד…" busy={pending !== null && !error} onSend={send} />}
    >
      {tools.failed && <LoadFailed onRetry={tools.reload} />}
      {error === 'load' && <LoadFailed onRetry={load} />}
      {!messages && !error && <Loading />}
      {messages?.length === 0 && !pending && (
        <p className="py-8 text-center text-ink-2">{t('כאן מתחילה שיחה חדשה. כתוב לי מה אתה צריך.', 'כאן מתחילה שיחה חדשה. כתבי לי מה את צריכה.', 'כאן מתחילה שיחה חדשה. כתבו לי מה אתם צריכים.')}</p>
      )}
      <div role="log" aria-label="השיחה" className="flex flex-col gap-3">
        {messages?.map((m) =>
          m.reply ? (
            <Answer key={m.id} reply={m.reply} tools={tools.data ?? []} t={t} current={m.id === lastAnswer}>
              {(first) => (
                <FeedbackButtons helpful={m.helpful} t={t} onRate={(v) => rate(m, v)} saved={!!first && saved.includes(first)} onSave={first ? () => toggle(first) : undefined} />
              )}
            </Answer>
          ) : (
            <div key={m.id} ref={m.id === lastUser && !pending ? lastQuestion : undefined} className="flex scroll-mt-2 flex-col">
              <ChatBubble from="user">{m.content}</ChatBubble>
            </div>
          ),
        )}
        {pending && <div ref={lastQuestion} className="flex scroll-mt-2 flex-col"><ChatBubble from="user">{pending}</ChatBubble></div>}
        {pending && !error && <TypingBubble />}
      </div>
      {error === 'send' && <Notice action="לנסות שוב" onAction={() => pending && void send(pending)}>משהו השתבש. ההודעה שלך עדיין כאן.</Notice>}
      {error === 'limit' && <Notice>דיברנו הרבה היום. אפשר להמשיך מחר, והשיחה תחכה כאן.</Notice>}
    </Screen>
  )
}

interface AnswerProps {
  reply: Reply
  tools: Tool[]
  t: T
  /** The newest answer holds the screen's primary button. */
  current: boolean
  children: (firstTool: string | null) => React.ReactNode
}

function Answer({ reply, tools, t, current, children }: AnswerProps) {
  const listed = reply.tools.flatMap(({ slug, reason }) => {
    const tool = tools.find((x) => x.slug === slug)
    return tool ? [{ tool, reason }] : []
  })
  const [first, ...rest] = reply.kind === 'recommend' ? listed : [undefined, ...listed]
  return (
    <>
      <ChatBubble from="dulty">{reply.text}</ChatBubble>
      {reply.create && (
        <Button to="/studio" state={{ template: reply.create.template, description: reply.create.description }} variant={current ? 'primary' : 'secondary'}>
          ליצור כאן, בסטודיו
        </Button>
      )}
      {first && <RecommendedToolCard tool={first.tool} reason={first.reason} t={t} primary={current} />}
      {rest.map((x) => x && <CompactToolCard key={x.tool.slug} tool={x.tool} reason={x.reason} />)}
      {(reply.kind === 'recommend' || reply.kind === 'create') && children(listed[0]?.tool.slug ?? null)}
    </>
  )
}
