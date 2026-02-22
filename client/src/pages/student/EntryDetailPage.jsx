import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Edit, Trash2, Clock, Calendar, MessageSquare, Loader2, Send, Tag } from 'lucide-react'
import { logbookApi } from '@/api/logbook'
import { useAuth } from '@/context/AuthContext'
import { formatDate, formatDateTime, formatHours, STATUS_BADGE_CLASS, STATUS_LABELS, SKILL_CATEGORY_COLORS, timeAgo } from '@/utils/index.js'
import { cn } from '@/utils'

export default function EntryDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [comment, setComment] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const { data: entry, isLoading } = useQuery({
    queryKey: ['logbook', id],
    queryFn: () => logbookApi.get(id).then(r => r.data),
  })

  const { data: comments, isLoading: commentsLoading } = useQuery({
    queryKey: ['logbook', id, 'comments'],
    queryFn: () => logbookApi.getComments(id).then(r => r.data.results),
  })

  const deleteMutation = useMutation({
    mutationFn: () => logbookApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries(['logbook'])
      navigate('/logbook')
    },
  })

  const commentMutation = useMutation({
    mutationFn: (content) => logbookApi.addComment(id, { content }),
    onSuccess: () => {
      setComment('')
      qc.invalidateQueries(['logbook', id, 'comments'])
    },
  })

  if (isLoading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 size={32} className="animate-spin text-brand-600" />
    </div>
  )

  if (!entry) return null

  const isOwner = user?.id === entry.student?.id

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-xl">
          <ArrowLeft size={20} />
        </button>
        {isOwner && (
          <div className="flex gap-2">
            <Link to={`/logbook/${id}/edit`} className="btn-secondary btn-sm">
              <Edit size={14} /> Edit
            </Link>
            <button onClick={() => setShowDeleteConfirm(true)} className="btn-danger btn-sm">
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {showDeleteConfirm && (
        <div className="card p-5 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 animate-slide-up">
          <p className="font-medium text-red-800 dark:text-red-300 mb-3">Delete this entry?</p>
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">This action cannot be undone.</p>
          <div className="flex gap-3">
            <button onClick={() => setShowDeleteConfirm(false)} className="btn-secondary btn-sm flex-1">Cancel</button>
            <button onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending} className="btn-danger btn-sm flex-1">
              {deleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Delete'}
            </button>
          </div>
        </div>
      )}

      {/* Entry card */}
      <div className="card p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white leading-snug">{entry.title}</h1>
          <span className={cn('badge shrink-0', STATUS_BADGE_CLASS[entry.status])}>
            {STATUS_LABELS[entry.status]}
          </span>
        </div>

        <div className="flex flex-wrap gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-gray-800">
          <div className="flex items-center gap-1.5 text-sm text-muted">
            <Calendar size={14} /> {formatDate(entry.entry_date)}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted">
            <Clock size={14} /> {formatHours(entry.hours)}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted">
            <MessageSquare size={14} /> {comments?.length || 0} comments
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none">
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{entry.description}</p>
        </div>

        {/* Skills */}
        {entry.skill_tags?.length > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-gray-800">
            <div className="flex items-center gap-2 mb-3">
              <Tag size={14} className="text-muted" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Skills practiced</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {entry.skill_tags.map(tag => (
                <span key={tag.id} className={cn('badge', SKILL_CATEGORY_COLORS[tag.category])}>
                  {tag.skill_name}
                  <span className="opacity-60">· {tag.proficiency}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Comments */}
      <div className="card p-6">
        <h3 className="section-title mb-4 flex items-center gap-2">
          <MessageSquare size={16} /> Supervisor Comments
        </h3>

        {commentsLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-gray-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-1/3" />
                  <div className="h-10 bg-slate-100 dark:bg-gray-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : comments?.length === 0 ? (
          <p className="text-sm text-muted text-center py-6">No comments yet.</p>
        ) : (
          <div className="space-y-4">
            {comments.map(c => (
              <div key={c.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center shrink-0">
                  <span className="text-brand-700 dark:text-brand-400 text-xs font-bold">
                    {c.author.first_name[0]}{c.author.last_name[0]}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{c.author.full_name}</span>
                    <span className="text-xs text-muted">{timeAgo(c.created_at)}</span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-gray-800 rounded-xl px-3 py-2.5">
                    {c.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Comment input — supervisors only */}
        {user?.role === 'supervisor' && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-gray-800">
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={3}
              className="input resize-none"
              placeholder="Leave feedback for the student..."
            />
            <div className="flex justify-end mt-2">
              <button
                onClick={() => commentMutation.mutate(comment)}
                disabled={!comment.trim() || commentMutation.isPending}
                className="btn-primary btn-sm"
              >
                {commentMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <><Send size={14} /> Comment</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
