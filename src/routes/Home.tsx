import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/layout/Logo'
import { Screen } from '@/components/layout/Screen'
import { Bidi, CreditPill, ExampleButton, InputBar, Tag } from '@/components/ui'
import { api } from '@/lib/api'
import { useLoad, useStartChat } from '@/lib/hooks'
import { difficultyLabel, orderedInterests } from '@/lib/options'
import { useMe } from '@/lib/session'
import { loadWeekly } from '@/lib/weekly'

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : 'ערב טוב'
}

export function Home() {
  const { profile, balance, t } = useMe()
  const navigate = useNavigate()
  const startChat = useStartChat()
  const { data } = useLoad(() => loadWeekly(profile))
  const tool = data?.tools[0]

  return (
    <Screen
      title="בית"
      tabs
      header={<><Logo />{api.demo && <Tag tone="quiet">מצב הדגמה</Tag>}<span className="ms-auto"><CreditPill balance={balance} /></span></>}
      footer={<InputBar placeholder={t('ספר לי מה אתה צריך…', 'ספרי לי מה את צריכה…', 'ספרו לי מה אתם צריכים…')} onSend={startChat} />}
    >
      <div>
        <p className="text-ink-2">{greeting()}{profile.name && `, ${profile.name}`}</p>
        <h1 className="type-h1">{t('מה תרצה לעשות היום?', 'מה תרצי לעשות היום?', 'מה תרצו לעשות היום?')}</h1>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {orderedInterests(profile.interests).map((i) => (
          <ExampleButton key={i.key} icon={i.icon} label={i.example} onClick={() => (i.to ? navigate(i.to) : startChat(i.ask!))} />
        ))}
      </div>
      {tool && (
        <Link to={`/tools/${tool.slug}`} className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-card">
          <span className="flex items-center justify-between gap-2">
            <Tag>הכלי שלך השבוע</Tag>
            <span className="type-small text-muted">{tool.price} · {difficultyLabel(tool.difficulty)}</span>
          </span>
          <span className="type-h2"><bdi>{tool.name}</bdi></span>
          <span className="text-ink-2"><Bidi>{tool.description}</Bidi></span>
          <span className="font-semibold text-primary">{t('תראה לי איך', 'תראי לי איך', 'תראו לי איך')}</span>
        </Link>
      )}
    </Screen>
  )
}
