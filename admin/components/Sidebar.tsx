"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  FileText,
  MapPin,
  Store,
  AlertCircle,
  BarChart3,
  LogOut
} from "lucide-react"
import { useAuth } from "@/hooks/useAuth"

export default function Sidebar() {
  const pathname = usePathname()
  const { logout, user } = useAuth()

  const menuItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard
    },
    {
      label: "Residents",
      href: "/dashboard/residents",
      icon: Users
    },
    {
      label: "Staff",
      href: "/dashboard/staff",
      icon: Users
    },
    {
      label: "Facilities",
      href: "/dashboard/facilities",
      icon: MapPin
    },
    {
      label: "Marketplace",
      href: "/dashboard/marketplace",
      icon: Store
    },
    {
      label: "Complaints",
      href: "/dashboard/complaints",
      icon: AlertCircle
    },
    {
      label: "Approvals",
      href: "/dashboard/approvals",
      icon: FileText
    },
    {
      label: "Audit Logs",
      href: "/dashboard/audit-logs",
      icon: BarChart3
    }
  ]

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard"
    }
    return pathname.startsWith(href)
  }

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="p-6 border-b border-gray-800">
        <h1 className="text-2xl font-bold">SecureIN</h1>
        <p className="text-gray-400 text-sm mt-1">Admin Panel</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                active
                  ? "bg-blue-600 text-white"
                  : "text-gray-300 hover:bg-gray-800"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-gray-800 space-y-3">
        <div className="px-4 py-3 bg-gray-800 rounded-lg text-sm">
          <p className="text-gray-400">Logged in as</p>
          <p className="text-white font-medium truncate">{user?.email}</p>
          <p className="text-gray-400 text-xs mt-1 capitalize">{user?.role}</p>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center space-x-3 px-4 py-2 text-gray-300 hover:bg-gray-800 rounded-lg transition-colors text-sm font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
