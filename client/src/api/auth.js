import client from './client'

export const authApi = {
  register: (data) => client.post('/auth/register/', data),
  login: (data) => client.post('/auth/login/', data),
  logout: (data) => client.post('/auth/logout/', data),
  getMe: () => client.get('/auth/me/'),
  updateMe: (data) => client.patch('/auth/me/', data, {
    headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {},
  }),
  changePassword: (data) => client.post('/auth/change-password/', data),
  getAssignments: () => client.get('/auth/assignments/'),
  createAssignment: (data) => client.post('/auth/assignments/', data),
  deleteAssignment: (id) => client.delete(`/auth/assignments/${id}/`),
}
