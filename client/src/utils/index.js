// ── Class name merger ──
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// ── Date utilities ──
import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns'

export const formatDate = (date, fmt = 'MMM d, yyyy') => {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? format(d, fmt) : '—'
}

export const formatDateShort = (date) => formatDate(date, 'MMM d')
export const formatDateTime = (date) => formatDate(date, 'MMM d, yyyy · h:mm a')
export const timeAgo = (date) => {
  if (!date) return ''
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatDistanceToNow(d, { addSuffix: true })
}

export const getWeekBounds = (dateStr) => {
  const date = parseISO(dateStr)
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(date.setDate(diff))
  const sunday = new Date(date)
  sunday.setDate(monday.getDate() + 6)
  return {
    week_start: format(monday, 'yyyy-MM-dd'),
    week_end: format(sunday, 'yyyy-MM-dd'),
  }
}

// ── Number / string formatters ──
export const formatHours = (hours) => {
  const h = Number(hours)
  if (h === 1) return '1 hr'
  return `${h % 1 === 0 ? h : h.toFixed(1)} hrs`
}

export const formatNumber = (n) => new Intl.NumberFormat('en-NG').format(n)

export const STATUS_LABELS = {
  draft: 'Draft',
  published: 'Published',
  approved: 'Approved',
  pending: 'Pending',
  revision_requested: 'Revision Needed',
}

export const STATUS_BADGE_CLASS = {
  draft: 'badge-gray',
  published: 'badge-blue',
  approved: 'badge-green',
  pending: 'badge-amber',
  revision_requested: 'badge-red',
}

export const SKILL_CATEGORY_COLORS = {
  technical: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  soft_skill: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  tool: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  language_framework: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
}
