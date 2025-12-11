import axios from "axios"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api"

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json"
  }
})

apiClient.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token")
        localStorage.removeItem("refresh_token")
        localStorage.removeItem("admin_user")
        window.location.href = "/login"
      }
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  adminLogin: (email: string, password: string) =>
    apiClient.post("/auth/admin-login", { email, password }),
  logout: () => apiClient.post("/auth/logout")
}

export const residentApi = {
  listResidents: (status?: string, limit?: number, offset?: number) =>
    apiClient.get("/residents/list", { params: { status, limit, offset } }),
  getResident: (id: string) => apiClient.get(`/residents/${id}`),
  approveResident: (id: string) => apiClient.post(`/residents/${id}/approve`),
  rejectResident: (id: string, reason?: string) =>
    apiClient.post(`/residents/${id}/reject`, { reason })
}

export const adminApi = {
  getDashboard: () => apiClient.get("/admin/dashboard"),
  getPendingApprovals: () => apiClient.get("/admin/approvals"),
  getAuditLogs: (limit?: number, offset?: number, action?: string) =>
    apiClient.get("/admin/audit-logs", { params: { limit, offset, action } }),
  getUserManagement: (status?: string, limit?: number, offset?: number) =>
    apiClient.get("/admin/users", { params: { status, limit, offset } }),
  suspendUser: (id: string, reason?: string) =>
    apiClient.post(`/admin/users/${id}/suspend`, { reason })
}

export default apiClient
