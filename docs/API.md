# KIRA API Documentation

## Authentication Endpoints

### Register User
**POST** `/api/auth/register`

Request:
```json
{
  "email": "school@example.com",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe",
  "schoolName": "Elementary School",
  "schoolCity": "Bratislava",
  "schoolAddress": "Street 123",
  "schoolIco": "12345678",
  "contactPerson": "John Doe",
  "contactPhone": "+421XXXXXXXXX",
  "gdprConsent": true
}
```

Response (201):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "school@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "user",
    "emailVerified": false,
    "createdAt": "2024-03-18T10:00:00Z"
  }
}
```

### Login
**POST** `/api/auth/login`

Request:
```json
{
  "email": "school@example.com",
  "password": "securePassword123"
}
```

Response (200):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}
```

### Verify Email
**POST** `/api/auth/verify-email`

Request:
```json
{
  "token": "verification-token"
}
```

Response (200):
```json
{
  "message": "Email verified successfully"
}
```

### Forgot Password
**POST** `/api/auth/forgot-password`

Request:
```json
{
  "email": "school@example.com"
}
```

Response (200):
```json
{
  "message": "Password reset link sent to email"
}
```

### Reset Password
**POST** `/api/auth/reset-password`

Request:
```json
{
  "token": "reset-token",
  "password": "newPassword123"
}
```

Response (200):
```json
{
  "message": "Password reset successfully"
}
```

## Reservation Endpoints

### Create Reservation (Draft)
**POST** `/api/reservations`

Headers:
```
Authorization: Bearer {token}
```

Request:
```json
{
  "title": "School Visit",
  "startTime": "2024-04-15T09:00:00Z",
  "endTime": "2024-04-15T11:00:00Z",
  "numberOfParticipants": 25,
  "technologyId": "tech-uuid",
  "purpose": "Educational workshop",
  "additionalRequirements": "Allergies: none"
}
```

Response (201):
```json
{
  "id": "res-uuid",
  "status": "draft",
  "createdAt": "2024-03-18T10:00:00Z"
}
```

### Submit Reservation
**POST** `/api/reservations/{id}/submit`

Headers:
```
Authorization: Bearer {token}
```

Response (200):
```json
{
  "message": "Reservation submitted successfully",
  "reservation": { ... }
}
```

### Get User Reservations
**GET** `/api/reservations/me`

Headers:
```
Authorization: Bearer {token}
```

Query Parameters:
- `status`: Filter by status (draft, submitted, approved, etc.)
- `from`: Start date (ISO 8601)
- `to`: End date (ISO 8601)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

Response (200):
```json
{
  "data": [ ... ],
  "pagination": {
    "total": 15,
    "page": 1,
    "limit": 10
  }
}
```

### Get Reservation
**GET** `/api/reservations/{id}`

Headers:
```
Authorization: Bearer {token}
```

Response (200):
```json
{
  "id": "res-uuid",
  "title": "School Visit",
  "startTime": "2024-04-15T09:00:00Z",
  "status": "submitted",
  ...
}
```

### Update Reservation (Admin)
**PATCH** `/api/reservations/{id}`

Headers:
```
Authorization: Bearer {token}
```

Request:
```json
{
  "status": "approved",
  "approvalNotes": "Confirmed"
}
```

Response (200):
```json
{
  "message": "Reservation updated successfully"
}
```

### Cancel Reservation
**DELETE** `/api/reservations/{id}`

Headers:
```
Authorization: Bearer {token}
```

Request:
```json
{
  "reason": "School event cancelled"
}
```

Response (200):
```json
{
  "message": "Reservation cancelled successfully"
}
```

## Calendar Endpoints (Demo Mode)

### Get Calendar Slots
**GET** `/api/calendar`

Query Parameters:
- `technology`: Optional technology filter
- `startDate`: Optional start date (ISO 8601)
- `endDate`: Optional end date (ISO 8601)

Response (200):
```json
{
  "success": true,
  "data": [
    {
      "id": "slot-2",
      "technology": "VR/AR",
      "startTime": "2026-03-19T16:00:00.000Z",
      "endTime": "2026-03-19T18:00:00.000Z",
      "capacity": 10,
      "bookedCount": 3,
      "status": "available"
    }
  ],
  "total": 1
}
```

### Get Calendar Business Rules
**GET** `/api/calendar/business-rules`

Response (200):
```json
{
  "success": true,
  "data": {
    "minDays": 1,
    "preferredMinDays": 2,
    "transportRegion": "TTSK",
    "firstDayArrivalNotBeforeHour": 10,
    "trailerSetupHoursMax": 1,
    "oneDayExceptionNote": "One-day reservations are allowed as an exception. Preferred duration is at least 2 days.",
    "publicEventNote": "For public festival events, interactive use is intended only for VR/AR. Other technologies are presentation-only."
  }
}
```

### Book a Slot
**POST** `/api/calendar/{id}/book`

Request:
```json
{
  "numberOfParticipants": 5,
  "reservationDays": 1,
  "eventType": "public",
  "requestedArrivalTime": "10:00",
  "withinTtsk": true,
  "purpose": "Festival STEM demonstration",
  "additionalNotes": "Need projector",
  "materialRequirements": "Extension cables"
}
```

Validation Rules:
- `numberOfParticipants` must be at least 1
- `reservationDays` must be at least 1
- `eventType` must be `school` or `public`
- `withinTtsk` must be `true`
- `requestedArrivalTime` must be in `HH:mm` and at/after `10:00`

Response (200):
```json
{
  "success": true,
  "message": "Booking validated successfully. Continue to reservation approval workflow.",
  "warnings": [
    "One-day reservations are allowed as an exception. Preferred duration is at least 2 days."
  ],
  "guidance": {
    "transportRegion": "TTSK",
    "firstDayArrivalNotBefore": "10:00",
    "trailerSetupHoursMax": 1,
    "preferredMinDays": 2
  },
  "reservation": {
    "id": "res-123",
    "slotId": "slot-2",
    "technology": "VR/AR",
    "eventType": "public",
    "reservationDays": 1,
    "publicAccessMode": "interactive-vr-ar",
    "status": "draft"
  }
}
```

## Technology Endpoints

### Get All Technologies
**GET** `/api/technologies`

Query Parameters:
- `active`: Filter by status (true/false)
- `page`: Page number
- `limit`: Items per page

Response (200):
```json
{
  "data": [
    {
      "id": "tech-uuid",
      "name": "Industrial Robots",
      "description": "...",
      "maxConcurrentReservations": 2,
      "active": true
    }
  ],
  "pagination": { ... }
}
```

### Get Technology
**GET** `/api/technologies/{id}`

Response (200):
```json
{
  "id": "tech-uuid",
  "name": "3D Printer",
  ...
}
```

### Create Technology (Admin)
**POST** `/api/admin/technologies`

Headers:
```
Authorization: Bearer {token}
```

Request:
```json
{
  "name": "CNC Machine",
  "description": "Computer Numerical Control Machine",
  "maxConcurrentReservations": 1,
  "minDurationMinutes": 60,
  "maxDurationMinutes": 240,
  "requiredSkills": "Basic programming knowledge",
  "ageRestriction": "12+",
  "insuranceRequired": true
}
```

Response (201):
```json
{
  "id": "tech-uuid",
  "message": "Technology created successfully"
}
```

## Calendar Endpoints

### Get Calendar Slots
**GET** `/api/calendar`

Query Parameters:
- `technologyId`: Filter by technology
- `locationId`: Filter by location
- `from`: Start date (ISO 8601)
- `to`: End date (ISO 8601)
- `type`: Slot type (available, maintenance, blocked, event)

Response (200):
```json
{
  "slots": [
    {
      "id": "slot-uuid",
      "startTime": "2024-04-15T09:00:00Z",
      "endTime": "2024-04-15T11:00:00Z",
      "type": "available",
      "technologyId": "tech-uuid",
      "currentUtilization": 1
    }
  ]
}
```

## Admin Endpoints

### Dashboard Statistics
**GET** `/api/admin/dashboard`

Headers:
```
Authorization: Bearer {token}
```

Response (200):
```json
{
  "totalReservations": 150,
  "pendingApprovals": 5,
  "todayReservations": 3,
  "weeklyUtilization": 75,
  "capacityWarnings": [
    {
      "technology": "Industrial Robots",
      "utilization": 95,
      "message": "Near capacity limit"
    }
  ]
}
```

### Get Audit Logs
**GET** `/api/admin/audit-logs`

Query Parameters:
- `entityType`: Filter by entity type
- `action`: Filter by action
- `from`: Start date
- `to`: End date
- `page`: Page number

Response (200):
```json
{
  "data": [
    {
      "id": "log-uuid",
      "action": "approve",
      "entityType": "reservation",
      "entityId": "res-uuid",
      "userId": "user-uuid",
      "createdAt": "2024-03-18T10:00:00Z"
    }
  ],
  "pagination": { ... }
}
```

### Export Reservations
**GET** `/api/admin/export/reservations`

Query Parameters:
- `from`: Start date (ISO 8601)
- `to`: End date (ISO 8601)
- `format`: CSV or JSON

Response (200):
Returns CSV file with columns:
- Reservation ID
- School Name
- Contact Person
- Technology
- Start Time
- End Time
- Status
- Participants

## Error Responses

All error responses follow this format:

```json
{
  "error": "Error message",
  "status": 400,
  "details": [ ... ]
}
```

Common Status Codes:
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict (capacity, time conflict)
- `429` - Too Many Requests
- `500` - Internal Server Error

---

**Base URL**: `http://localhost:3000/api`  
**Last Updated**: March 18, 2026
