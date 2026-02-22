import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, BookOpen, FileText, MessageSquare, Loader2 } from 'lucide-react'
import { notificationsApi } from '@/api/index.js'
import { timeAgo } from '@/utils/index.js'
import { cn } from '@/utils'

const TYPE_ICONS = {
  comment_added: MessageSquare,
  report_submitted: FileText,
  report_reviewed: FileText,
  default: Bell,
}

const TYPE_COLORS = {
  comment_added: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400',
  report_submitted: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
  report_reviewed: 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400',
  default: 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-slate-400',
}

export default function NotificationsPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list().then(r => r.data),
  })

  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markRead(),
    onSuccess: () => {
      qc.invalidateQueries(['notifications'])
      qc.invalidateQueries(['notifications-unread'])
    },
  })

  const markOne = useMutation({
    mutationFn: (id) => notificationsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries(['notifications'])
      qc.invalidateQueries(['notifications-unread'])
    },
  })

  const notifications = data?.results || []
  const unreadCount = data?.unread_count || 0

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="text-muted text-sm mt-0.5">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="btn-ghost btn-sm"
          >
            {markAllRead.isPending
              ? <Loader2 size={14} className="animate-spin" />
              : <><CheckCheck size={14} /> Mark all read</>
            }
          </button>
        )}
      </div>

      {/* List */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-slate-100 dark:divide-gray-800">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start gap-4 p-4 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-gray-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 dark:bg-gray-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center">
              <Bell size={28} className="text-slate-400" />
            </div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">No notifications yet</p>
            <p className="text-sm text-muted max-w-xs">
              You'll receive notifications when supervisors comment on your entries or review your reports.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-gray-800">
            {notifications.map((n) => {
              const Icon = TYPE_ICONS[n.notification_type] || TYPE_ICONS.default
              const colorClass = TYPE_COLORS[n.notification_type] || TYPE_COLORS.default
              return (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markOne.mutate(n.id)}
                  className={cn(
                    'flex items-start gap-4 px-5 py-4 transition-colors cursor-pointer',
                    n.is_read
                      ? 'hover:bg-slate-50 dark:hover:bg-gray-800/50'
                      : 'bg-brand-50/60 dark:bg-brand-900/10 hover:bg-brand-50 dark:hover:bg-brand-900/20'
                  )}
                >
                  {/* Icon */}
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', colorClass)}>
                    <Icon size={18} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      'text-sm',
                      n.is_read
                        ? 'text-slate-700 dark:text-slate-300'
                        : 'font-semibold text-slate-900 dark:text-white'
                    )}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-xs text-muted mt-0.5 line-clamp-2">{n.body}</p>
                    )}
                    <p className="text-xs text-muted mt-1">{timeAgo(n.created_at)}</p>
                  </div>

                  {/* Unread dot */}
                  {!n.is_read && (
                    <div className="w-2 h-2 rounded-full bg-brand-500 mt-2 shrink-0" />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
