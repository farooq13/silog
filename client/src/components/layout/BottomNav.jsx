import { NavLink } from 'react-router-dom'
import { LayoutDashboard, BookOpen, BarChart3, Zap, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/utils'

const studentItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/logbook', icon: BookOpen, label: 'Logbook' },
  { to: '/skills', icon: Zap, label: 'Skills' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
]

const supervisorItems = [
  { to: '/supervisor', icon: Users, label: 'Students' },
]

export default function BottomNav() {
  const { user } = useAuth()
  const items = user?.role === 'supervisor' ? supervisorItems : studentItems

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30
                    bg-white/95 dark:bg-gray-900/95 backdrop-blur-md
                    border-t border-slate-100 dark:border-gray-800
                    safe-area-inset-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 px-4 py-2 rounded-xl min-w-0 flex-1 transition-all duration-150',
                isActive
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className={cn(
                  'p-1.5 rounded-xl transition-all duration-150',
                  isActive ? 'bg-brand-50 dark:bg-brand-900/40' : ''
                )}>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 1.75} />
                </div>
                <span className={cn('text-[10px] font-medium truncate', isActive ? 'font-semibold' : '')}>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
