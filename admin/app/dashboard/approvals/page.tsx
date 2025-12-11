"use client"

import { useEffect, useState } from "react"
import { adminApi } from "@/lib/api"
import { Calendar, MapPin, FileText } from "lucide-react"

interface PendingApproval {
  type: string
  id: string
  resident_name: string
  flat_number: string
  created_at: string
  action_type: string
}

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<PendingApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchApprovals = async () => {
      try {
        const response = await adminApi.getPendingApprovals()
        setApprovals(response.data.data.pending_approvals)
      } catch (err: any) {
        setError(err.response?.data?.error?.message || "Failed to load approvals")
      } finally {
        setLoading(false)
      }
    }

    fetchApprovals()
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading pending approvals...</div>
  }

  if (error) {
    return <div className="text-red-600 bg-red-50 p-4 rounded-lg">{error}</div>
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "resident":
        return <FileText className="w-5 h-5 text-blue-600" />
      case "visitor_pass":
        return <Calendar className="w-5 h-5 text-green-600" />
      case "facility_booking":
        return <MapPin className="w-5 h-5 text-purple-600" />
      default:
        return null
    }
  }

  const getBadgeColor = (type: string) => {
    switch (type) {
      case "resident":
        return "bg-blue-100 text-blue-800"
      case "visitor_pass":
        return "bg-green-100 text-green-800"
      case "facility_booking":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getActionLink = (approval: PendingApproval) => {
    switch (approval.type) {
      case "resident":
        return `/dashboard/residents?status=pending`
      case "visitor_pass":
        return `/dashboard/passes`
      case "facility_booking":
        return `/dashboard/facilities`
      default:
        return "#"
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Pending Approvals</h1>
        <p className="text-gray-600 mt-2">Review and manage all pending approval requests</p>
      </div>

      <div className="grid gap-4">
        {approvals.map((approval) => (
          <a
            key={`${approval.type}-${approval.id}`}
            href={getActionLink(approval)}
            className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md border border-gray-200 hover:border-gray-300 transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                <div className="mt-1">{getIcon(approval.type)}</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{approval.resident_name}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {approval.flat_number && `Unit: ${approval.flat_number}`}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Submitted: {new Date(approval.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getBadgeColor(approval.type)}`}>
                {approval.type.replace(/_/g, " ")}
              </span>
            </div>
          </a>
        ))}
      </div>

      {approvals.length === 0 && (
        <div className="text-center py-12 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700 font-medium">✓ All clear!</p>
          <p className="text-green-600 text-sm mt-2">No pending approvals at this time</p>
        </div>
      )}
    </div>
  )
}
