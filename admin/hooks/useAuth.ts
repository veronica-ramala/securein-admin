"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export interface AdminUser {
  user_id: string
  admin_id: string
  email: string
  role: "super_admin" | "admin" | "moderator" | "security"
  permissions: string[]
}

export function useAuth() {
  const router = useRouter()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem("access_token")
      const userStr = localStorage.getItem("admin_user")

      if (token && userStr) {
        try {
          const parsedUser = JSON.parse(userStr)
          setUser(parsedUser)
          setIsAuthenticated(true)
        } catch {
          logout()
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [])

  const login = (userData: AdminUser, accessToken: string, refreshToken: string) => {
    localStorage.setItem("access_token", accessToken)
    localStorage.setItem("refresh_token", refreshToken)
    localStorage.setItem("admin_user", JSON.stringify(userData))
    setUser(userData)
    setIsAuthenticated(true)
    router.push("/dashboard")
  }

  const logout = () => {
    localStorage.removeItem("access_token")
    localStorage.removeItem("refresh_token")
    localStorage.removeItem("admin_user")
    setUser(null)
    setIsAuthenticated(false)
    router.push("/login")
  }

  const hasPermission = (permission: string): boolean => {
    if (!user) return false
    if (user.role === "super_admin") return true
    return user.permissions?.includes(permission) || false
  }

  const hasRole = (...roles: string[]): boolean => {
    if (!user) return false
    return roles.includes(user.role)
  }

  return {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
    hasPermission,
    hasRole
  }
}
