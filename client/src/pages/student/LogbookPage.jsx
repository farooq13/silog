import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus, Search, SlidersHorizontal, X, BookOpen } from 'lucide-react'
import { logbookApi } from '@/api/logbook'
import { formatDate, formatHours, STATUS_BADGE_CLASS, STATUS_LABELS, SKILL_CATEGORY_COLORS } from '@/utils/index.js'
import { cn } from '@/utils'

function useDebounce(value, delay = 400) {
  const [dv, setDv] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDv(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return dv
}

export default function LogbookPage() {
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [status, setStatus] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebounce(search)
  useEffect(() => { setPage(1) }, [debouncedSearch, dateFrom, dateTo, status])

  const params = {
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(dateFrom && { date_from: dateFrom }),
    ...(dateTo && { date_to: dateTo }),
    ...(status && { status }),
    page,
  }

  const { data, isLoading } = useQuery({
    queryKey: ['logbook', 'list', params],
    queryFn: () => logbookApi.list(params).then(r => r.data),
    keepPreviousData: true,
  })

  const hasFilters = Boolean(dateFrom || dateTo || status)
  const totalPages = data ? Math.ceil(data.count / 20) : 0

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Logbook</h1>
          <p className="text-muted text-sm mt-0.5">
            {data ? `${data.count} entr${data.count === 1 ? 'y' : 'ies'}` : 'Your daily activity records'}
          </p>
        </div>
        <Link to="/logbook/new" className="btn-primary hidden sm:flex">
          <Plus size={16} /> New Entry
        </Link>
      </div>

      {/* Search + Filter bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input pl-10"
            placeholder="Search entries, skills…"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
              <X size={14} />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(f => !f)}
          className={cn('btn-secondary gap-2', (hasFilters || showFilters) && 'ring-2 ring-brand-500')}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">Filters</span>
          {hasFilters && <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />}
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="card p-4 animate-slide-up">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label">From</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">To</label>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className="input">
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="approved">Approved</option>
              </select>
            </div>
          </div>
          {hasFilters && (
            <button onClick={() => { setDateFrom(''); setDateTo(''); setStatus('') }} className="btn-ghost btn-sm mt-3 text-red-600 dark:text-red-400">
              <X size={14} /> Clear filters
            </button>
          )}
        </div>
      )}

      {/* Skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-gray-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 dark:bg-gray-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !data?.results?.length && (
        <div className="card p-12 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center">
            <BookOpen size={28} className="text-slate-400" />
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">No entries found</p>
            <p className="text-sm text-muted mt-1">
              {search || hasFilters ? 'Try adjusting your search or filters.' : 'Start logging your daily activities to build your logbook.'}
            </p>
          </div>
          {!search && !hasFilters && (
            <Link to="/logbook/new" className="btn-primary btn-sm">
              <Plus size={14} /> Create first entry
            </Link>
          )}
        </div>
      )}

      {/* Entries list */}
      {!isLoading && data?.results?.length > 0 && (
        <div className="space-y-3">
          {data.results.map(entry => (
            <Link key={entry.id} to={`/logbook/${entry.id}`} className="card-hover p-5 flex items-start gap-4 block">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                <BookOpen size={18} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3 mb-1">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 truncate">{entry.title}</h3>
                  <span className={cn('badge shrink-0', STATUS_BADGE_CLASS[entry.status])}>
                    {STATUS_LABELS[entry.status]}
                  </span>
                </div>
                <p className="text-sm text-muted mb-3 line-clamp-2">{entry.short_description}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-xs text-muted">{formatDate(entry.entry_date)}</span>
                  <span className="text-slate-300 dark:text-gray-600 text-xs">·</span>
                  <span className="text-xs text-muted">{formatHours(entry.hours)}</span>
                  {entry.comment_count > 0 && (
                    <>
                      <span className="text-slate-300 dark:text-gray-600 text-xs">·</span>
                      <span className="text-xs text-muted">{entry.comment_count} comment{entry.comment_count !== 1 ? 's' : ''}</span>
                    </>
                  )}
                  {entry.skill_tags?.slice(0, 3).map(tag => (
                    <span key={tag.id} className={cn('badge text-[10px]', SKILL_CATEGORY_COLORS[tag.category])}>
                      {tag.skill_name}
                    </span>
                  ))}
                  {entry.skill_tags?.length > 3 && (
                    <span className="text-xs text-muted">+{entry.skill_tags.length - 3} more</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => p - 1)} disabled={!data?.previous} className="btn-secondary btn-sm">Previous</button>
            <button onClick={() => setPage(p => p + 1)} disabled={!data?.next} className="btn-secondary btn-sm">Next</button>
          </div>
        </div>
      )}

      {/* Mobile FAB */}
      <Link to="/logbook/new" className="sm:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center shadow-lg hover:bg-brand-700 active:scale-95 transition-all" aria-label="New entry">
        <Plus size={24} className="text-white" />
      </Link>
    </div>
  )
}
