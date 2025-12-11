"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { residentApi } from "@/lib/api"
import { CheckCircle, XCircle, Clock } from "lucide-react"

interface Resident {
  id: string
  user_id: string
  resident_name: string
  email: string
  phone?: string
  block?: string
  flat_number?: string
  approval_status: "pending" | "approved" | "rejected"
  created_at: string
}

export default function ResidentsPage() {
  const searchParams = useSearchParams()
  const status = searchParams.get("status") || "pending"
  
  const [residents, setResidents] = useState<Resident[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchResidents = async () => {
      try {
        const response = await residentApi.listResidents(status)
        setResidents(response.data.data.residents)
      } catch (err: any) {
        setError(err.response?.data?.error?.message || "Failed to load residents")
      } finally {
        setLoading(false)
      }
    }

    fetchResidents()
  }, [status])

  const handleApprove = async (id: string) => {
    try {
      await residentApi.approveResident(id)
      setResidents(residents.filter(r => r.id !== id))
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Failed to approve resident")
    }
  }

  const handleReject = async (id: string) => {
    try {
      const reason = prompt("Enter rejection reason:")
      if (reason) {
        await residentApi.rejectResident(id, reason)
        setResidents(residents.filter(r => r.id !== id))
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Failed to reject resident")
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading residents...</div>
  }

  if (error) {
    return <div className="text-red-600 bg-red-50 p-4 rounded-lg">{error}</div>
  }

  const getStatusIcon = (s: string) => {
    switch (s) {
      case "approved":
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case "rejected":
        return <XCircle className="w-5 h-5 text-red-600" />
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-600" />
      default:
        return null
    }
  }

  const getStatusBadge = (s: string) => {
    switch (s) {
      case "approved":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Residents</h1>
        <p className="text-gray-600 mt-2">Manage and approve resident applications</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Block/Flat</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {residents.map((resident) => (
                <tr key={resident.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{resident.resident_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{resident.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {resident.block}/{resident.flat_number}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(resident.approval_status)}`}>
                      {getStatusIcon(resident.approval_status)}
                      <span>{resident.approval_status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    {status === "pending" && (
                      <>
                        <button
                          onClick={() => handleApprove(resident.id)}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(resident.id)}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {residents.length === 0 && (
          <div className="text-center py-8 text-gray-600">
            No residents found with status: {status}
          </div>
        )}
      </div>
    </div>
  )
}
