import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
})

request.interceptors.request.use((config) => {
  const t = localStorage.getItem('pm_token')
  if (t) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${t}`
  }
  return config
})

request.interceptors.response.use(
  response => response.data,
  error => {
    const d = error.response?.data
    const msg =
      (d && typeof d === 'object' && d.error) ||
      (typeof d === 'string' ? d : null) ||
      error.message ||
      '请求失败'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

export default request
