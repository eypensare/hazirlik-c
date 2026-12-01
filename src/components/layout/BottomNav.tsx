import {
  CalendarDays,
  Clock,
  FileText,
  LayoutGrid,
  ShieldCheck,
} from 'lucide-react'
import type { NavTab } from '../../types/portal'

interface BottomNavProps {
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  isAdmin: boolean
}

export function BottomNav({ activeTab, onSelectTab, isAdmin }: BottomNavProps) {
  const items: { id: NavTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'overview', label: 'Özet', icon: LayoutGrid },
    { id: 'calendar', label: 'Takvim', icon: CalendarDays },
    { id: 'archive', label: 'Arşiv', icon: FileText },
    { id: 'schedule', label: 'Program', icon: Clock },
    ...(isAdmin ? [{ id: 'admin' as NavTab, label: 'Yönetim', icon: ShieldCheck }] : []),
  ]

  return (
    <nav
      aria-label="Mobil alt menü"
      className="glass-bottom-nav fixed right-0 bottom-0 left-0 z-40 lg:hidden"
    >
      <div
        className={`mx-auto grid max-w-lg px-1.5 pt-1.5 pb-1.5 ${
          isAdmin ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              id={`mobile-nav-${item.id}`}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="touch-target relative flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition"
              style={{
                color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
              }}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="truncate text-[11px] leading-none font-bold">
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
