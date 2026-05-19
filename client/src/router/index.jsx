import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import AppShell from '@/components/layout/AppShell'

// Pages
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import StudentDashboard from '@/pages/student/Dashboard'
import LogbookPage from '@/pages/student/LogbookPage'
import NewEntryPage from '@/pages/student/NewEntryPage'
import EntryDetailPage from '@/pages/student/EntryDetailPage'
import SkillsTrackerPage from '@/pages/student/SkillsTrackerPage'
import AnalyticsPage from '@/pages/student/AnalyticsPage'
import WeeklyReportsPage from '@/pages/student/WeeklyReportsPage'
import SupervisorDashboard from '@/pages/supervisor/SupervisorDashboard'
import StudentDetailPage from '@/pages/supervisor/StudentDetailPage'
import ProfilePage from '@/pages/shared/ProfilePage'
import NotificationsPage from '@/pages/shared/NotificationsPage'
import StudentRecommendationsPage from '@/pages/student/RecommendationsPage'
import SupervisorRecommendationsPage from '@/pages/supervisor/RecommendationsPage'
import WriteRecommendationPage from '@/pages/supervisor/WriteRecommendationPage'
import VerifyRecommendationPage from '@/pages/public/VerifyRecommendationPage'
import CompanyDashboard from '@/pages/company/Dashboard'
import JobPostingPage from '@/pages/company/JobPostingPage'
import ManageApplicationsPage from '@/pages/company/ManageApplicationsPage'
import JobBoardPage from '@/pages/jobs/JobBoardPage'
import ApplicationsTracker from '@/pages/jobs/ApplicationsTracker'

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0b0f19]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center">
          <span className="text-white font-display font-bold text-xl">S</span>
        </div>
        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )
}

function ProtectedRoute({ allowedRoles }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/dashboard' : '/supervisor'} replace />
  }
  return <Outlet />
}

function GuestRoute() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (user) return <Navigate to={user.role === 'student' ? '/dashboard' : '/supervisor'} replace />
  return <Outlet />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path="/verify/:document_id" element={<VerifyRecommendationPage />} />

        {/* Student routes */}
        <Route element={<ProtectedRoute allowedRoles={['student']} />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<StudentDashboard />} />
            <Route path="/logbook" element={<LogbookPage />} />
            <Route path="/logbook/new" element={<NewEntryPage />} />
            <Route path="/logbook/:id" element={<EntryDetailPage />} />
            <Route path="/logbook/:id/edit" element={<NewEntryPage />} />
            <Route path="/skills" element={<SkillsTrackerPage />} />
            <Route path="/jobs" element={<JobBoardPage />} />
            <Route path="/jobs/tracker" element={<ApplicationsTracker />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/weekly-reports" element={<WeeklyReportsPage />} />
            <Route path="/recommendations" element={<StudentRecommendationsPage />} />
          </Route>
        </Route>

        {/* Supervisor routes */}
        <Route element={<ProtectedRoute allowedRoles={['supervisor']} />}>
          <Route element={<AppShell />}>
            <Route path="/supervisor" element={<SupervisorDashboard />} />
            <Route path="/supervisor/students/:studentId" element={<StudentDetailPage />} />
            <Route path="/supervisor/recommendations" element={<SupervisorRecommendationsPage />} />
            <Route path="/supervisor/recommendations/:id/write" element={<WriteRecommendationPage />} />
          </Route>
        </Route>

        {/* Company routes */}
        <Route element={<ProtectedRoute allowedRoles={['company']} />}>
          <Route element={<AppShell />}>
            <Route path="/company" element={<CompanyDashboard />} />
            <Route path="/company/post-job" element={<JobPostingPage />} />
            <Route path="/company/applications" element={<ManageApplicationsPage />} />
          </Route>
        </Route>
        {/* Shared protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        {/* Default */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
