import { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import { Navigate } from 'react-router-dom'
import apiClient from '@services/api'

export default function AdminPage() {
  const user = useAuthStore(state => state.user)
  const [activeTab, setActiveTab] = useState('reservations')
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) {
      return
    }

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
  }, [isAdmin])

  if (!isAdmin) {
    return <Navigate to="/" />
  }

  const pendingReservations = reservations.filter((r: any) => r.status === 'submitted')

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Administration</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Admin Dashboard</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Review reservations, manage technologies, and prepare reporting views.</p>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-3 rounded-[1.5rem] border border-slate-200 bg-white/70 p-3 shadow-sm">
        {['reservations', 'technologies', 'users', 'reports'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              activeTab === tab
                ? 'bg-teal-700 text-white shadow-lg shadow-teal-700/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'reservations' && (
        <div className="kira-card space-y-6">
          <h2 className="text-3xl font-bold text-slate-950">Pending Reservations</h2>
          {loading ? (
            <div className="kira-alert-info">Loading...</div>
          ) : (
            <div className="space-y-4">
              {pendingReservations.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">No pending reservations</div>
              ) : (
                pendingReservations.map((res: any) => (
                  <div key={res.id} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-lg font-bold text-slate-950">{res.user?.schoolName || 'Unknown School'}</p>
                        <p className="text-sm text-slate-600">{res.purpose}</p>
                      </div>
                      <div className="flex gap-2">
                        <button className="kira-btn-primary px-4 py-2 text-sm">
                          Approve
                        </button>
                        <button className="kira-btn-danger px-4 py-2 text-sm">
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
        <div className="kira-card">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Technologies Management</h2>
          <div className="py-12 text-center text-slate-600">
            <p>Technologies management interface coming soon</p>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="kira-card">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Users Management</h2>
          <div className="py-12 text-center text-slate-600">
            <p>Users management interface coming soon</p>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="kira-card">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Reports & Analytics</h2>
          <div className="py-12 text-center text-slate-600">
            <p>Reports interface coming soon</p>
          </div>
        </div>
      )}
    </div>
  )
}
