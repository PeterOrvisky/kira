import { useState, useEffect } from 'react'
import { useAuthStore } from '@store/authStore'
import { Navigate } from 'react-router-dom'
import apiClient from '@services/api'

interface ReservationItem {
  id: string
  reservationCode?: string
  status: 'submitted' | 'approved' | 'rejected' | string
  purpose?: string
  truckArrivalAddress?: string
  numberOfParticipants?: number
  technology?: string
  selectedTechnologies?: string[]
  userAlternativeResponse?: {
    decision: 'accepted' | 'rejected'
    reason?: string | null
    decidedAt: string
  } | null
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

interface AdminAuditLogItem {
  id: string
  timestamp: string
  action: string
  location: string
  entityType: string
  entityId?: string
  summary: string
  actor?: {
    id?: string
    email?: string
    role?: string
  }
}

export default function AdminPage() {
  const user = useAuthStore(state => state.user)
  const getTomorrowDate = (): Date => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() + 1)
    return date
  }

  const normalizeDate = (date: Date): Date => {
    const normalized = new Date(date)
    normalized.setHours(0, 0, 0, 0)
    return normalized
  }

  const isDateBeforeTomorrow = (date: Date): boolean => {
    return normalizeDate(date).getTime() < getTomorrowDate().getTime()
  }

  const [activeTab, setActiveTab] = useState('reservations')
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [slots, setSlots] = useState<CalendarSlot[]>([])
  const [technologies, setTechnologies] = useState<string[]>([])
  const [technologyConfigs, setTechnologyConfigs] = useState<TechnologyConfigItem[]>([])
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processingReservationId, setProcessingReservationId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [technologyActionMessage, setTechnologyActionMessage] = useState<string | null>(null)
  const [technologyActionError, setTechnologyActionError] = useState<string | null>(null)
  const [termActionMessage, setTermActionMessage] = useState<string | null>(null)
  const [termActionError, setTermActionError] = useState<string | null>(null)
  const [logOnlyReservationDecisions, setLogOnlyReservationDecisions] = useState(false)
  const [logReservationIdFilter, setLogReservationIdFilter] = useState('')
  const [logFromTimeFilter, setLogFromTimeFilter] = useState('')
  const [logToTimeFilter, setLogToTimeFilter] = useState('')
  const [technologySubmitting, setTechnologySubmitting] = useState(false)
  const [termSubmitting, setTermSubmitting] = useState(false)
  const [editingTechnologyName, setEditingTechnologyName] = useState<string | null>(null)
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null)
  const [isTermModalOpen, setIsTermModalOpen] = useState(false)
  const [termCalendarMonth, setTermCalendarMonth] = useState(new Date())
  const [selectedTermDate, setSelectedTermDate] = useState(() => getTomorrowDate())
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
    time: '',
    durationHours: '',
    capacity: '',
    status: '' as '' | 'available' | 'full' | 'blocked'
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
      const [
        reservationsResponse,
        slotsResponse,
        technologiesResponse,
        technologyConfigsResponse,
        auditLogsResponse
      ] = await Promise.all([
        apiClient.get('/api/reservations'),
        apiClient.get('/api/calendar'),
        apiClient.get('/api/calendar/technologies'),
        apiClient.get('/api/calendar/technology-configs'),
        apiClient.get('/api/admin/audit-logs')
      ])

      setReservations(reservationsResponse.data.data || [])
      setSlots(slotsResponse.data.data || [])
      setTechnologies(technologiesResponse.data.data || [])
      const fetchedConfigs = technologyConfigsResponse.data.data || []
      setTechnologyConfigs(fetchedConfigs)
      setAuditLogs(auditLogsResponse.data.data || [])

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
  const needsInfoReservations = reservations.filter((r: any) => r.status === 'needs_info')
  const alternativeReservations = reservations.filter((r: any) => r.status === 'alternative_proposed')
  const approvedReservations = reservations.filter((r: any) => r.status === 'approved')
  const completedReservations = reservations.filter((r: any) => r.status === 'completed')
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

  const getAuditActionLabel = (action: string) => {
    if (action === 'reservation.approve') return 'Rezervácia akceptovaná'
    if (action === 'reservation.reject') return 'Rezervácia zamietnutá'
    if (action === 'reservation.reset') return 'Rezervácie resetované'
    if (action === 'technology.create') return 'Technológia vytvorená'
    if (action === 'technology.update') return 'Technológia upravená'
    if (action === 'technology.delete') return 'Technológia odstránená'
    if (action === 'slot.create') return 'Termín vytvorený'
    if (action === 'slot.update') return 'Termín upravený'
    if (action === 'slot.delete') return 'Termín odstránený'
    return action
  }

  const filteredAuditLogs = auditLogs.filter((entry) => {
    const isReservationDecisionAction =
      entry.action === 'reservation.approve' || entry.action === 'reservation.reject'

    if (logOnlyReservationDecisions && !isReservationDecisionAction) {
      return false
    }

    const normalizedReservationIdFilter = logReservationIdFilter.trim().toLowerCase()
    if (normalizedReservationIdFilter) {
      const entityIdValue = (entry.entityId || '').toLowerCase()
      const summaryValue = (entry.summary || '').toLowerCase()
      if (
        !entityIdValue.includes(normalizedReservationIdFilter) &&
        !summaryValue.includes(normalizedReservationIdFilter)
      ) {
        return false
      }
    }

    const entryTime = new Date(entry.timestamp).getTime()

    if (logFromTimeFilter) {
      const fromTime = new Date(logFromTimeFilter).getTime()
      if (!Number.isNaN(fromTime) && entryTime < fromTime) {
        return false
      }
    }

    if (logToTimeFilter) {
      const toTime = new Date(logToTimeFilter).getTime()
      if (!Number.isNaN(toTime) && entryTime > toTime) {
        return false
      }
    }

    return true
  })

  const toInputDate = (isoValue: string): string => {
    const date = new Date(isoValue)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const formatDateForInput = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const getMinCreateTermDate = (): string => {
    const minDate = new Date()
    minDate.setHours(0, 0, 0, 0)
    minDate.setDate(minDate.getDate() + 1)
    return formatDateForInput(minDate)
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

  const getStatusLabel = (status: 'available' | 'full' | 'blocked') => {
    if (status === 'available') return 'Voľný'
    if (status === 'full') return 'Plný'
    return 'Blokovaný'
  }

  const getStatusClasses = (status: 'available' | 'full' | 'blocked') => {
    if (status === 'available') {
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200'
    }
    if (status === 'full') {
      return 'bg-rose-100 text-rose-800 border border-rose-200'
    }
    return 'bg-slate-200 text-slate-700 border border-slate-300'
  }

  const parsePromptDateTimeToIso = (value: string): string | null => {
    const normalized = value.trim().replace(' ', 'T')
    const simpleMatch = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(normalized)

    if (simpleMatch) {
      const parsed = new Date(`${simpleMatch[1]}T${simpleMatch[2]}:00`)
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString()
      }
    }

    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) {
      return null
    }

    return parsed.toISOString()
  }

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
      await fetchAdminData()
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
      await fetchAdminData()
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Zamietnutie rezervácie zlyhalo.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleRequestInfo = async (reservationId: string) => {
    const reason = window.prompt('Čo má škola doplniť?', '') || ''

    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/request-info`, {
        reason
      })
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage('Rezervácia bola vrátená na doplnenie.')
      await fetchAdminData()
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Operácia zlyhala.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleProposeAlternative = async (reservationId: string) => {
    const startPromptValue = window.prompt(
      'Zadajte ZAČIATOK alternatívneho termínu presne vo formáte RRRR-MM-DD HH:MM (napr. 2026-05-20 09:00):',
      ''
    ) || ''
    const endPromptValue = window.prompt(
      'Zadajte KONIEC alternatívneho termínu presne vo formáte RRRR-MM-DD HH:MM (napr. 2026-05-20 11:00):',
      ''
    ) || ''
    const reason = window.prompt(
      'Poznámka pre školu (voliteľné) - napr. dôvod zmeny termínu:',
      ''
    ) || ''

    if (!startPromptValue || !endPromptValue) {
      setActionError('Alternatívny začiatok aj koniec sú povinné.')
      return
    }

    const alternativeStartTime = parsePromptDateTimeToIso(startPromptValue)
    const alternativeEndTime = parsePromptDateTimeToIso(endPromptValue)

    if (!alternativeStartTime || !alternativeEndTime) {
      setActionError('Neplatný formát dátumu/času. Použite formát RRRR-MM-DD HH:MM.')
      return
    }

    if (new Date(alternativeEndTime).getTime() <= new Date(alternativeStartTime).getTime()) {
      setActionError('Koniec termínu musí byť neskôr ako začiatok.')
      return
    }

    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/propose-alternative`, {
        alternativeStartTime,
        alternativeEndTime,
        reason
      })
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage('Bol navrhnutý alternatívny termín.')
      await fetchAdminData()
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Návrh alternatívy zlyhal.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleComplete = async (reservationId: string) => {
    try {
      setProcessingReservationId(reservationId)
      setActionError(null)
      setActionMessage(null)

      const response = await apiClient.post(`/api/reservations/${reservationId}/complete`)
      const updated = response.data?.data

      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? updated : reservation))
      )
      setActionMessage('Rezervácia bola označená ako prebehnutá.')
      await fetchAdminData()
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'Zmena stavu zlyhala.')
    } finally {
      setProcessingReservationId(null)
    }
  }

  const handleExportReservationsCsv = async () => {
    try {
      const response = await apiClient.get('/api/exports/reservations.csv', {
        responseType: 'blob'
      })

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'reservations-demo-export.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error: any) {
      setActionError(error?.response?.data?.error || 'CSV export zlyhal.')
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
      setTechnologyActionMessage(response.data?.message || 'Technológia bola pridaná.')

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

      setTechnologyActionMessage(response.data?.message || 'Technológia bola upravená.')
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

      setTechnologyActionMessage(response.data?.message || 'Technológia bola odstránená.')
      await fetchAdminData()
    } catch (error: any) {
      setTechnologyActionError(error?.response?.data?.message || 'Odstránenie technológie zlyhalo.')
    } finally {
      setTechnologySubmitting(false)
    }
  }

  const handleTermTechnologyChange = (technologyName: string) => {
    setTermForm((prev) => ({
      ...prev,
      technology: technologyName
    }))
  }

  const handleCreateTerm = async () => {
    if (
      !termForm.technology ||
      !termForm.date ||
      !termForm.time ||
      termForm.durationHours === '' ||
      termForm.capacity === '' ||
      !termForm.status
    ) {
      setTermActionError('Vyplňte všetky polia pre nový termín.')
      return
    }

    const durationHours = Number(termForm.durationHours)
    const capacity = Number(termForm.capacity)
    const minCreateTermDate = getMinCreateTermDate()

    if (termForm.date < minCreateTermDate) {
      setTermActionError('Nový termín je možné vytvoriť najskôr od zajtra.')
      return
    }

    if (!Number.isFinite(durationHours) || durationHours <= 0 || !Number.isFinite(capacity) || capacity < 1) {
      setTermActionError('Trvanie musí byť kladné číslo a kapacita musí byť aspoň 1.')
      return
    }

    try {
      setTermSubmitting(true)
      setTermActionError(null)
      setTermActionMessage(null)

      const slotTimes = buildSlotTimes(termForm.date, termForm.time, durationHours)
      const response = await apiClient.post('/api/calendar/admin-slots', {
        technology: termForm.technology,
        startTime: slotTimes.startTime,
        endTime: slotTimes.endTime,
        capacity,
        status: termForm.status
      })

      const createdDate = new Date(`${termForm.date}T00:00:00`)
      setSelectedTermDate(createdDate)
      setTermCalendarMonth(new Date(createdDate.getFullYear(), createdDate.getMonth(), 1))
      setIsTermModalOpen(false)
      setTermForm({
        technology: '',
        date: '',
        time: '',
        durationHours: '',
        capacity: '',
        status: ''
      })
      setTermActionMessage(response.data?.message || 'Termín bol pridaný.')
      await fetchAdminData()
    } catch (error: any) {
      setTermActionError(error?.response?.data?.message || 'Pridanie termínu zlyhalo.')
    } finally {
      setTermSubmitting(false)
    }
  }

  const openCreateTermModal = () => {
    if (isDateBeforeTomorrow(selectedTermDate)) {
      setTermActionError('Termín je možné pridať iba od zajtrajšieho dňa.')
      return
    }

    const minCreateTermDate = getMinCreateTermDate()
    const selectedDate = toInputDate(selectedTermDate.toISOString())
    const prefillingDate = selectedDate >= minCreateTermDate ? selectedDate : minCreateTermDate

    setTermForm({
      technology: '',
      date: prefillingDate,
      time: '',
      durationHours: '',
      capacity: '',
      status: ''
    })
    setTermActionError(null)
    setTermActionMessage(null)
    setIsTermModalOpen(true)
  }

  const startEditTerm = (slot: CalendarSlot) => {
    const durationHours = Number(
      ((new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) / (60 * 60 * 1000)).toFixed(2)
    )

    setEditingSlotId(slot.id)
    setTermCalendarMonth(new Date(slot.startTime))
    setSelectedTermDate(new Date(slot.startTime))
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

  const termCalendarDays = (() => {
    const year = termCalendarMonth.getFullYear()
    const month = termCalendarMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days: (number | null)[] = []
    for (let i = 0; i < startingDayOfWeek; i += 1) {
      days.push(null)
    }
    for (let i = 1; i <= daysInMonth; i += 1) {
      days.push(i)
    }

    return days
  })()

  const termSlotsForMonth = sortedSlots.filter((slot) => {
    const slotDate = new Date(slot.startTime)
    return (
      slotDate.getFullYear() === termCalendarMonth.getFullYear() &&
      slotDate.getMonth() === termCalendarMonth.getMonth()
    )
  })

  const termSlotsByDay = termSlotsForMonth.reduce((acc, slot) => {
    const day = new Date(slot.startTime).getDate()
    acc[day] = (acc[day] || 0) + 1
    return acc
  }, {} as Record<number, number>)

  const slotsForSelectedTermDate = termSlotsForMonth
    .filter((slot) => {
      const slotDate = new Date(slot.startTime)
      return (
        slotDate.getFullYear() === selectedTermDate.getFullYear() &&
        slotDate.getMonth() === selectedTermDate.getMonth() &&
        slotDate.getDate() === selectedTermDate.getDate()
      )
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  const termMonthName = termCalendarMonth.toLocaleDateString('sk-SK', {
    month: 'long',
    year: 'numeric'
  })

  const handlePrevTermMonth = () => {
    const nextMonth = new Date(termCalendarMonth.getFullYear(), termCalendarMonth.getMonth() - 1, 1)
    setTermCalendarMonth(nextMonth)

    const day = Math.min(
      selectedTermDate.getDate(),
      new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
    )
    setSelectedTermDate(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day))
  }

  const handleNextTermMonth = () => {
    const nextMonth = new Date(termCalendarMonth.getFullYear(), termCalendarMonth.getMonth() + 1, 1)
    setTermCalendarMonth(nextMonth)

    const day = Math.min(
      selectedTermDate.getDate(),
      new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
    )
    setSelectedTermDate(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day))
  }

  const handleTermDateClick = (day: number | null) => {
    if (day === null) {
      return
    }

    const clickedDate = new Date(termCalendarMonth.getFullYear(), termCalendarMonth.getMonth(), day)
    if (isDateBeforeTomorrow(clickedDate)) {
      return
    }

    setSelectedTermDate(clickedDate)
  }

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Administrácia</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Administrátorský panel</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Kontrolujte rezervácie, spravujte technológie a pripravujte reporty.</p>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-3 rounded-[1.5rem] border border-slate-200 bg-white/70 p-3 shadow-sm">
        {['reservations', 'technologies', 'terms', 'users', 'reports', 'logs'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              activeTab === tab
                ? 'bg-blue-700 text-white shadow-lg shadow-blue-700/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            {tab === 'reservations'
              ? 'rezervácie'
              : tab === 'technologies'
                ? 'technológie'
                : tab === 'terms'
                  ? 'termíny'
                  : tab === 'users'
                    ? 'užívatelia'
                      : tab === 'logs'
                        ? 'logy'
                    : 'reporty'}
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
                        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                          ID rezervácie: {res.reservationCode || res.id}
                        </p>
                        <p className="text-sm text-slate-600">{res.purpose}</p>
                        {res.truckArrivalAddress && (
                          <p className="text-sm text-slate-600">Adresa príchodu kamióna: {res.truckArrivalAddress}</p>
                        )}
                        {Array.isArray(res.selectedTechnologies) && res.selectedTechnologies.length > 0 && (
                          <p className="text-sm text-slate-600">Technológie: {res.selectedTechnologies.join(', ')}</p>
                        )}
                        {res.userAlternativeResponse?.decision === 'rejected' && (
                          <p className="text-sm font-medium text-indigo-700">
                            Používateľ odmietol alternatívu. Teraz je možné už len schváliť alebo zamietnuť.
                          </p>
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
                        {res.userAlternativeResponse?.decision !== 'rejected' && (
                          <>
                            <button
                              className="kira-btn-secondary px-4 py-2 text-sm"
                              onClick={() => handleRequestInfo(res.id)}
                              disabled={processingReservationId === res.id}
                            >
                              Vrátiť na doplnenie
                            </button>
                            <button
                              className="kira-btn-secondary px-4 py-2 text-sm"
                              onClick={() => handleProposeAlternative(res.id)}
                              disabled={processingReservationId === res.id}
                            >
                              Navrhnúť alternatívu
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {approvedReservations.length > 0 && (
            <div className="mt-6 rounded-[1.25rem] border border-slate-200 bg-white p-4">
              <h3 className="text-lg font-bold text-slate-900">Schválené rezervácie (označenie ako prebehnuté)</h3>
              <div className="mt-3 space-y-2">
                {approvedReservations.slice(0, 8).map((res: any) => (
                  <div key={res.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{res.reservationCode || res.id}</p>
                      <p className="text-xs text-slate-500">{res.user?.schoolName || 'Neznáma škola'}</p>
                    </div>
                    <button
                      className="kira-btn-secondary px-3 py-2 text-xs"
                      onClick={() => handleComplete(res.id)}
                      disabled={processingReservationId === res.id}
                    >
                      Označiť ako prebehlo
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'technologies' && (
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Správa technológií</h2>
          {technologyActionMessage && <div className="kira-alert-success">{technologyActionMessage}</div>}
          {technologyActionError && <div className="kira-alert-error">{technologyActionError}</div>}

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
                              const config = technologyConfigs.find((item) => item.name === summary.technologyName)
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
            </>
          )}

          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Poznámka: V tomto tabu spravujete iba technológie. Termíny nájdete v samostatnom tabu Termíny.
          </div>
        </div>
      )}

      {activeTab === 'terms' && (
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Správa termínov</h2>
          {termActionMessage && <div className="kira-alert-success">{termActionMessage}</div>}
          {termActionError && <div className="kira-alert-error">{termActionError}</div>}

          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-950">Kalendár termínov</h3>
                    <div className="flex gap-2">
                      <button onClick={handlePrevTermMonth} className="kira-btn-secondary px-3 py-1 text-sm">←</button>
                      <button onClick={handleNextTermMonth} className="kira-btn-secondary px-3 py-1 text-sm">→</button>
                    </div>
                  </div>
                  <p className="mb-3 text-sm font-semibold capitalize text-slate-700">{termMonthName}</p>

                  <div className="mb-3 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
                    {['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'].map((day) => (
                      <div key={day}>{day}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {termCalendarDays.map((day, idx) => {
                      const dayDate = day === null
                        ? null
                        : new Date(termCalendarMonth.getFullYear(), termCalendarMonth.getMonth(), day)
                      const isDisabledDay = dayDate !== null && isDateBeforeTomorrow(dayDate)
                      const isSelected =
                        day !== null &&
                        selectedTermDate.getFullYear() === termCalendarMonth.getFullYear() &&
                        selectedTermDate.getMonth() === termCalendarMonth.getMonth() &&
                        selectedTermDate.getDate() === day
                      const hasTerms = day !== null && (termSlotsByDay[day] || 0) > 0

                      return (
                        <button
                          key={`${idx}-${day}`}
                          onClick={() => handleTermDateClick(day)}
                          disabled={day === null || isDisabledDay}
                          className={`h-14 rounded-lg text-sm font-semibold transition ${
                            day === null
                              ? 'cursor-default bg-slate-50'
                              : isDisabledDay
                                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                              : isSelected
                                ? 'bg-blue-700 text-white'
                                : hasTerms
                                  ? 'border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100'
                                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {day || ''}
                          {day !== null && hasTerms && (
                            <span className="block text-[10px] leading-tight">{termSlotsByDay[day]}x</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                  <h3 className="text-xl font-bold text-slate-950">Termíny pre vybraný deň</h3>
                  <p className="mt-1 text-sm text-slate-600">{selectedTermDate.toLocaleDateString('sk-SK')}</p>

                  <div className="mt-4 space-y-3">
                    {slotsForSelectedTermDate.length === 0 ? (
                      <p className="text-sm text-slate-600">V tento deň nie sú žiadne termíny.</p>
                    ) : (
                      slotsForSelectedTermDate.map((slot) => {
                        const durationHours = Number(
                          ((new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) / (60 * 60 * 1000)).toFixed(2)
                        )

                        return (
                          <div key={slot.id} className="rounded-xl border border-slate-200 p-4">
                            {editingSlotId === slot.id ? (
                              <div className="grid gap-3">
                                <select
                                  className="kira-input"
                                  value={editTermForm.technology}
                                  onChange={(event) =>
                                    setEditTermForm((prev) => ({ ...prev, technology: event.target.value }))
                                  }
                                >
                                  {technologyConfigs.map((config) => (
                                    <option key={config.name} value={config.name}>{config.name}</option>
                                  ))}
                                </select>
                                <div className="grid gap-3 sm:grid-cols-2">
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
                                </div>
                                <div className="grid gap-3 sm:grid-cols-3">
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
                                </div>
                                <div className="flex flex-wrap gap-2">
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
                              <div className="flex flex-col gap-3">
                                <div>
                                  <p className="font-semibold text-slate-900">{slot.technology}</p>
                                  <p className="text-sm text-slate-600">
                                    {formatDateTime(slot.startTime)} - {formatDateTime(slot.endTime)}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    <span>Trvanie: {durationHours} h</span>
                                    <span>|</span>
                                    <span>Kapacita: {slot.bookedCount}/{slot.capacity}</span>
                                    <span>|</span>
                                    <span className={`rounded-full px-2 py-0.5 font-semibold ${getStatusClasses(slot.status)}`}>
                                      {getStatusLabel(slot.status)}
                                    </span>
                                  </div>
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

                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-3xl font-semibold text-white shadow-lg transition ${
                          isDateBeforeTomorrow(selectedTermDate)
                            ? 'cursor-not-allowed bg-slate-300 shadow-none'
                            : 'bg-blue-700 shadow-blue-700/25 hover:bg-blue-800'
                        }`}
                        onClick={openCreateTermModal}
                        disabled={isDateBeforeTomorrow(selectedTermDate)}
                        title="Pridať nový termín"
                        aria-label="Pridať nový termín"
                      >
                        +
                      </button>
                    </div>

                    {isTermModalOpen && (
                      <div className="mt-6 rounded-[1.25rem] border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-xl font-bold text-slate-950">Nový termín</h4>
                            <p className="mt-1 text-sm text-slate-600">Vyplňte údaje pre termín. Polia označené hviezdičkou sú povinné.</p>
                          </div>
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Nový záznam</span>
                        </div>

                        <div className="mt-5 grid gap-4">
                          <label className="space-y-1">
                            <span className="text-sm font-semibold text-slate-700">Technológia *</span>
                            <select
                              className="kira-input"
                              value={termForm.technology}
                              onChange={(event) => handleTermTechnologyChange(event.target.value)}
                            >
                              <option value="">&lt;prázdne&gt;</option>
                              {technologyConfigs.map((config) => (
                                <option key={config.name} value={config.name}>{config.name}</option>
                              ))}
                            </select>
                          </label>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <label className="space-y-1">
                              <span className="text-sm font-semibold text-slate-700">Dátum *</span>
                              <input
                                type="date"
                                className="kira-input"
                                min={getMinCreateTermDate()}
                                value={termForm.date}
                                onChange={(event) => setTermForm((prev) => ({ ...prev, date: event.target.value }))}
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-sm font-semibold text-slate-700">Čas začiatku *</span>
                              <input
                                type="time"
                                className="kira-input"
                                value={termForm.time}
                                onChange={(event) => setTermForm((prev) => ({ ...prev, time: event.target.value }))}
                              />
                            </label>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-3">
                            <label className="space-y-1">
                              <span className="text-sm font-semibold text-slate-700">Trvanie (h) *</span>
                              <input
                                type="number"
                                min={0.5}
                                step={0.5}
                                className="kira-input"
                                placeholder="napr. 2"
                                value={termForm.durationHours}
                                onChange={(event) =>
                                  setTermForm((prev) => ({ ...prev, durationHours: event.target.value }))
                                }
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-sm font-semibold text-slate-700">Kapacita *</span>
                              <input
                                type="number"
                                min={1}
                                className="kira-input"
                                placeholder="napr. 16"
                                value={termForm.capacity}
                                onChange={(event) =>
                                  setTermForm((prev) => ({ ...prev, capacity: event.target.value }))
                                }
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-sm font-semibold text-slate-700">Stav *</span>
                              <select
                                className="kira-input"
                                value={termForm.status}
                                onChange={(event) =>
                                  setTermForm((prev) => ({
                                    ...prev,
                                    status: event.target.value as '' | 'available' | 'full' | 'blocked'
                                  }))
                                }
                              >
                                <option value="">&lt;prázdne&gt;</option>
                                <option value="available">Dostupný</option>
                                <option value="full">Plný</option>
                                <option value="blocked">Blokovaný</option>
                              </select>
                            </label>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                          <button
                            className="kira-btn-primary px-4 py-2 text-sm"
                            disabled={termSubmitting}
                            onClick={handleCreateTerm}
                          >
                            {termSubmitting ? 'Spracúvam...' : 'Uložiť nový termín'}
                          </button>
                          <button
                            className="kira-btn-secondary px-4 py-2 text-sm"
                            onClick={() => setIsTermModalOpen(false)}
                            disabled={termSubmitting}
                          >
                            Zrušiť
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Poznámka: Tu spravujete iba termíny. Technológie a ich parametre upravíte v tabu Technológie.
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
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Na doplnenie</p>
                  <p className="mt-2 text-2xl font-bold text-blue-700">{needsInfoReservations.length}</p>
                </div>
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Alternatíva navrhnutá</p>
                  <p className="mt-2 text-2xl font-bold text-indigo-700">{alternativeReservations.length}</p>
                </div>
                <div className="kira-stat">
                  <p className="text-sm text-slate-500">Prebehlo</p>
                  <p className="mt-2 text-2xl font-bold text-sky-700">{completedReservations.length}</p>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                <h3 className="mb-2 text-xl font-bold text-slate-950">Export rezervácií</h3>
                <p className="mb-4 text-sm text-slate-600">Stiahni CSV export rezervácií pre demo prezentáciu.</p>
                <button
                  className="kira-btn-primary px-4 py-2 text-sm"
                  onClick={handleExportReservationsCsv}
                >
                  Stiahnuť CSV
                </button>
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

      {activeTab === 'logs' && (
        <div className="kira-card space-y-6">
          <h2 className="mb-6 text-3xl font-bold text-slate-950">Audit log zmien</h2>
          <div className="rounded-[1.25rem] border border-slate-200 bg-white p-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rezervácia ID</span>
                <input
                  className="kira-input"
                  placeholder="Napr. res-..."
                  value={logReservationIdFilter}
                  onChange={(event) => setLogReservationIdFilter(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Od času</span>
                <input
                  type="datetime-local"
                  className="kira-input"
                  value={logFromTimeFilter}
                  onChange={(event) => setLogFromTimeFilter(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Do času</span>
                <input
                  type="datetime-local"
                  className="kira-input"
                  value={logToTimeFilter}
                  onChange={(event) => setLogToTimeFilter(event.target.value)}
                />
              </label>
              <label className="flex items-end gap-2 pb-2">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={logOnlyReservationDecisions}
                  onChange={(event) => setLogOnlyReservationDecisions(event.target.checked)}
                />
                <span className="text-sm text-slate-700">Len schválenie/zamietnutie rezervácií</span>
              </label>
            </div>
          </div>
          {loading ? (
            <div className="kira-alert-info">Načítavam...</div>
          ) : filteredAuditLogs.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">
              Nenašli sa logy podľa zadaných filtrov.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[1.5rem] border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Čas</th>
                    <th className="px-4 py-3 font-semibold">Admin</th>
                    <th className="px-4 py-3 font-semibold">Akcia</th>
                    <th className="px-4 py-3 font-semibold">Kde</th>
                    <th className="px-4 py-3 font-semibold">Entita</th>
                    <th className="px-4 py-3 font-semibold">Popis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {filteredAuditLogs.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString('sk-SK')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{entry.actor?.email || 'Neznámy admin'}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900">{getAuditActionLabel(entry.action)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{entry.location}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {entry.entityType}
                        {entry.entityId ? ` (${entry.entityId})` : ''}
                      </td>
                      <td className="px-4 py-3">{entry.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Log ukazuje kto vykonal zmenu, čo zmenil a v ktorom API route sa zmena vykonala.
          </div>
        </div>
      )}
    </div>
  )
}
