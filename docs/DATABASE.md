# Database Schema & Entity Relationship Diagram

## Entity-Relationship Diagram (ERD)

```
┌─────────────────────┐
│       Users         │
├─────────────────────┤
│ id (PK)             │
│ email (UNIQUE)      │
│ password            │
│ firstName           │
│ lastName            │
│ schoolName          │
│ schoolCity          │
│ schoolAddress       │
│ schoolIco           │
│ contactPerson       │
│ contactPhone        │
│ role (enum)         │
│ emailVerified       │
│ emailVerToken       │
│ emailVerExpiry      │
│ passwordResetToken  │
│ passwordResetExp    │
│ active              │
│ gdprConsent         │
│ gdprConsentDate     │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘
         │ 1
         │ 
         ├─ n ─── Reservations
         │
         └─ n ─── Audit Logs

┌─────────────────────┐
│   Technologies      │
├─────────────────────┤
│ id (PK)             │
│ name                │
│ description         │
│ maxConcurrent       │
│ minDurationMin      │
│ maxDurationMin      │
│ requiredSkills      │
│ ageRestriction      │
│ insuranceRequired   │
│ usageConditions     │
│ active              │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘
         │ 1
         │
         └─ n ─── Reservations
         │
         └─ n ─── Slots

┌─────────────────────┐
│       Slots         │
├─────────────────────┤
│ id (PK)             │
│ startTime           │
│ endTime             │
│ type (enum)         │
│ currentUtilization  │
│ description         │
│ rrule               │
│ active              │
│ technologyId (FK)   │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘
         │ 1
         │
         └─ n ─── Reservations

┌──────────────────────┐
│    Reservations      │
├──────────────────────┤
│ id (PK)              │
│ title                │
│ startTime            │
│ endTime              │
│ numberOfParticipants │
│ purpose              │
│ additionalRequirements
│ status (enum)        │
│ approvalNotes        │
│ rejectionReason      │
│ suggestedAlternative │
│ cancellationReason   │
│ feedback             │
│ userId (FK)          │
│ technologyId (FK)    │
│ slotId (FK)          │
│ createdAt            │
│ updatedAt            │
│ approvedAt           │
│ rejectedAt           │
│ completedAt          │
└──────────────────────┘

┌──────────────────────┐
│     Audit Logs       │
├──────────────────────┤
│ id (PK)              │
│ action (enum)        │
│ entityType (enum)    │
│ entityId             │
│ description          │
│ oldValues (JSON)     │
│ newValues (JSON)     │
│ ipAddress            │
│ userId (FK)          │
│ createdAt            │
└──────────────────────┘
```

## Enums

### UserRole
- `user` - Standard user (school)
- `admin` - Administrator

### ReservationStatus
- `draft` - Created but not submitted
- `submitted` - Submitted for approval
- `approved` - Approved by admin
- `rejected` - Rejected by admin
- `cancelled` - Cancelled by user or admin
- `completed` - Event completed

### SlotType
- `available` - Available for reservation
- `maintenance` - Under maintenance
- `blocked` - Administratively blocked
- `event` - Special event

### AuditAction
- `create` - Entity created
- `update` - Entity updated
- `delete` - Entity deleted
- `approve` - Reservation approved
- `reject` - Reservation rejected
- `login` - User login
- `logout` - User logout

### AuditEntityType
- `user` - User entity
- `reservation` - Reservation entity
- `technology` - Technology entity
- `slot` - Slot entity
- `settings` - System settings

## Indexes

- `users.email` (UNIQUE)
- `reservations.userId, status`
- `reservations.technologyId, startTime`
- `audit_logs.entityType, action`
- `audit_logs.createdAt`

## Foreign Keys

- `reservations.userId` → `users.id` (ON DELETE CASCADE)
- `reservations.technologyId` → `technologies.id` (ON DELETE RESTRICT)
- `reservations.slotId` → `slots.id` (ON DELETE SET NULL)
- `slots.technologyId` → `technologies.id` (ON DELETE CASCADE)
- `audit_logs.userId` → `users.id` (ON DELETE SET NULL)

## Data Types

- **id (UUID)**: Universally Unique Identifier
- **email (VARCHAR)**: Email address
- **password (VARCHAR)**: Hashed password (bcrypt)
- **name (VARCHAR)**: Text field
- **description (TEXT)**: Long text
- **type (ENUM)**: Predefined values
- **role (ENUM)**: User role
- **status (ENUM)**: Entity status
- **boolean**: Yes/No flag
- **integer**: Whole numbers
- **timestamp**: Date and time with timezone
- **JSON**: JSON object

---

**Database**: PostgreSQL 15+  
**Last Updated**: March 18, 2026
