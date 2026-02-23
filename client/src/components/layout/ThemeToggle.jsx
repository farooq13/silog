import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { cn } from '@/utils'

export default function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme()

  if (compact) {
    return (
      <button
        onClick={toggleTheme}
        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
        aria-label="Toggle theme"
      >
        {isDark
          ? <Sun size={18} className="text-amber-500" />
          : <Moon size={18} className="text-slate-500" />}
      </button>
    )
  }

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium
                 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800
                 transition-colors duration-150"
    >
      {isDark ? (
        <>
          <Sun size={16} className="text-amber-500 shrink-0" />
          Light mode
        </>
      ) : (
        <>
          <Moon size={16} className="text-slate-500 shrink-0" />
          Dark mode
        </>
      )}
    </button>
  )
}
