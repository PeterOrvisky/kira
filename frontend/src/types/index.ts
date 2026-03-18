export enum UserRole {
  USER = 'user',
  ADMIN = 'admin'
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  schoolName: string
  schoolCity: string
  schoolAddress?: string
  schoolIco?: string
  contactPerson: string
  contactPhone: string
  role: UserRole
  emailVerified: boolean
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Technology {
  id: string
  name: string
  description?: string
  maxConcurrentReservations: number
  minDurationMinutes?: number
  maxDurationMinutes?: number
  requiredSkills?: string
  ageRestriction?: string
  insuranceRequired?: boolean
  usageConditions?: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export enum ReservationStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed'
}

export enum ReservationEventType {
  SCHOOL = 'school',
  PUBLIC = 'public'
}

export interface Reservation {
  id: string
  title: string
  startTime: Date
  endTime: Date
  numberOfParticipants: number
  reservationDays?: number
  eventType?: ReservationEventType
  requestedArrivalTime?: string
  withinTtsk?: boolean
  publicAccessMode?: 'interactive-vr-ar' | 'presentation-only'
  purpose?: string
  additionalRequirements?: string
  status: ReservationStatus
  approvalNotes?: string
  rejectionReason?: string
  suggestedAlternativeTime?: Date
  cancellationReason?: string
  feedback?: string
  userId: string
  technologyId: string
  createdAt: Date
  updatedAt: Date
  approvedAt?: Date
  rejectedAt?: Date
  completedAt?: Date
}

export interface Slot {
  id: string
  startTime: Date
  endTime: Date
  type: 'available' | 'maintenance' | 'blocked' | 'event'
  currentUtilization: number
  description?: string
  rrule?: string
  active: boolean
  technologyId: string
  createdAt: Date
  updatedAt: Date
}

export interface AuthResponse {
  token: string
  refreshToken?: string
  user: User
}

export interface CreateBookingRequest {
  numberOfParticipants: number
  reservationDays: number
  eventType: ReservationEventType
  requestedArrivalTime: string
  withinTtsk: boolean
  purpose?: string
  additionalNotes?: string
  materialRequirements?: string
}
