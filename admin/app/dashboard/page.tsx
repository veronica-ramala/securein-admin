"use client"

import { useEffect, useState } from "react"
import { adminApi } from "@/lib/api"
import { Users, UserCheck, AlertCircle, FileText, MapPin, Store, Calendar } from "lucide-react"

interface DashboardStats {
  pending_residents: number
  approved_residents: number
  suspended_users: number
  pending_visitor_passes: number
  pending_facility_bookings: number
  total_events: number
  total_marketplace_items: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await adminApi.getDashboard()
        setStats(response.data.data)
      } catch (err: any) {
        setError(err.response?.data?.error?.message || "Failed to load dashboard")
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading dashboard...</div>
  }

  if (error) {
    return <div className="text-red-600 bg-red-50 p-4 rounded-lg">{error}</div>
  }

  if (!stats) return null

  const cards = [
    {
      title: "Pending Residents",
      value: stats.pending_residents,
      icon: Users,
      color: "bg-yellow-50 text-yellow-600",
      link: "/dashboard/residents?status=pending"
    },
    {
      title: "Approved Residents",
      value: stats.approved_residents,
      icon: UserCheck,
      color: "bg-green-50 text-green-600",
      link: "/dashboard/residents?status=approved"
    },
    {
      title: "Suspended Users",
      value: stats.suspended_users,
      icon: AlertCircle,
      color: "bg-red-50 text-red-600",
      link: "/dashboard/users?status=suspended"
    },
    {
      title: "Pending Visitor Passes",
      value: stats.pending_visitor_passes,
      icon: FileText,
      color: "bg-blue-50 text-blue-600",
      link: "/dashboard/approvals"
    },
    {
      title: "Pending Facility Bookings",
      value: stats.pending_facility_bookings,
      icon: MapPin,
      color: "bg-purple-50 text-purple-600",
      link: "/dashboard/approvals"
    },
    {
      title: "Active Events",
      value: stats.total_events,
      icon: Calendar,
      color: "bg-indigo-50 text-indigo-600",
      link: "#"
    },
    {
      title: "Marketplace Items",
      value: stats.total_marketplace_items,
      icon: Store,
      color: "bg-orange-50 text-orange-600",
      link: "/dashboard/marketplace"
    }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back! Here's what's happening in your community.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <a
              key={card.title}
              href={card.link}
              className={`${card.color} p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium opacity-75">{card.title}</p>
                  <p className="text-3xl font-bold mt-2">{card.value}</p>
                </div>
                <Icon className="w-8 h-8 opacity-50" />
              </div>
            </a>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a
              href="/dashboard/residents?status=pending"
              className="block p-3 bg-yellow-50 hover:bg-yellow-100 rounded-lg text-yellow-700 font-medium transition-colors"
            >
              Review Pending Residents ({stats.pending_residents})
            </a>
            <a
              href="/dashboard/approvals"
              className="block p-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-700 font-medium transition-colors"
            >
              Check Pending Approvals
            </a>
            <a
              href="/dashboard/audit-logs"
              className="block p-3 bg-purple-50 hover:bg-purple-100 rounded-lg text-purple-700 font-medium transition-colors"
            >
              View Audit Logs
            </a>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">System Status</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-green-200 rounded-lg bg-green-50">
              <span className="text-sm font-medium text-green-700">Database</span>
              <span className="text-green-600">✓ Connected</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-green-200 rounded-lg bg-green-50">
              <span className="text-sm font-medium text-green-700">API Server</span>
              <span className="text-green-600">✓ Operational</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
