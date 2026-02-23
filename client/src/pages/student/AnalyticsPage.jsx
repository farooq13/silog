import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { analyticsApi } from '@/api/index.js'
import { formatDate, formatHours } from '@/utils/index.js'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts'

const COLORS = ['#16a34a', '#3b82f6', '#f97316', '#8b5cf6', '#ef4444']

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: () => analyticsApi.getDashboard().then(r => r.data),
  })

  const timeline = data?.entries_timeline?.map(d => ({
    date: formatDate(d.entry_date, 'MMM d'),
    entries: d.count,
  })) || []

  const hoursData = data?.hours_per_week?.map(d => ({
    week: formatDate(d.week, 'MMM d'),
    hours: d.total_hours,
  })) || []

  const categoryData = data?.skills_by_category?.map(d => ({
    name: d.category.replace('_', ' '),
    value: d.count,
  })) || []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Analytics</h1>
        <p className="text-muted text-sm mt-0.5">Visual insights into your SIWES journey</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Entries timeline */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="section-title mb-4">Daily activity (last 90 days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={timeline} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="entryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="entries" stroke="#16a34a" strokeWidth={2} fill="url(#entryGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Hours per week */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Hours per week</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={hoursData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [formatHours(v), 'Hours']} />
              <Bar dataKey="hours" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Skills by category */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Skills by category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                  {categoryData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-sm text-muted">No skills data yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
