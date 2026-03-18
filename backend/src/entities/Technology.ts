import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm'
import { Reservation } from './Reservation'
import { Slot } from './Slot'

@Entity('technologies')
export class Technology {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column()
  name: string

  @Column({ nullable: true })
  description: string

  @Column({ type: 'integer', default: 1 })
  maxConcurrentReservations: number

  @Column({ type: 'integer', nullable: true })
  minDurationMinutes: number

  @Column({ type: 'integer', nullable: true })
  maxDurationMinutes: number

  @Column({ nullable: true })
  requiredSkills: string

  @Column({ nullable: true })
  ageRestriction: string

  @Column({ nullable: true })
  insuranceRequired: boolean

  @Column({ nullable: true })
  usageConditions: string

  @Column({ default: true })
  active: boolean

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @OneToMany(() => Reservation, reservation => reservation.technology)
  reservations: Reservation[]

  @OneToMany(() => Slot, slot => slot.technology)
  slots: Slot[]
}
