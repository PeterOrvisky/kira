import React, { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import { Navigate } from 'react-router-dom'
import apiClient from '@services/api'

export default function AdminPage() {
  const user = useAuthStore(state => state.user)
  const [activeTab, setActiveTab] = useState('reservations')
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)

  if (user?.role !== 'admin') {
    return <Navigate to="/" />
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await apiClient.get('/api/reservations')
        setReservations(response.data.data || [])
      } catch (error) {
        console.error('Failed to fetch data')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      {/* Navigation Tabs */}
      <div className="flex gap-4 mb-8 border-b">
        {['reservations', 'technologies', 'users', 'reports'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-semibold capitalize ${
              activeTab === tab
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'reservations' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold mb-6">Pending Reservations</h2>
          {loading ? (
            <p className="text-gray-600">Loading...</p>
          ) : (
            <div className="space-y-4">
              {reservations.filter((r: any) => r.status === 'submitted').length === 0 ? (
                <p className="text-gray-600">No pending reservations</p>
              ) : (
                reservations.filter((r: any) => r.status === 'submitted').map((res: any) => (
                  <div key={res.id} className="border p-4 rounded-lg hover:shadow">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold">{res.user?.schoolName || 'Unknown School'}</p>\n                        <p className="text-gray-600 text-sm">{res.purpose}</p>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm">
                          Approve
                        </button>
                        <button className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm">
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'technologies' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold mb-6">Technologies Management</h2>
          <div className="text-center py-12 text-gray-600">
            <p>Technologies management interface coming soon</p>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold mb-6">Users Management</h2>
          <div className="text-center py-12 text-gray-600">
            <p>Users management interface coming soon</p>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold mb-6">Reports & Analytics</h2>
          <div className="text-center py-12 text-gray-600">
            <p>Reports interface coming soon</p>
          </div>
        </div>
      )}
    </div>
  )
}
