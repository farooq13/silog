import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Users, AlertCircle, CheckCircle, Clock, ChevronRight, BookOpen } from 'lucide-react'
import { supervisorApi } from '@/api/index.js'
import { formatDate } from '@/utils/index.js'
import { cn } from '@/utils'

export default function SupervisorDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['supervisor', 'students'],
    queryFn: () => supervisorApi.getStudents().then(r => r.data),
  })

  const students = data?.students || []
  const needsAttention = students.filter(s => s.stats.needs_attention)
  const active = students.filter(s => !s.stats.needs_attention)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">My Students</h1>
        <p className="text-muted text-sm mt-0.5">{data?.total_assigned || 0} students assigned to you</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{students.length}</p>
          <p className="text-xs text-muted mt-1">Total</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{active.length}</p>
          <p className="text-xs text-muted mt-1">Active</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{needsAttention.length}</p>
          <p className="text-xs text-muted mt-1">Needs attention</p>
        </div>
      </div>

      {/* Needs attention */}
      {needsAttention.length > 0 && (
        <div>
          <h3 className="section-title mb-3 flex items-center gap-2 text-red-600 dark:text-red-400">
            <AlertCircle size={16} /> Needs Attention
          </h3>
          <div className="space-y-2">
            {needsAttention.map(({ student, stats }) => (
              <StudentCard key={student.id} student={student} stats={stats} needsAttention />
            ))}
          </div>
        </div>
      )}

      {/* Active students */}
      <div>
        <h3 className="section-title mb-3 flex items-center gap-2">
          <CheckCircle size={16} className="text-green-600" /> Active Students
        </h3>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-gray-800" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-slate-100 dark:bg-gray-800 rounded w-1/3" />
                    <div className="h-3 bg-slate-100 dark:bg-gray-800 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : active.length === 0 && !isLoading ? (
          <div className="card p-10 text-center">
            <Users size={40} className="text-slate-300 mx-auto mb-3" />
            <p className="text-muted text-sm">No students assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {active.map(({ student, stats }) => (
              <StudentCard key={student.id} student={student} stats={stats} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StudentCard({ student, stats, needsAttention = false }) {
  return (
    <Link
      to={`/supervisor/students/${student.id}`}
      className={cn(
        'card-hover p-4 flex items-center gap-4',
        needsAttention && 'border-red-200 dark:border-red-800/50'
      )}
    >
      <div className={cn(
        'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
        needsAttention ? 'bg-red-100 dark:bg-red-900/30' : 'bg-brand-100 dark:bg-brand-900/30'
      )}>
        <span className={cn(
          'text-sm font-bold',
          needsAttention ? 'text-red-700 dark:text-red-400' : 'text-brand-700 dark:text-brand-400'
        )}>
          {student.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-800 dark:text-slate-200">{student.full_name}</p>
        <p className="text-xs text-muted truncate">{student.institution} · {student.matric_number || student.email}</p>
        <div className="flex gap-3 mt-1.5">
          <span className="text-xs text-muted flex items-center gap-1">
            <BookOpen size={11} /> {stats.total_entries} entries
          </span>
          <span className="text-xs text-muted flex items-center gap-1">
            <Clock size={11} /> Last: {stats.last_entry_date ? formatDate(stats.last_entry_date) : 'Never'}
          </span>
          {needsAttention && stats.days_since_last_entry && (
            <span className="text-xs text-red-500 font-medium">{stats.days_since_last_entry}d inactive</span>
          )}
        </div>
      </div>

      <ChevronRight size={16} className="text-slate-400 shrink-0" />
    </Link>
  )
}
