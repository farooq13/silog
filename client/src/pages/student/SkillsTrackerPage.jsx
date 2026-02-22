import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '@/api/index.js'
import { Zap, TrendingUp } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { cn, SKILL_CATEGORY_COLORS } from '@/utils/index.js'

const CATEGORY_LABELS = {
  technical: 'Technical',
  soft_skill: 'Soft Skill',
  tool: 'Tool',
  language_framework: 'Language / Framework',
}

const CHART_COLORS = {
  technical: '#3b82f6',
  soft_skill: '#8b5cf6',
  tool: '#f97316',
  language_framework: '#16a34a',
}

export default function SkillsTrackerPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: () => analyticsApi.getDashboard().then(r => r.data),
  })

  const topSkills = data?.top_skills || []
  const byCategory = data?.skills_by_category || []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Skills Tracker</h1>
        <p className="text-muted text-sm mt-0.5">All skills you've documented across your logbook</p>
      </div>

      {/* Category summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {byCategory.map(cat => (
          <div key={cat.category} className="card p-4">
            <p className="text-xs text-muted">{CATEGORY_LABELS[cat.category] || cat.category}</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{cat.count}</p>
            <div className="mt-2 h-1 rounded-full bg-slate-100 dark:bg-gray-700 overflow-hidden">
              <div className="h-full rounded-full" style={{
                width: `${Math.min((cat.count / (topSkills.length || 1)) * 100, 100)}%`,
                background: CHART_COLORS[cat.category] || '#6b7280'
              }} />
            </div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      {topSkills.length > 0 && (
        <div className="card p-5">
          <h3 className="section-title mb-5 flex items-center gap-2">
            <TrendingUp size={16} className="text-brand-600" />
            Top Skills (by frequency)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topSkills} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="skill_name" width={130} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: 'var(--tw-bg-opacity)',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  fontSize: '12px'
                }}
                formatter={(val) => [`${val} entries`, 'Count']}
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {topSkills.map((entry, index) => (
                  <Cell key={index} fill={CHART_COLORS[entry.category] || '#16a34a'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Full skill list */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-gray-800">
          <h3 className="section-title flex items-center gap-2">
            <Zap size={16} className="text-brand-600" />
            All Skills
          </h3>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-3">
                <div className="h-4 bg-slate-100 dark:bg-gray-800 rounded flex-1" />
                <div className="w-8 h-4 bg-slate-100 dark:bg-gray-800 rounded" />
              </div>
            ))}
          </div>
        ) : topSkills.length === 0 ? (
          <div className="p-10 text-center">
            <Zap size={32} className="text-slate-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-muted text-sm">No skills tracked yet.</p>
            <p className="text-xs text-muted mt-1">Add skill tags when creating logbook entries.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-gray-800">
            {topSkills.map((skill, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-3">
                <span className={cn('badge text-xs', SKILL_CATEGORY_COLORS[skill.category])}>
                  {CATEGORY_LABELS[skill.category] || skill.category}
                </span>
                <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-200">{skill.skill_name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-gray-700">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.min((skill.count / (topSkills[0]?.count || 1)) * 100, 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted w-16 text-right">{skill.count} {skill.count === 1 ? 'entry' : 'entries'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
