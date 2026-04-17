import { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import apiClient from '@services/api'

export default function ProfilePage() {
  const user = useAuthStore(state => state.user)
  const [reservations, setReservations] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedReservationId, setExpandedReservationId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [processingReservationId, setProcessingReservationId] = useState<string | null>(null)

  const statusClasses: Record<string, string> = {
    draft: 'bg-slate-100 text-slate-700',
    submitted: 'bg-amber-50 text-amber-700',
    needs_info: 'bg-blue-50 text-blue-700',
    alternative_proposed: 'bg-indigo-50 text-indigo-700',
    approved: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-rose-50 text-rose-700',
    cancelled: 'bg-slate-100 text-slate-500',
    completed: 'bg-blue-50 text-blue-700'
  }

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const [reservationsResponse, notificationsResponse] = await Promise.all([
          apiClient.get('/api/reservations/me'),
          apiClient.get('/api/notifications/me')
        ])
        setReservations(reservationsResponse.data.data || [])
        setNotifications(notificationsResponse.data.data || [])
      } catch (error) {
        console.error('Failed to fetch reservations')
      } finally {
        setLoading(false)
      }
    }

    fetchReservations()
  }, [])

  const formatDateTime = (value?: string) => {
    if (!value) {
      return 'Nezadané'
    }

    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) {
      return value
    }

    return parsed.toLocaleString('sk-SK', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      draft: 'Návrh',
      submitted: 'Odoslaná',
      needs_info: 'Na doplnenie',
      alternative_proposed: 'Navrhnutá alternatíva',
      approved: 'Schválená',
      rejected: 'Zamietnutá',
      cancelled: 'Zrušená',
      completed: 'Ukončená'
    }

    return map[status] || status
  }

  const handleCancelReservation = async (reservationId: string) => {
    const confirmed = window.confirm('Naozaj chcete zrušiť túto rezerváciu?')
    if (!confirmed) {
      return
    }

    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.delete(`/api/reservations/${reservationId}`)
      const updated = response.data?.data

      setReservations((prev: any[]) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage(response.data?.message || 'Rezervácia bola zrušená.')
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Zrušenie rezervácie zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleDownloadIcs = async (reservationId: string, reservationCode?: string) => {
    try {
      const response = await apiClient.get(`/api/reservations/${reservationId}/ics`, {
        responseType: 'blob'
      })

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/calendar;charset=utf-8;' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${reservationCode || reservationId}.ics`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      setActionError('Stiahnutie ICS pozvánky zlyhalo.')
    }
  }

  const handleAcceptAlternative = async (reservationId: string) => {
    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/accept-alternative`)
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage(response.data?.message || 'Alternatívny termín bol prijatý.')
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Prijatie alternatívy zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleRejectAlternative = async (reservationId: string) => {
    const reason = window.prompt('Voliteľná poznámka pre admina (prečo alternatívu odmietate):', '') || ''

    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/reject-alternative`, {
        reason
      })
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage(response.data?.message || 'Alternatívny termín bol odmietnutý.')
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Odmietnutie alternatívy zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="kira-eyebrow">Osobný panel</p>
            <h1 className="text-4xl font-bold text-slate-950">Môj profil</h1>
            <p className="max-w-2xl text-slate-600">Majte prehľad o školskom účte, histórii rezervácií a aktuálnych stavoch.</p>
          </div>
          <span className="kira-tag self-start lg:self-auto">{user?.role || 'user'}</span>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Meno</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.firstName} {user?.lastName}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Email</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.email}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Škola</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{user?.schoolName}</p>
          </div>
          <div className="kira-stat">
            <p className="text-sm text-slate-500">Rola</p>
            <p className="mt-2 text-xl font-bold capitalize text-slate-950">{user?.role}</p>
          </div>
        </div>
      </section>

      <section className="kira-card space-y-6">
        <div>
          <p className="kira-eyebrow">Rezervácie</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">Moje rezervácie</h2>
        </div>

        {actionMessage && <div className="kira-alert-success">{actionMessage}</div>}
        {actionError && <div className="kira-alert-error">{actionError}</div>}

        {loading ? (
          <div className="kira-alert-info">Načítavam rezervácie...</div>
        ) : reservations.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-8 text-slate-600">
            Zatiaľ nemáte žiadne rezervácie.
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((res: any) => (
              <article key={res.id} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <p className="text-lg font-bold text-slate-950">Rezervácia #{res.id.slice(0, 8)}</p>
                    <p className="text-sm text-slate-600">{res.user?.schoolName || user?.schoolName || 'Školská rezervácia'}</p>
                    {Array.isArray(res.selectedTechnologies) && res.selectedTechnologies.length > 0 && (
                      <p className="text-sm text-slate-600">
                        Technológie: {res.selectedTechnologies.join(', ')}
                      </p>
                    )}
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusClasses[res.status] || 'bg-slate-100 text-slate-700'}`}>
                      {statusLabel(res.status)}
                    </span>
                  </div>
                  <button
                    className="kira-btn-secondary px-4 py-2 text-sm"
                    onClick={() => setExpandedReservationId(expandedReservationId === res.id ? null : res.id)}
                  >
                    {expandedReservationId === res.id ? 'Skryť detail' : 'Zobraziť detail'}
                  </button>
                </div>

                {expandedReservationId === res.id && (
                  <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    {res.status === 'approved' && (
                      <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                        <p>
                          <strong>Referenčné ID rezervácie:</strong> {res.reservationCode || res.id}
                        </p>
                        <p className="mt-1 text-emerald-800">
                          Pri komunikácii s adminom uveďte toto ID pre rýchle dohľadanie rezervácie.
                        </p>
                      </div>
                    )}

                    <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                      <p><strong>Začiatok:</strong> {formatDateTime(res.startTime)}</p>
                      <p><strong>Koniec:</strong> {formatDateTime(res.endTime)}</p>
                      <p><strong>Počet účastníkov:</strong> {res.numberOfParticipants ?? 'Nezadané'}</p>
                      <p><strong>Dĺžka rezervácie:</strong> {res.reservationDays ?? 'Nezadané'} deň/dni</p>
                      <p><strong>Typ podujatia:</strong> {res.eventType === 'public' ? 'Verejné / festivalové podujatie' : 'Školský workshop'}</p>
                      <p><strong>Príchod v prvý deň:</strong> {res.requestedArrivalTime || 'Nezadané'}</p>
                      <p><strong>Adresa príchodu kamióna:</strong> {res.truckArrivalAddress || 'Nezadané'}</p>
                      <p><strong>Región:</strong> {res.withinTtsk ? 'TTSK' : 'Mimo TTSK'}</p>
                      <p><strong>ID slotu:</strong> {res.slotId || 'Nezadané'}</p>
                    </div>

                    {res.purpose && (
                      <p className="mt-4 text-sm text-slate-700"><strong>Účel:</strong> {res.purpose}</p>
                    )}
                    {res.additionalNotes && (
                      <p className="mt-2 text-sm text-slate-700"><strong>Doplňujúce poznámky:</strong> {res.additionalNotes}</p>
                    )}
                    {res.materialRequirements && (
                      <p className="mt-2 text-sm text-slate-700"><strong>Materiálové požiadavky:</strong> {res.materialRequirements}</p>
                    )}
                    {Array.isArray(res.linkedSlotIds) && res.linkedSlotIds.length > 0 && (
                      <p className="mt-2 text-sm text-slate-700"><strong>Prepojené sloty:</strong> {res.linkedSlotIds.join(', ')}</p>
                    )}

                    {res.status === 'alternative_proposed' && res.alternativeProposal && (
                      <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900">
                        <p><strong>Navrhnutý alternatívny termín:</strong></p>
                        <p className="mt-1">
                          {formatDateTime(res.alternativeProposal.startTime)} - {formatDateTime(res.alternativeProposal.endTime)}
                        </p>
                        {res.alternativeProposal.note && (
                          <p className="mt-1 text-indigo-800">Poznámka admina: {res.alternativeProposal.note}</p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {res.status === 'alternative_proposed' && res.alternativeProposal && (
                        <>
                          <button
                            className="kira-btn-primary px-4 py-2 text-sm"
                            onClick={() => handleAcceptAlternative(res.id)}
                            disabled={processingReservationId === res.id}
                          >
                            {processingReservationId === res.id ? 'Spracúvam...' : 'Prijať alternatívny termín'}
                          </button>
                          <button
                            className="kira-btn-secondary px-4 py-2 text-sm"
                            onClick={() => handleRejectAlternative(res.id)}
                            disabled={processingReservationId === res.id}
                          >
                            {processingReservationId === res.id ? 'Spracúvam...' : 'Odmietnuť alternatívu'}
                          </button>
                        </>
                      )}
                      <button
                        className="kira-btn-secondary px-4 py-2 text-sm"
                        onClick={() => handleDownloadIcs(res.id, res.reservationCode)}
                      >
                        Stiahnuť ICS pozvánku
                      </button>
                      {!['cancelled', 'rejected', 'completed'].includes(res.status) && (
                        <button
                          className="kira-btn-danger px-4 py-2 text-sm"
                          onClick={() => handleCancelReservation(res.id)}
                          disabled={processingReservationId === res.id}
                        >
                          {processingReservationId === res.id ? 'Spracúvam...' : 'Zrušiť rezerváciu'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="kira-card space-y-4">
        <div>
          <p className="kira-eyebrow">Notifikácie</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">Simulované emaily</h2>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-600">Zatiaľ nemáte žiadne notifikácie.</p>
        ) : (
          <div className="space-y-3">
            {notifications.slice(0, 8).map((notification) => (
              <article key={notification.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-900">{notification.subject}</p>
                <p className="mt-1 text-sm text-slate-700">{notification.message}</p>
                <p className="mt-2 text-xs text-slate-500">{formatDateTime(notification.timestamp)}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
