import { Image, MessageSquare, Sparkles, User } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cx } from '@/lib/cx'

const TABS = [
  { to: '/', label: 'שיחה', icon: MessageSquare },
  { to: '/news', label: 'מה חדש', icon: Sparkles },
  { to: '/studio', label: 'סטודיו', icon: Image },
  { to: '/account', label: 'החשבון שלי', icon: User },
]

export function TabBar() {
  return (
    <nav aria-label="ניווט ראשי" className="box-content grid h-tab-bar shrink-0 grid-cols-4 border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => cx('type-caption flex flex-col items-center justify-center gap-1 rounded-input whitespace-nowrap', isActive ? 'text-primary' : 'text-muted')}
        >
          <Icon size={24} strokeWidth={2} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
