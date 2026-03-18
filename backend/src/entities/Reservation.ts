import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, Index } from 'typeorm'
import { User } from './User'
import { Technology } from './Technology'
import { Slot } from './Slot'

export enum ReservationStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed'
}

@Entity('reservations')
@Index(['userId', 'status'])
@Index(['technology', 'startTime'])
export class Reservation {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column()
  title: string

  @Column()
  startTime: Date

  @Column()
  endTime: Date

  @Column()
  numberOfParticipants: number

  @Column({ nullable: true })
  purpose: string

  @Column({ nullable: true })
  additionalRequirements: string

  @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.DRAFT })
  status: ReservationStatus

  @Column({ nullable: true })
  approvalNotes: string

  @Column({ nullable: true })
  rejectionReason: string

  @Column({ nullable: true })
  suggestedAlternativeTime: Date

  @Column({ nullable: true })
  cancellationReason: string

  @Column({ nullable: true })
  feedback: string

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @Column({ nullable: true })
  approvedAt: Date

  @Column({ nullable: true })
  rejectedAt: Date

  @Column({ nullable: true })
  completedAt: Date

  @ManyToOne(() => User, user => user.reservations)
  user: User

  @ManyToOne(() => Technology, technology => technology.reservations)
  technology: Technology

  @ManyToOne(() => Slot, slot => slot.reservations)
  slot: Slot
}
