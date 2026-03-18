import React, { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import apiClient from '@services/api'

export default function ProfilePage() {
  const user = useAuthStore(state => state.user)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const response = await apiClient.get('/api/reservations/me')
        setReservations(response.data.data || [])
      } catch (error) {
        console.error('Failed to fetch reservations')
      } finally {
        setLoading(false)
      }
    }

    fetchReservations()
  }, [])

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Profile Card */}
      <div className="bg-white rounded-lg shadow p-8">
        <h1 className="text-3xl font-bold mb-6">My Profile</h1>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-gray-600">Name</p>
            <p className="text-xl font-semibold">{user?.firstName} {user?.lastName}</p>
          </div>
          <div>
            <p className="text-gray-600">Email</p>
            <p className="text-xl font-semibold">{user?.email}</p>
          </div>
          <div>
            <p className="text-gray-600">School</p>
            <p className="text-xl font-semibold">{user?.schoolName}</p>
          </div>
          <div>
            <p className="text-gray-600">Role</p>
            <p className="text-xl font-semibold capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Reservations */}
      <div className="bg-white rounded-lg shadow p-8">
        <h2 className="text-2xl font-bold mb-6">My Reservations</h2>
        
        {loading ? (
          <p className="text-gray-600">Loading reservations...</p>
        ) : reservations.length === 0 ? (
          <p className="text-gray-600">You have no reservations yet.</p>
        ) : (
          <div className="space-y-4">
            {reservations.map((res: any) => (
              <div key={res.id} className="border p-4 rounded-lg hover:shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-lg">Reservation #{res.id.slice(0, 8)}</p>
                    <p className="text-gray-600">Status: <span className="capitalize font-semibold">{res.status}</span></p>
                  </div>
                  <button className="text-blue-600 hover:underline">View Details</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
