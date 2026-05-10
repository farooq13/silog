import { useAuth } from '@/context/AuthContext'
import { Link } from 'react-router-dom'
import { PlusCircle, Briefcase, Users, Eye } from 'lucide-react'

export default function CompanyDashboard() {
  const { user } = useAuth()

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white">
          Welcome, {user?.company_name || 'Company'}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">
          Manage your job listings and track applicants.
        </p>
      </header>

      {!user?.is_verified && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 rounded-xl text-amber-800 dark:text-amber-400">
          <strong>Your company profile is pending verification.</strong> You can draft jobs, but they won't be visible to students until you're verified.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800">
          <div className="w-12 h-12 bg-brand-50 dark:bg-brand-900/20 text-brand-600 rounded-xl flex items-center justify-center mb-4">
            <Briefcase size={24} />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">0</h3>
          <p className="text-slate-500 text-sm">Active Listings</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800">
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl flex items-center justify-center mb-4">
            <Users size={24} />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">0</h3>
          <p className="text-slate-500 text-sm">Total Applications</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800">
          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 text-purple-600 rounded-xl flex items-center justify-center mb-4">
            <Eye size={24} />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">0</h3>
          <p className="text-slate-500 text-sm">Listing Views</p>
        </div>
      </div>

      <div className="flex gap-4 mt-8">
        <Link to="/company/post-job" className="btn-primary flex items-center gap-2">
          <PlusCircle size={20} />
          Post a New Job
        </Link>
        <Link to="/company/applications" className="btn-secondary flex items-center gap-2">
          <Users size={20} />
          Manage Applications
        </Link>
      </div>
    </div>
  )
}
