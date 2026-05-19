import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, Loader2, Search } from 'lucide-react'
import client from '@/api/client'
import { format } from 'date-fns'

export default function ManageApplicationsPage() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchApplications()
  }, [])

  const fetchApplications = async () => {
    try {
      const { data } = await client.get('/api/v1/jobs/applications/')
      setApplications(data.data.results || data.data)
    } catch (err) {
      console.error('Failed to fetch applications', err)
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (appId, newStatus) => {
    setUpdating(appId)
    try {
      await client.patch(`/api/v1/jobs/applications/${appId}/`, { status: newStatus })
      setApplications(apps => apps.map(app => 
        app.id === appId ? { ...app, status: newStatus } : app
      ))
    } catch (err) {
      console.error('Failed to update status', err)
    } finally {
      setUpdating(null)
    }
  }

  const filteredApps = filter === 'all' 
    ? applications 
    : applications.filter(a => a.status === filter)

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Manage Applications</h1>
          <p className="text-slate-500 text-sm">Review and update applicant statuses.</p>
        </div>
        
        <select 
          value={filter} 
          onChange={(e) => setFilter(e.target.value)}
          className="input max-w-xs"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="rejected">Rejected</option>
          <option value="offer_extended">Offer Extended</option>
        </select>
      </header>

      {filteredApps.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-2xl p-12 text-center">
          <p className="text-slate-500 dark:text-slate-400">No applications found.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-gray-800/50 border-b border-slate-200 dark:border-gray-800">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Applicant</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Title</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Applied</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Documents</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-gray-800">
                {filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {app.applicant.first_name[0]}{app.applicant.last_name[0]}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white text-sm">{app.applicant.full_name}</p>
                          <p className="text-xs text-slate-500">{app.applicant.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700 dark:text-slate-300">
                      {app.job.title}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {format(new Date(app.applied_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-2">
                        {app.cv_url && (
                          <a href={app.cv_url} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline flex items-center gap-1">
                            <Download size={14} /> CV
                          </a>
                        )}
                        {app.cover_letter_url && (
                          <a href={app.cover_letter_url} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline flex items-center gap-1">
                            <Download size={14} /> Cover Letter
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={app.status}
                          onChange={(e) => updateStatus(app.id, e.target.value)}
                          disabled={updating === app.id}
                          className="text-xs py-1 px-2 pr-8 rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-slate-700 dark:text-slate-300 focus:ring-brand-500"
                        >
                          <option value="submitted">Submitted</option>
                          <option value="under_review">Under Review</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                          <option value="offer_extended">Offer Extended</option>
                        </select>
                        {updating === app.id && <Loader2 size={14} className="animate-spin text-slate-400" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
