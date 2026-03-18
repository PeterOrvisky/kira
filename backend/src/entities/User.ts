import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne } from 'typeorm'
import { Reservation } from './Reservation'
import { AuditLog } from './AuditLog'

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin'
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ unique: true })
  email: string

  @Column()
  password: string

  @Column()
  firstName: string

  @Column()
  lastName: string

  @Column()
  schoolName: string

  @Column()
  schoolCity: string

  @Column({ nullable: true })
  schoolAddress: string

  @Column({ nullable: true })
  schoolIco: string

  @Column()
  contactPerson: string

  @Column()
  contactPhone: string

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole

  @Column({ default: false })
  emailVerified: boolean

  @Column({ nullable: true })
  emailVerificationToken: string

  @Column({ nullable: true })
  emailVerificationTokenExpiry: Date

  @Column({ nullable: true })
  passwordResetToken: string

  @Column({ nullable: true })
  passwordResetTokenExpiry: Date

  @Column({ default: true })
  active: boolean

  @Column({ nullable: true })
  gdprConsent: boolean

  @Column({ nullable: true })
  gdprConsentDate: Date

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @OneToMany(() => Reservation, reservation => reservation.user)
  reservations: Reservation[]

  @OneToMany(() => AuditLog, auditLog => auditLog.user)
  auditLogs: AuditLog[]
}
