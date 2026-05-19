import { useState, useEffect } from 'react'
import { Briefcase, Bookmark, Bell, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react'
import client from '@/api/client'
import { format } from 'date-fns'

function StatusBadge({ status }) {
  const styles = {
    submitted: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
    under_review: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
    shortlisted: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400',
    rejected: 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400',
    offer_extended: 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400',
  }
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${styles[status]}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export default function ApplicationsTracker() {
  const [activeTab, setActiveTab] = useState('applications') // 'applications', 'saved', 'alerts'
  
  const [applications, setApplications] = useState([])
  const [savedJobs, setSavedJobs] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [appsRes, savedRes, alertsRes] = await Promise.all([
        client.get('/api/v1/jobs/applications/'),
        client.get('/api/v1/jobs/saved/'),
        client.get('/api/v1/jobs/alerts/')
      ])
      setApplications(appsRes.data.data.results || appsRes.data.data)
      setSavedJobs(savedRes.data.data.results || savedRes.data.data)
      setAlerts(alertsRes.data.data.results || alertsRes.data.data)
    } catch (err) {
      console.error('Failed to fetch tracker data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAlert = async (e) => {
    e.preventDefault()
    const form = e.target
    const data = {
      name: form.name.value,
      keywords: form.keywords.value,
      job_type: form.job_type.value || null,
      frequency: form.frequency.value,
    }
    
    try {
      const res = await client.post('/api/v1/jobs/alerts/', data)
      setAlerts([res.data.data || res.data, ...alerts])
      form.reset()
    } catch (err) {
      console.error('Failed to create alert', err)
    }
  }

  const toggleAlertStatus = async (alertId, isActive) => {
    try {
      await client.patch(`/api/v1/jobs/alerts/${alertId}/`, { is_active: !isActive })
      setAlerts(alerts.map(a => a.id === alertId ? { ...a, is_active: !isActive } : a))
    } catch (err) {
      console.error('Failed to toggle alert', err)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="mb-6">
        <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white">Job Tracker</h1>
        <p className="text-slate-500 mt-2">Manage your applications, saved jobs, and email alerts.</p>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-gray-800">
        <button 
          onClick={() => setActiveTab('applications')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'applications' ? 'border-brand-600 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
        >
          <div className="flex items-center gap-2"><Briefcase size={16} /> Applications</div>
        </button>
        <button 
          onClick={() => setActiveTab('saved')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'saved' ? 'border-brand-600 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
        >
          <div className="flex items-center gap-2"><Bookmark size={16} /> Saved Jobs</div>
        </button>
        <button 
          onClick={() => setActiveTab('alerts')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'alerts' ? 'border-brand-600 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
        >
          <div className="flex items-center gap-2"><Bell size={16} /> Alerts</div>
        </button>
      </div>

      <div className="pt-4">
        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800">
                <Briefcase className="mx-auto h-10 w-10 text-slate-400 mb-3" />
                <p className="text-slate-500">You haven't applied to any jobs yet.</p>
              </div>
            ) : (
              applications.map(app => (
                <div key={app.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-slate-200 dark:border-gray-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">{app.job.title}</h3>
                    <p className="text-slate-500 text-sm mt-0.5">{app.job.company.company_name}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Clock size={14} /> Applied on {format(new Date(app.applied_at), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                  <div>
                    <StatusBadge status={app.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Saved Jobs Tab */}
        {activeTab === 'saved' && (
          <div className="space-y-4">
            {savedJobs.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800">
                <Bookmark className="mx-auto h-10 w-10 text-slate-400 mb-3" />
                <p className="text-slate-500">You have no saved jobs.</p>
              </div>
            ) : (
              savedJobs.map(saved => (
                <div key={saved.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-slate-200 dark:border-gray-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">{saved.job.title}</h3>
                    <p className="text-slate-500 text-sm">{saved.job.company.company_name}</p>
                  </div>
                  <a href={`/jobs`} className="btn-secondary text-sm px-4 py-2">View</a>
                </div>
              ))
            )}
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="space-y-8">
            <div className="bg-brand-50 dark:bg-brand-900/10 p-6 rounded-2xl border border-brand-100 dark:border-brand-900/30">
              <h3 className="text-lg font-bold text-brand-900 dark:text-brand-100 mb-4">Create New Alert</h3>
              <form onSubmit={handleCreateAlert} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label text-brand-800 dark:text-brand-300">Alert Name</label>
                  <input name="name" className="input bg-white dark:bg-gray-900" placeholder="e.g. Frontend Roles" required />
                </div>
                <div>
                  <label className="label text-brand-800 dark:text-brand-300">Keywords</label>
                  <input name="keywords" className="input bg-white dark:bg-gray-900" placeholder="React, Node..." />
                </div>
                <div>
                  <label className="label text-brand-800 dark:text-brand-300">Job Type</label>
                  <select name="job_type" className="input bg-white dark:bg-gray-900">
                    <option value="">Any</option>
                    <option value="full_time">Full-time</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
                <div>
                  <label className="label text-brand-800 dark:text-brand-300">Frequency</label>
                  <select name="frequency" className="input bg-white dark:bg-gray-900">
                    <option value="daily">Daily Digest</option>
                    <option value="weekly">Weekly Digest</option>
                  </select>
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button type="submit" className="btn-primary">Save Alert</button>
                </div>
              </form>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold text-slate-900 dark:text-white">Your Active Alerts</h3>
              {alerts.length === 0 ? (
                <p className="text-slate-500 text-sm">No alerts configured yet.</p>
              ) : (
                alerts.map(alert => (
                  <div key={alert.id} className={`p-5 rounded-2xl border flex items-center justify-between transition-colors ${alert.is_active ? 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-800' : 'bg-slate-50 dark:bg-gray-800/50 border-slate-100 dark:border-gray-700 opacity-70'}`}>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Bell size={16} className={alert.is_active ? 'text-brand-600' : 'text-slate-400'} />
                        {alert.name}
                      </h4>
                      <div className="text-xs text-slate-500 mt-1 flex gap-3">
                        <span>Keywords: {alert.keywords || 'Any'}</span>
                        <span>Type: {alert.job_type ? alert.job_type.replace('_', ' ') : 'Any'}</span>
                        <span className="capitalize">Sends: {alert.frequency}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleAlertStatus(alert.id, alert.is_active)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${alert.is_active ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-brand-100 text-brand-700 hover:bg-brand-200'}`}
                    >
                      {alert.is_active ? 'Pause' : 'Resume'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
