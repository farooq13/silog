import { Menu, Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { notificationsApi } from '@/api/index.js'
import ThemeToggle from './ThemeToggle'

export default function Topbar({ onMenuClick }) {
  const { data } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => notificationsApi.list({ page_size: 1 }),
    refetchInterval: 30000, // poll every 30s
    select: (res) => res.data.unread_count,
  })

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center px-4 sm:px-6
                        bg-white/80 dark:bg-gray-900/80 backdrop-blur-md
                        border-b border-slate-100 dark:border-gray-800 lg:hidden">
      <button
        onClick={onMenuClick}
        className="p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} className="text-slate-600 dark:text-slate-400" />
      </button>

      <div className="flex items-center gap-2 ml-3">
        <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
          <span className="text-white font-bold text-sm font-display">S</span>
        </div>
        <span className="font-display font-bold text-slate-900 dark:text-white text-lg">Silog</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle compact />
        <Link
          to="/notifications"
          className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        >
          <Bell size={20} className="text-slate-600 dark:text-slate-400" />
          {data > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-600 flex items-center justify-center">
              <span className="text-[9px] font-bold text-white">{data > 9 ? '9+' : data}</span>
            </span>
          )}
        </Link>
      </div>
    </header>
  )
}
