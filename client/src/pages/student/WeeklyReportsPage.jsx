import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Plus, Loader2, CheckCircle, AlertCircle, Clock } from 'lucide-react'
import { logbookApi } from '@/api/logbook'
import { formatDate, STATUS_BADGE_CLASS, STATUS_LABELS } from '@/utils/index.js'
import { cn } from '@/utils'
import { getWeekBounds } from '@/utils/index.js'

export default function WeeklyReportsPage() {
  const qc = useQueryClient()
  const today = new Date().toISOString().split('T')[0]
  const thisWeek = getWeekBounds(today)

  const { data, isLoading } = useQuery({
    queryKey: ['weekly-reports'],
    queryFn: () => logbookApi.getWeeklyReports().then(r => r.data.results),
  })

  const submit = useMutation({
    mutationFn: () => logbookApi.submitWeeklyReport(thisWeek),
    onSuccess: () => qc.invalidateQueries(['weekly-reports']),
  })

  const statusIcon = {
    pending: Clock,
    approved: CheckCircle,
    revision_requested: AlertCircle,
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Weekly Reports</h1>
          <p className="text-muted text-sm mt-0.5">Submit weekly summaries for supervisor review</p>
        </div>
        <button
          onClick={() => submit.mutate()}
          disabled={submit.isPending}
          className="btn-primary"
        >
          {submit.isPending ? <Loader2 size={16} className="animate-spin" /> : <><Plus size={16} /> Submit this week</>}
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-slate-100 dark:bg-gray-800 rounded w-1/2 mb-2" />
              <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : !data?.length ? (
        <div className="card p-10 text-center">
          <FileText size={40} className="text-slate-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">No reports yet</p>
          <p className="text-sm text-muted mt-1">Submit your first weekly report when you're ready.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map(report => {
            const Icon = statusIcon[report.status] || Clock
            return (
              <div key={report.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center',
                      report.status === 'approved' ? 'bg-green-100 dark:bg-green-900/40'
                        : report.status === 'revision_requested' ? 'bg-red-100 dark:bg-red-900/40'
                          : 'bg-amber-100 dark:bg-amber-900/40'
                    )}>
                      <Icon size={18} className={
                        report.status === 'approved' ? 'text-green-600 dark:text-green-400'
                          : report.status === 'revision_requested' ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                      } />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        Week of {formatDate(report.week_start)}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {report.entry_count} entries · {report.total_hours} hrs
                      </p>
                    </div>
                  </div>
                  <span className={cn('badge', STATUS_BADGE_CLASS[report.status])}>
                    {STATUS_LABELS[report.status]}
                  </span>
                </div>

                {report.latest_review?.note && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-gray-800">
                    <p className="text-xs text-muted mb-1">Supervisor feedback:</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{report.latest_review.note}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
