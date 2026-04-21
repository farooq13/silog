import axios from 'axios'

const isDevelopment = import.meta.env.MODE === 'development';
const baseUrl = isDevelopment 
  ? (import.meta.env.VITE_API_BASE_URL_LOCAL || 'http://localhost:8000/api/v1') 
  : (import.meta.env.VITE_API_BASE_URL_DEPLOY || 'https://silog-api.onrender.com/api/v1');


const client = axios.create({
  baseURL: baseUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// Request interceptor: attach access token 
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('silog_access')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

// Response interceptor: auto-refresh on 401 
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => (error ? prom.reject(error) : prom.resolve(token)))
  failedQueue = []
}

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return client(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('silog_refresh')
      if (!refreshToken) {
        // No refresh token → force logout
        localStorage.removeItem('silog_access')
        localStorage.removeItem('silog_refresh')
        window.location.href = '/login'
        return Promise.reject(error)
      }

      try {
        const { data } = await axios.post(`${baseUrl}/auth/token/refresh/`, { refresh: refreshToken })
        localStorage.setItem('silog_access', data.access)
        client.defaults.headers.common.Authorization = `Bearer ${data.access}`
        processQueue(null, data.access)
        originalRequest.headers.Authorization = `Bearer ${data.access}`
        return client(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.removeItem('silog_access')
        localStorage.removeItem('silog_refresh')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

export default client
