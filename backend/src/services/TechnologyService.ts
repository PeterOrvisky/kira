import { AppDataSource } from '@config/database'
import { Technology } from '@entities/Technology'
import { Slot } from '@entities/Slot'
import { AuditLog } from '@entities/AuditLog'
import { RRuleSet } from 'rrule'

export interface CreateTechnologyDTO {
  name: string
  description: string
  capacity: number
  minSlotDuration: number // minutes
  maxSlotDuration: number // minutes
  requiredSupervision?: boolean
  ageRestriction?: number
  dependencies?: string[] // IDs of required other technologies
}

export interface CreateSlotDTO {
  technologyId: string
  startTime: Date
  endTime: Date
  isRecurring: boolean
  rruleString?: string // RRULE format for recurring
  isBlocked: boolean
  blockReason?: string
}

export interface SlotFilter {
  technologyId?: string
  from?: Date
  to?: Date
  isAvailable?: boolean
}

export class TechnologyService {
  private techRepository = AppDataSource.getRepository(Technology)
  private auditRepository = AppDataSource.getRepository(AuditLog)

  async createTechnology(data: CreateTechnologyDTO, userId: string) {
    const technology = this.techRepository.create({
      ...data,
      dependencies: data.dependencies || []
    })

    const saved = await this.techRepository.save(technology)

    await this.createAuditLog('TECHNOLOGY_CREATED', `Technology created: ${data.name}`, { technology: data }, userId)

    return saved
  }

  async getTechnologies(searchQuery?: string) {
    const query = this.techRepository.createQueryBuilder('tech')

    if (searchQuery) {
      query.where('tech.name ILIKE :query OR tech.description ILIKE :query', {
        query: `%${searchQuery}%`
      })
    }

    return query.getMany()
  }

  async getTechnologyById(id: string) {
    return this.techRepository.findOne({
      where: { id }
    })
  }

  async updateTechnology(id: string, data: Partial<CreateTechnologyDTO>, userId: string) {
    const technology = await this.techRepository.findOne({
      where: { id }
    })

    if (!technology) {
      throw new Error('Technology not found')
    }

    Object.assign(technology, data)
    const updated = await this.techRepository.save(technology)

    await this.createAuditLog('TECHNOLOGY_UPDATED', `Technology updated: ${id}`, { changes: data }, userId)

    return updated
  }

  async deleteTechnology(id: string, userId: string) {
    const technology = await this.techRepository.findOne({
      where: { id }
    })

    if (!technology) {
      throw new Error('Technology not found')
    }

    await this.techRepository.remove(technology)

    await this.createAuditLog('TECHNOLOGY_DELETED', `Technology deleted: ${id}`, null, userId)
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

export class SlotService {
  private slotRepository = AppDataSource.getRepository(Slot)
  private techRepository = AppDataSource.getRepository(Technology)
  private auditRepository = AppDataSource.getRepository(AuditLog)

  async createSlot(data: CreateSlotDTO, userId: string) {
    // Verify technology exists
    const technology = await this.techRepository.findOne({
      where: { id: data.technologyId }
    })

    if (!technology) {
      throw new Error('Technology not found')
    }

    const slot = this.slotRepository.create({
      ...data,
      technology
    })

    const saved = await this.slotRepository.save(slot)

    await this.createAuditLog('SLOT_CREATED', `Slot created for technology ${data.technologyId}`, { slot: data }, userId)

    return saved
  }

  async getAvailableSlots(filter: SlotFilter) {
    const query = this.slotRepository.createQueryBuilder('slot')
      .leftJoinAndSelect('slot.technology', 'technology')
      .where('slot.isBlocked = false')

    if (filter.technologyId) {
      query.andWhere('slot.technologyId = :technologyId', { technologyId: filter.technologyId })
    }

    if (filter.from) {
      query.andWhere('slot.startTime >= :from', { from: filter.from })
    }

    if (filter.to) {
      query.andWhere('slot.endTime <= :to', { to: filter.to })
    }

    return query.getMany()
  }

  async getSlotById(id: string) {
    return this.slotRepository.findOne({
      where: { id },
      relations: ['technology']
    })
  }

  async updateSlot(id: string, data: Partial<CreateSlotDTO>, userId: string) {
    const slot = await this.slotRepository.findOne({
      where: { id }
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    Object.assign(slot, data)
    const updated = await this.slotRepository.save(slot)

    await this.createAuditLog('SLOT_UPDATED', `Slot updated: ${id}`, { changes: data }, userId)

    return updated
  }

  async blockSlot(id: string, reason: string, userId: string) {
    const slot = await this.slotRepository.findOne({
      where: { id }
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    slot.isBlocked = true
    slot.blockReason = reason
    const updated = await this.slotRepository.save(slot)

    await this.createAuditLog('SLOT_BLOCKED', `Slot blocked: ${id} - Reason: ${reason}`, null, userId)

    return updated
  }

  async deleteSlot(id: string, userId: string) {
    const slot = await this.slotRepository.findOne({
      where: { id }
    })

    if (!slot) {
      throw new Error('Slot not found')
    }

    await this.slotRepository.remove(slot)

    await this.createAuditLog('SLOT_DELETED', `Slot deleted: ${id}`, null, userId)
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

export const technologyService = new TechnologyService()
export const slotService = new SlotService()
