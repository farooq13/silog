import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, BookOpen, Clock, Zap, TrendingUp, ChevronRight, AlertCircle } from 'lucide-react'
import { analyticsApi } from '@/api/index.js'
import { logbookApi } from '@/api/logbook'
import { useAuth } from '@/context/AuthContext'
import { formatDate, formatHours, STATUS_BADGE_CLASS, STATUS_LABELS } from '@/utils/index.js'
import { cn } from '@/utils'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'

function StatCard({ icon: Icon, label, value, sub, color = 'brand' }) {
  const colors = {
    brand: 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400',
    amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  }

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{value}</p>
          {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colors[color])}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  )
}

function ProgressRing({ pct }) {
  const r = 54, c = 2 * Math.PI * r
  const offset = c - (pct / 100) * c
  return (
    <div className="relative w-36 h-36">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="currentColor" className="text-slate-100 dark:text-gray-800" strokeWidth="10" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="currentColor" className="text-brand-500" strokeWidth="10"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-900 dark:text-white">{pct}%</span>
        <span className="text-xs text-muted">complete</span>
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 rounded-xl px-3 py-2 shadow-lg text-xs">
        <p className="text-muted mb-1">{label}</p>
        <p className="font-semibold text-slate-900 dark:text-white">{payload[0].value} entries</p>
      </div>
    )
  }
  return null
}

export default function StudentDashboard() {
  const { user } = useAuth()

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: () => analyticsApi.getDashboard().then(r => r.data),
  })

  const { data: recentEntries } = useQuery({
    queryKey: ['logbook', 'recent'],
    queryFn: () => logbookApi.list({ page_size: 5 }).then(r => r.data.results),
  })

  const summary = analytics?.summary
  const chartData = analytics?.entries_timeline?.map(d => ({
    date: formatDate(d.entry_date, 'MMM d'),
    count: d.count,
  })) || []

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title">Good morning, {user?.first_name} </h1>
          <p className="text-muted mt-1">Here's how your SIWES programme is going</p>
        </div>
        <Link to="/logbook/new" className="btn-primary hidden sm:flex">
          <Plus size={16} /> New entry
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Total entries" value={isLoading ? '—' : summary?.total_entries ?? 0} sub="All time" color="brand" />
        <StatCard icon={Clock} label="Hours logged" value={isLoading ? '—' : formatHours(summary?.total_hours ?? 0)} sub="All time" color="amber" />
        <StatCard icon={Zap} label="Skills tagged" value={isLoading ? '—' : analytics?.top_skills?.length ?? 0} sub="Unique skills" color="blue" />
        <StatCard icon={TrendingUp} label="Published" value={isLoading ? '—' : summary?.published_entries ?? 0} sub="Submitted entries" color="purple" />
      </div>

      {/* Progress + chart row */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* SIWES progress */}
        <div className="card p-6 flex flex-col items-center justify-center gap-4">
          <ProgressRing pct={summary?.progress_pct ?? 0} />
          <div className="text-center">
            <p className="font-semibold text-slate-800 dark:text-white">SIWES Progress</p>
            <p className="text-xs text-muted mt-1">
              {formatDate(summary?.siwes_start)} — {formatDate(summary?.siwes_end)}
            </p>
          </div>
        </div>

        {/* Activity chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Entries (last 90 days)</h3>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-100 dark:text-gray-800" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'currentColor' }} className="text-slate-400" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="count" stroke="#16a34a" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: '#16a34a' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex flex-col items-center justify-center text-muted gap-2">
              <BookOpen size={32} className="opacity-30" />
              <p className="text-sm">Start logging to see your activity chart</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent entries */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-gray-800">
          <h3 className="section-title">Recent Entries</h3>
          <Link to="/logbook" className="text-sm text-brand-600 dark:text-brand-400 font-medium hover:underline flex items-center gap-1">
            View all <ChevronRight size={14} />
          </Link>
        </div>

        {!recentEntries?.length ? (
          <div className="p-8 flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center">
              <BookOpen size={24} className="text-slate-400" />
            </div>
            <p className="font-medium text-slate-700 dark:text-slate-300">No entries yet</p>
            <p className="text-sm text-muted max-w-xs">Start documenting your daily activities to build your SIWES logbook.</p>
            <Link to="/logbook/new" className="btn-primary btn-sm mt-1">
              <Plus size={14} /> Create first entry
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-gray-800">
            {recentEntries.map(entry => (
              <Link
                key={entry.id}
                to={`/logbook/${entry.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                  <BookOpen size={16} className="text-brand-600 dark:text-brand-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{entry.title}</p>
                  <p className="text-xs text-muted mt-0.5">{formatDate(entry.entry_date)} · {formatHours(entry.hours)}</p>
                </div>
                <span className={cn('badge shrink-0', STATUS_BADGE_CLASS[entry.status])}>
                  {STATUS_LABELS[entry.status]}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Mobile FAB */}
      <Link
        to="/logbook/new"
        className="sm:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center shadow-lg hover:bg-brand-700 transition-colors"
        aria-label="New entry"
      >
        <Plus size={24} className="text-white" />
      </Link>
    </div>
  )
}
