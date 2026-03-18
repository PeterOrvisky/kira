import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne } from 'typeorm'
import { Reservation } from './Reservation'
import { Technology } from './Technology'

export enum SlotType {
  AVAILABLE = 'available',
  MAINTENANCE = 'maintenance',
  BLOCKED = 'blocked',
  EVENT = 'event'
}

@Entity('slots')
export class Slot {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column()
  startTime: Date

  @Column()
  endTime: Date

  @Column({ type: 'enum', enum: SlotType, default: SlotType.AVAILABLE })
  type: SlotType

  @Column({ type: 'integer', default: 0 })
  currentUtilization: number

  @Column({ nullable: true })
  description: string

  @Column({ nullable: true })
  rrule: string

  @Column({ default: true })
  active: boolean

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @ManyToOne(() => Technology, technology => technology.slots)
  technology: Technology

  @OneToMany(() => Reservation, reservation => reservation.slot)
  reservations: Reservation[]
}
