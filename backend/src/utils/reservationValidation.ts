import { AppDataSource } from '@config/database'
import { Reservation } from '@entities/Reservation'
import { Technology } from '@entities/Technology'
import { Slot } from '@entities/Slot'

export const checkReservationConflicts = async (
  startTime: Date,
  endTime: Date,
  technologyId: string,
  excludeReservationId?: string
): Promise<boolean> => {
  const reservationRepo = AppDataSource.getRepository(Reservation)
  const query = reservationRepo
    .createQueryBuilder('r')
    .where('r.technologyId = :technologyId', { technologyId })
    .andWhere('r.status IN (:...statuses)', { statuses: ['submitted', 'approved'] })
    .andWhere('r.startTime < :endTime', { endTime })
    .andWhere('r.endTime > :startTime', { startTime })

  if (excludeReservationId) {
    query.andWhere('r.id != :excludeId', { excludeId: excludeReservationId })
  }

  const conflictingReservations = await query.getMany()
  return conflictingReservations.length === 0
}

export const checkCapacityLimit = async (
  startTime: Date,
  endTime: Date,
  technologyId: string,
  excludeReservationId?: string
): Promise<boolean> => {
  const technologyRepo = AppDataSource.getRepository(Technology)
  const reservationRepo = AppDataSource.getRepository(Reservation)

  const technology = await technologyRepo.findOne({ where: { id: technologyId } })
  if (!technology) return false

  const query = reservationRepo
    .createQueryBuilder('r')
    .where('r.technologyId = :technologyId', { technologyId })
    .andWhere('r.status IN (:...statuses)', { statuses: ['submitted', 'approved'] })
    .andWhere('r.startTime < :endTime', { endTime })
    .andWhere('r.endTime > :startTime', { startTime })

  if (excludeReservationId) {
    query.andWhere('r.id != :excludeId', { excludeId: excludeReservationId })
  }

  const overlappingReservations = await query.getMany()
  return overlappingReservations.length < technology.maxConcurrentReservations
}

export const isWithinEditWindow = (reservationStartTime: Date): boolean => {
  const daysBefore = parseInt(process.env.RESERVATION_CHANGE_DAYS_BEFORE || '14')
  const millisecondsBefore = daysBefore * 24 * 60 * 60 * 1000
  return new Date().getTime() + millisecondsBefore <= reservationStartTime.getTime()
}
