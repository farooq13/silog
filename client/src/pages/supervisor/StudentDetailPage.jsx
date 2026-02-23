import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react'
import { supervisorApi, supervisorApi as supApi } from '@/api/index.js'
import { logbookApi } from '@/api/logbook'
import { formatDate, formatHours, STATUS_BADGE_CLASS, STATUS_LABELS, SKILL_CATEGORY_COLORS } from '@/utils/index.js'
import { cn } from '@/utils'
import { useState } from 'react'

export default function StudentDetailPage() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [reviewNote, setReviewNote] = useState('')
  const [reviewingReport, setReviewingReport] = useState(null)

  const { data: logbook, isLoading } = useQuery({
    queryKey: ['supervisor', 'student-logbook', studentId],
    queryFn: () => supervisorApi.getStudentLogbook(studentId).then(r => r.data.results),
  })

  const { data: pendingReports } = useQuery({
    queryKey: ['supervisor', 'pending-reports'],
    queryFn: () => supApi.getPendingReports().then(r => r.data.results),
    select: (reports) => reports?.filter(r => r.student?.id === studentId) || [],
  })

  const reviewMutation = useMutation({
    mutationFn: ({ id, action }) => logbookApi.reviewReport(id, { action, note: reviewNote }),
    onSuccess: () => {
      setReviewingReport(null)
      setReviewNote('')
      qc.invalidateQueries(['supervisor', 'pending-reports'])
    },
  })

  return (
    <div className="space-y-5 animate-fade-in">
      <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-xl">
        <ArrowLeft size={20} />
      </button>

      {/* Pending reports */}
      {pendingReports?.length > 0 && (
        <div className="card p-5 border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/10">
          <h3 className="font-semibold text-amber-800 dark:text-amber-300 mb-3 flex items-center gap-2">
            <Clock size={16} /> {pendingReports.length} Pending Report{pendingReports.length > 1 ? 's' : ''}
          </h3>
          {pendingReports.map(report => (
            <div key={report.id} className="bg-white dark:bg-gray-900 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-medium text-slate-800 dark:text-slate-200">Week of {formatDate(report.week_start)}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setReviewingReport(report.id); }}
                    className="btn-secondary btn-sm text-green-600"
                  >
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button
                    onClick={() => { setReviewingReport(report.id + '_rev'); }}
                    className="btn-secondary btn-sm text-red-600"
                  >
                    <XCircle size={14} /> Revise
                  </button>
                </div>
              </div>
              {(reviewingReport === report.id || reviewingReport === report.id + '_rev') && (
                <div className="mt-3 space-y-2">
                  <textarea
                    value={reviewNote}
                    onChange={e => setReviewNote(e.target.value)}
                    className="input resize-none text-sm"
                    rows={2}
                    placeholder={reviewingReport === report.id ? 'Optional approval note...' : 'Explain what needs revision (required)...'}
                  />
                  <div className="flex gap-2">
                    <button onClick={() => setReviewingReport(null)} className="btn-ghost btn-sm">Cancel</button>
                    <button
                      onClick={() => reviewMutation.mutate({
                        id: report.id,
                        action: reviewingReport === report.id ? 'approved' : 'revision_requested'
                      })}
                      disabled={reviewMutation.isPending}
                      className={cn('btn-sm', reviewingReport === report.id ? 'btn-primary' : 'btn-danger')}
                    >
                      {reviewMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Student logbook */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-gray-800">
          <h3 className="section-title">Student Logbook ({logbook?.length || 0} entries)</h3>
        </div>
        {isLoading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-slate-100 dark:bg-gray-800 rounded-xl animate-pulse" />)}
          </div>
        ) : !logbook?.length ? (
          <div className="p-10 text-center">
            <BookOpen size={32} className="text-slate-300 mx-auto mb-3" />
            <p className="text-muted text-sm">No entries yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-gray-800">
            {logbook.map(entry => (
              <div key={entry.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="font-medium text-slate-800 dark:text-slate-200">{entry.title}</p>
                  <span className={cn('badge shrink-0', STATUS_BADGE_CLASS[entry.status])}>
                    {STATUS_LABELS[entry.status]}
                  </span>
                </div>
                <p className="text-xs text-muted mb-2">{formatDate(entry.entry_date)} · {formatHours(entry.hours)}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{entry.short_description}</p>
                {entry.skill_tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {entry.skill_tags.slice(0, 4).map(tag => (
                      <span key={tag.id} className={cn('badge text-[10px]', SKILL_CATEGORY_COLORS[tag.category])}>
                        {tag.skill_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
