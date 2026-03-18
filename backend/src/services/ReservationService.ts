import { AppDataSource } from '@config/database'
import { Reservation, ReservationStatus } from '@entities/Reservation'
import { User } from '@entities/User'
import { Technology } from '@entities/Technology'
import { Slot } from '@entities/Slot'
import { AuditLog } from '@entities/AuditLog'
import { authService } from './AuthService'

export enum ReservationWorkflowStatus {
  DRAFT = 'draft',                          // Created but not submitted
  SUBMITTED = 'submitted',                  // Awaiting admin review
  APPROVED = 'approved',                    // Approved by admin
  REJECTED = 'rejected',                    // Rejected by admin
  CANCELLED = 'cancelled',                  // Cancelled by user
  COMPLETED = 'completed'                   // Event passed
}

export interface CreateReservationDTO {
  slotId: string
  technologyIds: string[]
  numberOfParticipants: number
  purpose: string
  additionalNotes?: string
  materialRequirements?: string
}

export interface ApprovalDTO {
  status: 'approved' | 'rejected'
  reason?: string
  alternativeSlotId?: string
}

export class ReservationService {
  private reservationRepository = AppDataSource.getRepository(Reservation)
  private userRepository = AppDataSource.getRepository(User)
  private techRepository = AppDataSource.getRepository(Technology)
  private slotRepository = AppDataSource.getRepository(Slot)
  private auditRepository = AppDataSource.getRepository(AuditLog)

  async createReservation(data: CreateReservationDTO, userId: string) {
    // Verify user
    const user = await this.userRepository.findOne({
      where: { id: userId }
    })

    if (!user) {
      throw new Error('User not found')
    }

    // Verify slot
    const slot = await this.slotRepository.findOne({
      where: { id: data.slotId },
      relations: ['technology']
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    if (slot.isBlocked) {
      throw new Error('This slot is blocked and cannot be reserved')
    }

    // Verify technologies
    const technologies = await this.techRepository.find({
      where: data.technologyIds.map(id => ({ id }))
    })

    if (technologies.length !== data.technologyIds.length) {
      throw new Error('One or more technologies not found')
    }

    // Check conflicts
    await this.checkConflicts(slot, technologies, data.numberOfParticipants)

    // Create reservation
    const reservation = this.reservationRepository.create({
      user,
      slot,
      technologies,
      numberOfParticipants: data.numberOfParticipants,
      purpose: data.purpose,
      additionalNotes: data.additionalNotes,
      materialRequirements: data.materialRequirements,
      status: ReservationWorkflowStatus.DRAFT,
      createdAt: new Date()
    })

    const saved = await this.reservationRepository.save(reservation)

    await this.createAuditLog(
      'RESERVATION_CREATED',
      `Reservation created for user ${user.email}`,
      { reservation: data },
      userId
    )

    return saved
  }

  async submitReservation(reservationId: string, userId: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id: reservationId }
    })

    if (!reservation) {
      throw new Error('Reservation not found')
    }

    if (reservation.status !== ReservationWorkflowStatus.DRAFT) {
      throw new Error('Only draft reservations can be submitted')
    }

    reservation.status = ReservationWorkflowStatus.SUBMITTED
    reservation.submittedAt = new Date()

    const updated = await this.reservationRepository.save(reservation)

    await this.createAuditLog(
      'RESERVATION_SUBMITTED',
      `Reservation submitted: ${reservationId}`,
      null,
      userId
    )

    // Send notification email
    const user = await this.userRepository.findOne({
      where: { id: reservation.userId }
    })

    if (user) {
      await authService.sendNotificationEmail(
        user.email,
        'Reservation Submitted',
        `<p>Your reservation has been submitted for review.</p><p>You will receive an email once it is approved or if additional information is needed.</p>`
      )
    }

    return updated
  }

  async approveReservation(reservationId: string, userId: string, reason?: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id: reservationId }
    })

    if (!reservation) {
      throw new Error('Reservation not found')
    }

    reservation.status = ReservationWorkflowStatus.APPROVED
    reservation.approvedAt = new Date()
    reservation.approvedBy = userId
    reservation.adminNotes = reason

    const updated = await this.reservationRepository.save(reservation)

    await this.createAuditLog(
      'RESERVATION_APPROVED',
      `Reservation approved: ${reservationId}`,
      { reason },
      userId
    )

    // Send approval email
    const user = await this.userRepository.findOne({
      where: { id: reservation.userId }
    })

    if (user) {
      await authService.sendNotificationEmail(
        user.email,
        'Reservation Approved',
        `<p>Your reservation has been approved!</p><p>Thank you for choosing KIRA Workshop.</p>`
      )
    }

    return updated
  }

  async rejectReservation(reservationId: string, userId: string, reason: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id: reservationId }
    })

    if (!reservation) {
      throw new Error('Reservation not found')
    }

    reservation.status = ReservationWorkflowStatus.REJECTED
    reservation.rejectedAt = new Date()
    reservation.rejectedBy = userId
    reservation.adminNotes = reason

    const updated = await this.reservationRepository.save(reservation)

    await this.createAuditLog(
      'RESERVATION_REJECTED',
      `Reservation rejected: ${reservationId}`,
      { reason },
      userId
    )

    // Send rejection email
    const user = await this.userRepository.findOne({
      where: { id: reservation.userId }
    })

    if (user) {
      await authService.sendNotificationEmail(
        user.email,
        'Reservation Update',
        `<p>Unfortunately, your reservation could not be approved.</p><p><strong>Reason:</strong> ${reason}</p><p>Please contact us for more information.</p>`
      )
    }

    return updated
  }

  async cancelReservation(reservationId: string, userId: string, reason?: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id: reservationId }
    })

    if (!reservation) {
      throw new Error('Reservation not found')
    }

    if (reservation.status === ReservationWorkflowStatus.COMPLETED) {
      throw new Error('Cannot cancel completed reservations')
    }

    // Check if cancellation is within allowed timeframe (14 days before)
    const daysBeforeEvent = Math.ceil(
      (reservation.slot.startTime.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )

    if (daysBeforeEvent < 14) {
      throw new Error('Cancellations require 2 weeks notice')
    }

    reservation.status = ReservationWorkflowStatus.CANCELLED
    reservation.cancelledAt = new Date()

    const updated = await this.reservationRepository.save(reservation)

    await this.createAuditLog(
      'RESERVATION_CANCELLED',
      `Reservation cancelled: ${reservationId}`,
      { reason },
      userId
    )

    return updated
  }

  async getUserReservations(userId: string) {
    return this.reservationRepository.find({
      where: { user: { id: userId } },
      relations: ['slot', 'technologies'],
      order: { slot: { startTime: 'DESC' } }
    })
  }

  async getAllReservations(filters?: {
    status?: ReservationWorkflowStatus
    from?: Date
    to?: Date
  }) {
    const query = this.reservationRepository.createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.slot', 'slot')
      .leftJoinAndSelect('reservation.technologies', 'technologies')
      .leftJoinAndSelect('reservation.user', 'user')

    if (filters?.status) {
      query.andWhere('reservation.status = :status', { status: filters.status })
    }

    if (filters?.from) {
      query.andWhere('slot.startTime >= :from', { from: filters.from })
    }

    if (filters?.to) {
      query.andWhere('slot.endTime <= :to', { to: filters.to })
    }

    return query.getMany()
  }

  async getReservationById(id: string) {
    return this.reservationRepository.findOne({
      where: { id },
      relations: ['slot', 'technologies', 'user']
    })
  }

  private async checkConflicts(slot: Slot, technologies: Technology[], participants: number) {
    // Check capacity for each technology
    for (const tech of technologies) {
      if (participants > tech.capacity) {
        throw new Error(`Technology ${tech.name} has capacity of ${tech.capacity}, but ${participants} participants requested`)
      }

      // Check for overlapping reservations on the same technology
      const conflictingReservations = await this.reservationRepository
        .createQueryBuilder('res')
        .leftJoinAndSelect('res.technologies', 'tech')
        .leftJoinAndSelect('res.slot', 'slot')
        .where('tech.id = :techId', { techId: tech.id })
        .andWhere('res.status IN (:...statuses)', {
          statuses: [ReservationWorkflowStatus.APPROVED, ReservationWorkflowStatus.SUBMITTED]
        })
        .andWhere('slot.startTime < :slotEnd AND slot.endTime > :slotStart', {
          slotStart: slot.startTime,
          slotEnd: slot.endTime
        })
        .getMany()

      const totalParticipants = conflictingReservations.reduce((sum, res) => sum + res.numberOfParticipants, 0)

      if (totalParticipants + participants > tech.capacity) {
        throw new Error(`Capacity exceeded for ${tech.name} in this time slot`)
      }
    }

    // Check for technology dependencies
    for (const tech of technologies) {
      if (tech.dependencies && tech.dependencies.length > 0) {
        const hasDependencies = tech.dependencies.some(depId =>
          technologies.some(t => t.id === depId)
        )

        if (!hasDependencies && tech.requiredSupervision) {
          throw new Error(`${tech.name} requires supervision - please contact administrator`)
        }
      }
    }
  }

  private async createAuditLog(action: string, description: string, changes?: any, userId?: string) {
    try {
      const auditLog = this.auditRepository.create({
        action,
        description,
        changes,
        user: userId ? { id: userId } : null
      })
      await this.auditRepository.save(auditLog)
    } catch (error) {
      console.error('Error creating audit log:', error)
    }
  }
}

export const reservationService = new ReservationService()
