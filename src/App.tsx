import { Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom'
import { Loading, Screen } from './components/layout/Screen'
import { LoadFailed } from './components/ui'
import { useSession } from './lib/session'
import { Account } from './routes/Account'
import { Channel } from './routes/Channel'
import { Chat } from './routes/Chat'
import { Gallery } from './routes/Gallery'
import { Home } from './routes/Home'
import { MyTools } from './routes/MyTools'
import { News } from './routes/News'
import { Onboarding } from './routes/Onboarding'
import { Plan } from './routes/Plan'
import { Studio } from './routes/Studio'
import { ToolGuide } from './routes/ToolGuide'
import { Welcome } from './routes/Welcome'

function Guard({ onboarding }: { onboarding?: boolean }) {
  const { status, profile, retry } = useSession()
  if (status === 'signed-out') return <Navigate to="/welcome" replace />
  if (status === 'error') return <Screen title="רגע"><LoadFailed onRetry={retry} /></Screen>
  if (status === 'loading' || !profile) return <Screen title="טעינה"><Loading /></Screen>
  if (!onboarding && !profile.onboarded_at) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

function WelcomeGate() {
  const { status } = useSession()
  return status === 'signed-out' ? <Welcome /> : <Navigate to="/" replace />
}

// A new id is a new screen: nothing from the previous one may leak in.
function ChatRoute() {
  const { id } = useParams()
  return <Chat key={id} id={id!} />
}
function ToolRoute() {
  const { slug } = useParams()
  return <ToolGuide key={slug} slug={slug!} />
}

export function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<WelcomeGate />} />
      <Route element={<Guard onboarding />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/onboarding/channel" element={<Channel />} />
      </Route>
      <Route element={<Guard />}>
        <Route path="/" element={<Home />} />
        <Route path="/chat/:id" element={<ChatRoute />} />
        <Route path="/tools/:slug" element={<ToolRoute />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/news" element={<News />} />
        <Route path="/account" element={<Account />} />
        <Route path="/account/tools" element={<MyTools />} />
        <Route path="/account/gallery" element={<Gallery />} />
        <Route path="/account/plan" element={<Plan />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
