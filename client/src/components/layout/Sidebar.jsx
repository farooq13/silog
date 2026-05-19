import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, BarChart3, Zap,
  FileText, Users, LogOut, X, BookMarked,
  Bell, User, ChevronRight, Award, Briefcase
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/utils'
import ThemeToggle from './ThemeToggle'

const studentNav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/logbook', icon: BookOpen, label: 'Logbook' },
  { to: '/skills', icon: Zap, label: 'Skills' },
  { to: '/jobs', icon: Briefcase, label: 'Job Board' },
  { to: '/jobs/tracker', icon: BookMarked, label: 'Job Tracker' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/weekly-reports', icon: FileText, label: 'Weekly Reports' },
  { to: '/recommendations', icon: Award, label: 'Recommendations' },
]

const supervisorNav = [
  { to: '/supervisor', icon: Users, label: 'My Students' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/supervisor/recommendations', icon: Award, label: 'Recommendations' },
]

const companyNav = [
  { to: '/company', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/company/post-job', icon: Briefcase, label: 'Post a Job' },
  { to: '/company/applications', icon: Users, label: 'Applications' },
]

const sharedNav = [
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
]

function NavItem({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group',
          isActive
            ? 'bg-brand-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800 hover:text-slate-900 dark:hover:text-white'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={18} className={cn('shrink-0', isActive ? 'text-white' : 'text-slate-500 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300')} />
          <span className="truncate">{label}</span>
          {isActive && <ChevronRight size={14} className="ml-auto text-white/70" />}
        </>
      )}
    </NavLink>
  )
}

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const navItems = user?.role === 'supervisor' ? supervisorNav : user?.role === 'company' ? companyNav : studentNav

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-50 h-full w-[260px] flex flex-col',
        'bg-white dark:bg-gray-900 border-r border-slate-100 dark:border-gray-800',
        'transition-transform duration-300 ease-out lg:translate-x-0',
        open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm">
              <BookMarked size={18} className="text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white">Silog</span>
              <p className="text-xs text-slate-400 dark:text-slate-500 -mt-0.5">SIWES Platform</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden btn-ghost p-1.5 rounded-lg"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* User pill */}
        <div className="px-4 py-4">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-gray-800">
            <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center shrink-0">
              <span className="text-brand-700 dark:text-brand-400 text-sm font-bold">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{user?.full_name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-thin">
          <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-600 uppercase tracking-wider px-3 mb-2">
            {user?.role === 'supervisor' ? 'Supervision' : user?.role === 'company' ? 'Recruiting' : 'My SIWES'}
          </p>
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} onClick={onClose} />
          ))}

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-gray-800">
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-600 uppercase tracking-wider px-3 mb-2">Account</p>
            {sharedNav
              .filter(item => !(user?.role === 'supervisor' && item.to === '/notifications'))
              .map((item) => (
                <NavItem key={item.to} {...item} onClick={onClose} />
              ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-slate-100 dark:border-gray-800 space-y-2">
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium
                       text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20
                       transition-colors duration-150"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
