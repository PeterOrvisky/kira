import { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import apiClient from '@services/api'

export default function ProfilePage() {
  const user = useAuthStore(state => state.user)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)

  const statusClasses: Record<string, string> = {
    draft: 'bg-slate-100 text-slate-700',
    submitted: 'bg-amber-50 text-amber-700',
    approved: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-rose-50 text-rose-700',
    cancelled: 'bg-slate-100 text-slate-500',
    completed: 'bg-teal-50 text-teal-700'
  }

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
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="kira-eyebrow">Personal dashboard</p>
            <h1 className="text-4xl font-bold text-slate-950">My Profile</h1>
            <p className="max-w-2xl text-slate-600">Keep an overview of your school account, reservation history, and status updates.</p>
          </div>
          <span className="kira-tag self-start lg:self-auto">{user?.role || 'user'}</span>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Name</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.firstName} {user?.lastName}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Email</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.email}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">School</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.schoolName}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Role</p>
            <p className="mt-2 text-xl font-bold capitalize text-slate-950">{user?.role}</p>
          </div>
        </div>
      </section>

      <section className="kira-card space-y-6">
        <div>
          <p className="kira-eyebrow">Reservations</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">My Reservations</h2>
        </div>

        {loading ? (
          <div className="kira-alert-info">Loading reservations...</div>
        ) : reservations.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-8 text-slate-600">
            You have no reservations yet.
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((res: any) => (
              <article key={res.id} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <p className="text-lg font-bold text-slate-950">Reservation #{res.id.slice(0, 8)}</p>
                    <p className="text-sm text-slate-600">{res.user?.schoolName || user?.schoolName || 'School reservation'}</p>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusClasses[res.status] || 'bg-slate-100 text-slate-700'}`}>
                      {res.status}
                    </span>
                  </div>
                  <button className="kira-btn-secondary px-4 py-2 text-sm">View Details</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
