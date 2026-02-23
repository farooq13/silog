import client from './client'

export const logbookApi = {
  // Entries
  list: (params) => client.get('/logbook/entries/', { params }),
  get: (id) => client.get(`/logbook/entries/${id}/`),
  create: (data) => client.post('/logbook/entries/', data),
  update: (id, data) => client.patch(`/logbook/entries/${id}/`, data),
  delete: (id) => client.delete(`/logbook/entries/${id}/`),

  // Comments
  getComments: (entryId) => client.get(`/logbook/entries/${entryId}/comments/`),
  addComment: (entryId, data) => client.post(`/logbook/entries/${entryId}/comments/`, data),

  // Attachments
  uploadAttachment: (entryId, formData) =>
    client.post(`/logbook/entries/${entryId}/attachments/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  // Weekly Reports
  getWeeklyReports: () => client.get('/logbook/weekly-reports/'),
  submitWeeklyReport: (data) => client.post('/logbook/weekly-reports/', data),
  reviewReport: (id, data) => client.post(`/logbook/weekly-reports/${id}/review/`, data),
}
