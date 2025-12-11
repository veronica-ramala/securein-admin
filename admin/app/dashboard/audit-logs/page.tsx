"use client"

import { useEffect, useState } from "react"
import { adminApi } from "@/lib/api"

interface AuditLog {
  id: string
  admin_id: string
  admin_name: string
  action: string
  table_name: string
  record_id: string
  ip_address: string
  created_at: string
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await adminApi.getAuditLogs(50)
        setLogs(response.data.data.logs)
      } catch (err: any) {
        setError(err.response?.data?.error?.message || "Failed to load audit logs")
      } finally {
        setLoading(false)
      }
    }

    fetchLogs()
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading audit logs...</div>
  }

  if (error) {
    return <div className="text-red-600 bg-red-50 p-4 rounded-lg">{error}</div>
  }

  const getActionColor = (action: string) => {
    if (action.includes("approve")) return "text-green-700 bg-green-50"
    if (action.includes("reject")) return "text-red-700 bg-red-50"
    if (action.includes("suspend")) return "text-orange-700 bg-orange-50"
    return "text-gray-700 bg-gray-50"
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
        <p className="text-gray-600 mt-2">Track all admin actions and changes</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Admin</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Action</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Table</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">IP Address</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{log.admin_name || "Unknown"}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{log.table_name}</td>
                  <td className="px-6 py-4 text-sm font-mono text-gray-600 text-xs">{log.ip_address}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {logs.length === 0 && (
          <div className="text-center py-8 text-gray-600">
            No audit logs found
          </div>
        )}
      </div>
    </div>
  )
}
