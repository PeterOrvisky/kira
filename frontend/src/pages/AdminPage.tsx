import { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import { Navigate } from 'react-router-dom'
import apiClient from '@services/api'

interface ReservationItem {
  id: string
  status: 'submitted' | 'approved' | 'rejected' | string
  purpose?: string
  numberOfParticipants?: number
  technology?: string
  selectedTechnologies?: string[]
  createdAt?: string
  user?: {
    id?: string
    email?: string
    schoolName?: string
  }
}

interface CalendarSlot {
  id: string
  technology: string
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  status: 'available' | 'full' | 'blocked'
}

interface TechnologyConfigItem {
  name: string
  capacity: number
  durationHours: number
}

export default function AdminPage() {
  const user = useAuthStore(state => state.user)
  const [activeTab, setActiveTab] = useState('reservations')
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [slots, setSlots] = useState<CalendarSlot[]>([])
  const [technologies, setTechnologies] = useState<string[]>([])
  const [technologyConfigs, setTechnologyConfigs] = useState<TechnologyConfigItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processingReservationId, setProcessingReservationId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [technologyActionMessage, setTechnologyActionMessage] = useState<string | null>(null)
  const [technologyActionError, setTechnologyActionError] = useState<string | null>(null)
  const [termActionMessage, setTermActionMessage] = useState<string | null>(null)
  const [termActionError, setTermActionError] = useState<string | null>(null)
  const [technologySubmitting, setTechnologySubmitting] = useState(false)
  const [termSubmitting, setTermSubmitting] = useState(false)
  const [editingTechnologyName, setEditingTechnologyName] = useState<string | null>(null)
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null)
  const [technologyForm, setTechnologyForm] = useState<TechnologyConfigItem>({
    name: '',
    capacity: 12,
    durationHours: 2
  })
  const [editTechnologyForm, setEditTechnologyForm] = useState<TechnologyConfigItem>({
    name: '',
    capacity: 0,
    durationHours: 0
  })
  const [termForm, setTermForm] = useState({
    technology: '',
    date: '',
    time: '10:00',
    durationHours: 2,
    capacity: 12,
    status: 'available' as 'available' | 'full' | 'blocked'
  })
  const [editTermForm, setEditTermForm] = useState({
    technology: '',
    date: '',
    time: '10:00',
    durationHours: 2,
    capacity: 1,
    status: 'available' as 'available' | 'full' | 'blocked'
  })
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) {
      return
    }

    fetchAdminData()
  }, [isAdmin])

  const fetchAdminData = async () => {
    try {
      setLoading(true)
      const [reservationsResponse, slotsResponse, technologiesResponse, technologyConfigsResponse] = await Promise.all([
        apiClient.get('/api/reservations'),
        apiClient.get('/api/calendar'),
        apiClient.get('/api/calendar/technologies'),
        apiClient.get('/api/calendar/technology-configs')
      ])

      setReservations(reservationsResponse.data.data || [])
      setSlots(slotsResponse.data.data || [])
      setTechnologies(technologiesResponse.data.data || [])
      const fetchedConfigs = technologyConfigsResponse.data.data || []
      setTechnologyConfigs(fetchedConfigs)

      if (fetchedConfigs.length > 0) {
        setTermForm((prev) => {
          if (prev.technology) {
            return prev
          }

          const firstConfig = fetchedConfigs[0]
          return {
            ...prev,
            technology: firstConfig.name,
            capacity: firstConfig.capacity,
            durationHours: firstConfig.durationHours
          }
        })
      }
    } catch (error) {
      console.error('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  if (!isAdmin) {
    return <Navigate to="/" />
  }

  const pendingReservations = reservations.filter((r: any) => r.status === 'submitted')
  const approvedReservations = reservations.filter((r: any) => r.status === 'approved')
  const rejectedReservations = reservations.filter((r: any) => r.status === 'rejected')

  const technologySummaries = technologies.map((technologyName) => {
    const technologySlots = slots.filter((slot) => slot.technology === technologyName)
    const totalSlots = technologySlots.length
    const blockedSlots = technologySlots.filter((slot) => slot.status === 'blocked').length
    const fullSlots = technologySlots.filter((slot) => slot.status === 'full').length
    const availableSlots = technologySlots.filter((slot) => slot.status === 'available').length
    const totalCapacity = technologySlots.reduce((sum, slot) => sum + slot.capacity, 0)
    const totalBooked = technologySlots.reduce((sum, slot) => sum + slot.bookedCount, 0)

    return {
      technologyName,
      totalSlots,
      blockedSlots,
      fullSlots,
      availableSlots,
      totalCapacity,
      totalBooked,
      utilizationPercent: totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0
    }
  })

  const usersSummary = Object.values(
    reservations.reduce((acc, reservation) => {
      const key = reservation.user?.email || reservation.user?.id || 'unknown'
      if (!acc[key]) {
        acc[key] = {
          key,
          schoolName: reservation.user?.schoolName || 'Neznáma škola',
          email: reservation.user?.email || 'Neznámy e-mail',
          totalReservations: 0,
          submittedReservations: 0,
          approvedReservations: 0,
          rejectedReservations: 0,
          participants: 0
        }
      }

      acc[key].totalReservations += 1
      acc[key].participants += reservation.numberOfParticipants || 0

      if (reservation.status === 'submitted') {
        acc[key].submittedReservations += 1
      }
      if (reservation.status === 'approved') {
        acc[key].approvedReservations += 1
      }
      if (reservation.status === 'rejected') {
        acc[key].rejectedReservations += 1
      }

      return acc
    }, {} as Record<string, {
      key: string
      schoolName: string
      email: string
      totalReservations: number
      submittedReservations: number
      approvedReservations: number
      rejectedReservations: number
      participants: number
    }>)
  )

  const technologyReservationCounts = reservations.reduce((acc, reservation) => {
    const technologyList = Array.isArray(reservation.selectedTechnologies) && reservation.selectedTechnologies.length > 0
      ? reservation.selectedTechnologies
      : reservation.technology
        ? [reservation.technology]
        : []

    technologyList.forEach((technologyName) => {
      acc[technologyName] = (acc[technologyName] || 0) + 1
    })

    return acc
  }, {} as Record<string, number>)

  const topTechnologyEntries = Object.entries(technologyReservationCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  const toInputDate = (isoValue: string): string => {
    const date = new Date(isoValue)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const toInputTime = (isoValue: string): string => {
    const date = new Date(isoValue)
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  }

  const buildSlotTimes = (date: string, time: string, durationHours: number) => {
    const start = new Date(`${date}T${time}:00`)
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000)

    return {
      startTime: start.toISOString(),
      endTime: end.toISOString()
    }
  }

  const formatDateTime = (isoValue: string) =>
    new Date(isoValue).toLocaleString('sk-SK', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

  const handleApprove = async (reservationId: string) => {
    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/approve`)
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage('Rezervácia bola schválená.')
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Schválenie rezervácie zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleReject = async (reservationId: string) => {
    const rejectionReason = window.prompt('Dôvod zamietnutia (voliteľné):', '') || ''

    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/reject`, {
        rejectionReason
      })
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage('Rezervácia bola zamietnutá.')
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Zamietnutie rezervácie zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleTechnologyFormChange = (
    field: keyof TechnologyConfigItem,
    value: string | number
  ) => {
    setTechnologyForm((prev) => ({
      ...prev,
      [field]: field === 'name' ? String(value) : Number(value)
    }))
  }

  const handleCreateTechnology = async () => {
    try {
      setTechnologySubmitting(true)
      setTechnologyActionError(null)
      setTechnologyActionMessage(null)

      const response = await apiClient.post('/api/calendar/technology-configs', technologyForm)
      setTechnologyActionMessage(
        `${response.data?.message || 'Technológia bola pridaná.'} Vymazané rezervácie: ${response.data?.clearedReservations ?? 0}.`
      )

      setTechnologyForm({
        name: '',
        capacity: 12,
        durationHours: 2
      })

      await fetchAdminData()
    } catch (error: any) {
      setTechnologyActionError(error?.response?.data?.message || 'Pridanie technológie zlyhalo.')
    } finally {
      setTechnologySubmitting(false)
    }
  }

  const startEditTechnology = (config: TechnologyConfigItem) => {
    setEditingTechnologyName(config.name)
    setEditTechnologyForm({ ...config })
    setTechnologyActionError(null)
    setTechnologyActionMessage(null)
  }

  const cancelEditTechnology = () => {
    setEditingTechnologyName(null)
    setEditTechnologyForm({ name: '', capacity: 0, durationHours: 0 })
  }

  const handleUpdateTechnology = async (originalName: string) => {
    try {
      setTechnologySubmitting(true)
      setTechnologyActionError(null)
      setTechnologyActionMessage(null)

      const response = await apiClient.put(
        `/api/calendar/technology-configs/${encodeURIComponent(originalName)}`,
        editTechnologyForm
      )

      setTechnologyActionMessage(
        `${response.data?.message || 'Technológia bola upravená.'} Vymazané rezervácie: ${response.data?.clearedReservations ?? 0}.`
      )
      cancelEditTechnology()
      await fetchAdminData()
    } catch (error: any) {
      setTechnologyActionError(error?.response?.data?.message || 'Úprava technológie zlyhala.')
    } finally {
      setTechnologySubmitting(false)
    }
  }

  const handleDeleteTechnology = async (name: string) => {
    const confirmed = window.confirm(
      `Naozaj chceš odstrániť technológiu ${name}? Kalendár sa vygeneruje znova a existujúce demo rezervácie sa vymažú.`
    )
    if (!confirmed) {
      return
    }

    try {
      setTechnologySubmitting(true)
      setTechnologyActionError(null)
      setTechnologyActionMessage(null)

      const response = await apiClient.delete(
        `/api/calendar/technology-configs/${encodeURIComponent(name)}`
      )

      setTechnologyActionMessage(
        `${response.data?.message || 'Technológia bola odstránená.'} Vymazané rezervácie: ${response.data?.clearedReservations ?? 0}.`
      )
      await fetchAdminData()
    } catch (error: any) {
      setTechnologyActionError(error?.response?.data?.message || 'Odstránenie technológie zlyhalo.')
    } finally {
      setTechnologySubmitting(false)
    }
  }

  const handleTermTechnologyChange = (technologyName: string) => {
    const selectedConfig = technologyConfigs.find((config) => config.name === technologyName)
    setTermForm((prev) => ({
      ...prev,
      technology: technologyName,
      capacity: selectedConfig?.capacity ?? prev.capacity,
      durationHours: selectedConfig?.durationHours ?? prev.durationHours
    }))
  }

  const handleCreateTerm = async () => {
    if (!termForm.technology || !termForm.date || !termForm.time) {
      setTermActionError('Vyplňte technológiu, dátum a čas začiatku termínu.')
      return
    }

    try {
      setTermSubmitting(true)
      setTermActionError(null)
      setTermActionMessage(null)

      const slotTimes = buildSlotTimes(termForm.date, termForm.time, Number(termForm.durationHours))
      const response = await apiClient.post('/api/calendar/admin-slots', {
        technology: termForm.technology,
        startTime: slotTimes.startTime,
        endTime: slotTimes.endTime,
        capacity: Number(termForm.capacity),
        status: termForm.status
      })

      setTermActionMessage(response.data?.message || 'Termín bol pridaný.')
      await fetchAdminData()
    } catch (error: any) {
      setTermActionError(error?.response?.data?.message || 'Pridanie termínu zlyhalo.')
    } finally {
      setTermSubmitting(false)
    }
  }

  const startEditTerm = (slot: CalendarSlot) => {
    const durationHours = Number(
      ((new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) / (60 * 60 * 1000)).toFixed(2)
    )

    setEditingSlotId(slot.id)
    setEditTermForm({
      technology: slot.technology,
      date: toInputDate(slot.startTime),
      time: toInputTime(slot.startTime),
      durationHours,
      capacity: slot.capacity,
      status: slot.status
    })
    setTermActionError(null)
    setTermActionMessage(null)
  }

  const cancelEditTerm = () => {
    setEditingSlotId(null)
  }

  const handleUpdateTerm = async (slotId: string) => {
    if (!editTermForm.technology || !editTermForm.date || !editTermForm.time) {
      setTermActionError('Vyplňte technológiu, dátum a čas začiatku termínu.')
      return
    }

    try {
      setTermSubmitting(true)
      setTermActionError(null)
      setTermActionMessage(null)

      const slotTimes = buildSlotTimes(
        editTermForm.date,
        editTermForm.time,
        Number(editTermForm.durationHours)
      )

      const response = await apiClient.put(`/api/calendar/admin-slots/${slotId}`, {
        technology: editTermForm.technology,
        startTime: slotTimes.startTime,
        endTime: slotTimes.endTime,
        capacity: Number(editTermForm.capacity),
        status: editTermForm.status
      })

      setTermActionMessage(response.data?.message || 'Termín bol upravený.')
      setEditingSlotId(null)
      await fetchAdminData()
    } catch (error: any) {
      setTermActionError(error?.response?.data?.message || 'Úprava termínu zlyhala.')
    } finally {
      setTermSubmitting(false)
    }
  }

  const handleDeleteTerm = async (slot: CalendarSlot) => {
    const confirmed = window.confirm(
      `Naozaj chceš odstrániť termín ${slot.technology} (${formatDateTime(slot.startTime)})?`
    )
    if (!confirmed) {
      return
    }

    try {
      setTermSubmitting(true)
      setTermActionError(null)
      setTermActionMessage(null)

      const response = await apiClient.delete(`/api/calendar/admin-slots/${slot.id}`)
      setTermActionMessage(response.data?.message || 'Termín bol odstránený.')
      await fetchAdminData()
    } catch (error: any) {
      setTermActionError(error?.response?.data?.message || 'Odstránenie termínu zlyhalo.')
    } finally {
      setTermSubmitting(false)
    }
  }

  const sortedSlots = [...slots].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  )

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Administrácia</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Administrátorský panel</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Kontrolujte rezervácie, spravujte technológie a pripravujte reporty.</p>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-3 rounded-[1.5rem] border border-slate-200 bg-white/70 p-3 shadow-sm">
        {['reservations', 'technologies', 'users', 'reports'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              activeTab === tab
                ? 'bg-blue-700 text-white shadow-lg shadow-blue-700/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            {tab === 'reservations' ? 'rezervácie' : tab === 'technologies' ? 'technológie' : tab === 'users' ? 'užívatelia' : 'reporty'}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'reservations' && (
        <div className="kira-card space-y-6">
          <h2 className="text-3xl font-bold text-slate-950">Čakajúce rezervácie</h2>
          {actionMessage && <div className="kira-alert-success">{actionMessage}</div>}
          {actionError && <div className="kira-alert-error">{actionError}</div>}
          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : (
            <div className="space-y-4">
              {pendingReservations.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">Žiadne čakajúce rezervácie</div>
              ) : (
                pendingReservations.map((res: any) => (
                  <div key={res.id} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-lg font-bold text-slate-950">{res.user?.schoolName || 'Neznáma škola'}</p>
                        <p className="text-sm text-slate-600">{res.purpose}</p>
                        {Array.isArray(res.selectedTechnologies) && res.selectedTechnologies.length > 0 && (
                          <p className="text-sm text-slate-600">Technológie: {res.selectedTechnologies.join(', ')}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          className="kira-btn-primary px-4 py-2 text-sm"
                          onClick={() => handleApprove(res.id)}
                          disabled={processingReservationId === res.id}
                        >
                          {processingReservationId === res.id ? 'Spracúvam...' : 'Schváliť'}
                        </button>
                        <button
                          className="kira-btn-danger px-4 py-2 text-sm"
                          onClick={() => handleReject(res.id)}
                          disabled={processingReservationId === res.id}
                        >
                          {processingReservationId === res.id ? 'Spracúvam...' : 'Zamietnuť'}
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
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Správa technológií</h2>
          {technologyActionMessage && <div className="kira-alert-success">{technologyActionMessage}</div>}
          {technologyActionError && <div className="kira-alert-error">{technologyActionError}</div>}
          {termActionMessage && <div className="kira-alert-success">{termActionMessage}</div>}
          {termActionError && <div className="kira-alert-error">{termActionError}</div>}

          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
            <h3 className="text-xl font-bold text-slate-950">Pridať novú technológiu</h3>
            <p className="mt-2 text-sm text-slate-600">
              Upravujete tieto hodnoty: názov technológie, kapacita slotu (max počet miest) a trvanie slotu v hodinách.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Meno technológie</span>
                <input
                  className="kira-input"
                  placeholder="Robotika"
                  value={technologyForm.name}
                  onChange={(event) => handleTechnologyFormChange('name', event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kapacita slotu</span>
                <input
                  type="number"
                  min={1}
                  className="kira-input"
                  placeholder="16"
                  value={technologyForm.capacity}
                  onChange={(event) => handleTechnologyFormChange('capacity', event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trvanie slotu (h)</span>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  className="kira-input"
                  placeholder="2"
                  value={technologyForm.durationHours}
                  onChange={(event) => handleTechnologyFormChange('durationHours', event.target.value)}
                />
              </label>
            </div>
            <p className="mt-3 text-xs text-slate-500">Príklad: Robotika, 16, 2 znamená 16 miest v jednom 2-hodinovom slote.</p>
            <button
              className="kira-btn-primary mt-4 px-4 py-2 text-sm"
              disabled={technologySubmitting}
              onClick={handleCreateTechnology}
            >
              {technologySubmitting ? 'Spracúvam...' : 'Pridať technológiu'}
            </button>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
            <h3 className="text-xl font-bold text-slate-950">Termíny technológií v kalendári</h3>
            <p className="mt-2 text-sm text-slate-600">
              Tu nastavíte konkrétne dátumy a časy termínov. Tieto termíny sa okamžite zobrazia na stránke Kalendár.
            </p>
            <div className="mt-4 grid gap-3 lg:grid-cols-6">
              <label className="space-y-1 lg:col-span-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Technológia</span>
                <select
                  className="kira-input"
                  value={termForm.technology}
                  onChange={(event) => handleTermTechnologyChange(event.target.value)}
                >
                  <option value="">Vyber technológiu</option>
                  {technologyConfigs.map((config) => (
                    <option key={config.name} value={config.name}>{config.name}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Dátum</span>
                <input
                  type="date"
                  className="kira-input"
                  value={termForm.date}
                  onChange={(event) => setTermForm((prev) => ({ ...prev, date: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Čas začiatku</span>
                <input
                  type="time"
                  className="kira-input"
                  value={termForm.time}
                  onChange={(event) => setTermForm((prev) => ({ ...prev, time: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trvanie (h)</span>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  className="kira-input"
                  value={termForm.durationHours}
                  onChange={(event) =>
                    setTermForm((prev) => ({ ...prev, durationHours: Number(event.target.value) }))
                  }
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kapacita</span>
                <input
                  type="number"
                  min={1}
                  className="kira-input"
                  value={termForm.capacity}
                  onChange={(event) =>
                    setTermForm((prev) => ({ ...prev, capacity: Number(event.target.value) }))
                  }
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stav</span>
                <select
                  className="kira-input"
                  value={termForm.status}
                  onChange={(event) =>
                    setTermForm((prev) => ({
                      ...prev,
                      status: event.target.value as 'available' | 'full' | 'blocked'
                    }))
                  }
                >
                  <option value="available">Dostupný</option>
                  <option value="full">Plný</option>
                  <option value="blocked">Blokovaný</option>
                </select>
              </label>
            </div>
            <button
              className="kira-btn-primary mt-4 px-4 py-2 text-sm"
              disabled={termSubmitting}
              onClick={handleCreateTerm}
            >
              {termSubmitting ? 'Spracúvam...' : 'Uložiť termín do kalendára'}
            </button>
          </div>

          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : (
            <>
            <div className="grid gap-4 md:grid-cols-2">
              {technologySummaries.map((summary) => (
                <article key={summary.technologyName} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                  {editingTechnologyName === summary.technologyName ? (
                    <div className="grid gap-2 sm:grid-cols-3">
                      <label className="space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Meno</span>
                        <input
                          className="kira-input"
                          value={editTechnologyForm.name}
                          onChange={(event) =>
                            setEditTechnologyForm((prev) => ({ ...prev, name: event.target.value }))
                          }
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kapacita</span>
                        <input
                          className="kira-input"
                          type="number"
                          min={1}
                          value={editTechnologyForm.capacity}
                          onChange={(event) =>
                            setEditTechnologyForm((prev) => ({
                              ...prev,
                              capacity: Number(event.target.value)
                            }))
                          }
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trvanie (h)</span>
                        <input
                          className="kira-input"
                          type="number"
                          min={0.5}
                          step={0.5}
                          value={editTechnologyForm.durationHours}
                          onChange={(event) =>
                            setEditTechnologyForm((prev) => ({
                              ...prev,
                              durationHours: Number(event.target.value)
                            }))
                          }
                        />
                      </label>
                    </div>
                  ) : (
                    <h3 className="text-xl font-bold text-slate-950">{summary.technologyName}</h3>
                  )}
                  <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                    <p>Sloty celkom: <strong>{summary.totalSlots}</strong></p>
                    <p>Voľné sloty: <strong>{summary.availableSlots}</strong></p>
                    <p>Plné sloty: <strong>{summary.fullSlots}</strong></p>
                    <p>Blokované sloty: <strong>{summary.blockedSlots}</strong></p>
                    <p>Kapacita: <strong>{summary.totalBooked} / {summary.totalCapacity}</strong></p>
                    <p>Využitie: <strong>{summary.utilizationPercent}%</strong></p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {editingTechnologyName === summary.technologyName ? (
                      <>
                        <button
                          className="kira-btn-primary px-4 py-2 text-sm"
                          disabled={technologySubmitting}
                          onClick={() => handleUpdateTechnology(summary.technologyName)}
                        >
                          Uložiť
                        </button>
                        <button
                          className="kira-btn-secondary px-4 py-2 text-sm"
                          disabled={technologySubmitting}
                          onClick={cancelEditTechnology}
                        >
                          Zrušiť
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="kira-btn-secondary px-4 py-2 text-sm"
                          disabled={technologySubmitting}
                          onClick={() => {
                            const config = technologyConfigs.find(
                              (item) => item.name === summary.technologyName
                            )
                            if (config) {
                              startEditTechnology(config)
                            }
                          }}
                        >
                          Upraviť
                        </button>
                        <button
                          className="kira-btn-danger px-4 py-2 text-sm"
                          disabled={technologySubmitting}
                          onClick={() => handleDeleteTechnology(summary.technologyName)}
                        >
                          Odstrániť
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
              <h3 className="text-xl font-bold text-slate-950">Aktuálne termíny</h3>
              <div className="mt-4 space-y-3">
                {sortedSlots.length === 0 ? (
                  <p className="text-sm text-slate-600">Zatiaľ nie sú vytvorené žiadne termíny.</p>
                ) : (
                  sortedSlots.slice(0, 40).map((slot) => {
                    const durationHours = Number(
                      ((new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) / (60 * 60 * 1000)).toFixed(2)
                    )

                    return (
                      <div key={slot.id} className="rounded-xl border border-slate-200 p-4">
                        {editingSlotId === slot.id ? (
                          <div className="grid gap-3 lg:grid-cols-6">
                            <select
                              className="kira-input lg:col-span-2"
                              value={editTermForm.technology}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({ ...prev, technology: event.target.value }))
                              }
                            >
                              {technologyConfigs.map((config) => (
                                <option key={config.name} value={config.name}>{config.name}</option>
                              ))}
                            </select>
                            <input
                              type="date"
                              className="kira-input"
                              value={editTermForm.date}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({ ...prev, date: event.target.value }))
                              }
                            />
                            <input
                              type="time"
                              className="kira-input"
                              value={editTermForm.time}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({ ...prev, time: event.target.value }))
                              }
                            />
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              className="kira-input"
                              value={editTermForm.durationHours}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({
                                  ...prev,
                                  durationHours: Number(event.target.value)
                                }))
                              }
                            />
                            <input
                              type="number"
                              min={1}
                              className="kira-input"
                              value={editTermForm.capacity}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({
                                  ...prev,
                                  capacity: Number(event.target.value)
                                }))
                              }
                            />
                            <select
                              className="kira-input"
                              value={editTermForm.status}
                              onChange={(event) =>
                                setEditTermForm((prev) => ({
                                  ...prev,
                                  status: event.target.value as 'available' | 'full' | 'blocked'
                                }))
                              }
                            >
                              <option value="available">Dostupný</option>
                              <option value="full">Plný</option>
                              <option value="blocked">Blokovaný</option>
                            </select>
                            <div className="flex flex-wrap gap-2 lg:col-span-6">
                              <button
                                className="kira-btn-primary px-4 py-2 text-sm"
                                disabled={termSubmitting}
                                onClick={() => handleUpdateTerm(slot.id)}
                              >
                                Uložiť zmenu termínu
                              </button>
                              <button
                                className="kira-btn-secondary px-4 py-2 text-sm"
                                disabled={termSubmitting}
                                onClick={cancelEditTerm}
                              >
                                Zrušiť
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                              <p className="font-semibold text-slate-900">{slot.technology}</p>
                              <p className="text-sm text-slate-600">
                                {formatDateTime(slot.startTime)} - {formatDateTime(slot.endTime)}
                              </p>
                              <p className="text-xs text-slate-500">
                                Trvanie: {durationHours} h | Kapacita: {slot.bookedCount}/{slot.capacity} | Stav: {slot.status}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                className="kira-btn-secondary px-4 py-2 text-sm"
                                disabled={termSubmitting}
                                onClick={() => startEditTerm(slot)}
                              >
                                Upraviť termín
                              </button>
                              <button
                                className="kira-btn-danger px-4 py-2 text-sm"
                                disabled={termSubmitting}
                                onClick={() => handleDeleteTerm(slot)}
                              >
                                Odstrániť termín
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
            </>
          )}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Poznámka: Pri zmene konfigurácie technológií sa demo kalendár vygeneruje znova a existujúce demo rezervácie sa resetujú. Termíny však môžete následne ručne spravovať v sekcii vyššie.
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Správa užívateľov</h2>
          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : usersSummary.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">
              Zatiaľ nie sú dostupné žiadne používateľské dáta.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[1.5rem] border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Škola</th>
                    <th className="px-4 py-3 font-semibold">E-mail</th>
                    <th className="px-4 py-3 font-semibold">Rezervácie</th>
                    <th className="px-4 py-3 font-semibold">Čakajúce</th>
                    <th className="px-4 py-3 font-semibold">Schválené</th>
                    <th className="px-4 py-3 font-semibold">Zamietnuté</th>
                    <th className="px-4 py-3 font-semibold">Účastníci</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {usersSummary.map((userSummary) => (
                    <tr key={userSummary.key}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{userSummary.schoolName}</td>
                      <td className="px-4 py-3">{userSummary.email}</td>
                      <td className="px-4 py-3">{userSummary.totalReservations}</td>
                      <td className="px-4 py-3">{userSummary.submittedReservations}</td>
                      <td className="px-4 py-3">{userSummary.approvedReservations}</td>
                      <td className="px-4 py-3">{userSummary.rejectedReservations}</td>
                      <td className="px-4 py-3">{userSummary.participants}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Poznámka: V demo režime je zoznam používateľov odvodený z existujúcich rezervácií.
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Reporty a analytika</h2>
          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Rezervácie spolu</p>
                  <p className="mt-2 text-2xl font-bold text-slate-950">{reservations.length}</p>
                </div>
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Čakajúce</p>
                  <p className="mt-2 text-2xl font-bold text-amber-700">{pendingReservations.length}</p>
                </div>
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Schválené</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-700">{approvedReservations.length}</p>
                </div>
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Zamietnuté</p>
                  <p className="mt-2 text-2xl font-bold text-rose-700">{rejectedReservations.length}</p>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                <h3 className="mb-4 text-xl font-bold text-slate-950">Najčastejšie rezervované technológie</h3>
                {topTechnologyEntries.length === 0 ? (
                  <p className="text-sm text-slate-600">Zatiaľ nie sú k dispozícii dáta.</p>
                ) : (
                  <div className="space-y-3">
                    {topTechnologyEntries.map(([technologyName, count]) => (
                      <div key={technologyName}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-800">{technologyName}</span>
                          <span className="text-slate-600">{count} rezervácií</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200">
                          <div
                            className="h-2 rounded-full bg-blue-600"
                            style={{
                              width: `${Math.max(8, Math.round((count / (topTechnologyEntries[0][1] || 1)) * 100))}%`
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Poznámka: Reporty sú počítané z aktuálnych demo dát bez historickej archivácie.
          </div>
        </div>
      )}
    </div>
  )
}
