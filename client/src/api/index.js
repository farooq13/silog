import client from './client'

// Analytics
export const analyticsApi = {
  getDashboard:() => client.get('/analytics/dashboard/'),
  getSupervisorAnalytics: () => client.get('/analytics/supervisor/'),
}

// Supervisor
export const supervisorApi = {
  getStudents:()=> client.get('/supervisor/students/'),
  getStudentLogbook: (studentId, params) => client.get(`/supervisor/students/${studentId}/logbook/`, { params }),
  getPendingReports: () => client.get('/supervisor/reports/pending/'),
}

// Notifications
export const notificationsApi = {
  list:(params) => client.get('/notifications/', { params }),
  markRead: (id)  => client.post('/notifications/mark-read/', id ? { id } : {}),
}
