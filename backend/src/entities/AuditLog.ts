import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm'
import { User } from './User'

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  APPROVE = 'approve',
  REJECT = 'reject',
  LOGIN = 'login',
  LOGOUT = 'logout'
}

export enum AuditEntityType {
  USER = 'user',
  RESERVATION = 'reservation',
  TECHNOLOGY = 'technology',
  SLOT = 'slot',
  SETTINGS = 'settings'
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction

  @Column({ type: 'enum', enum: AuditEntityType })
  entityType: AuditEntityType

  @Column()
  entityId: string

  @Column({ nullable: true })
  description: string

  @Column({ type: 'json', nullable: true })
  oldValues: Record<string, any>

  @Column({ type: 'json', nullable: true })
  newValues: Record<string, any>

  @Column({ nullable: true })
  ipAddress: string

  @CreateDateColumn()
  createdAt: Date

  @ManyToOne(() => User, user => user.auditLogs)
  user: User
}
