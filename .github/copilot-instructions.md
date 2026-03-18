## KIRA - STEM Workshop Reservation System

### Project Overview
Full-stack web application for managing STEM workshop reservations with:
- User registration/authentication with email verification
- Interactive booking calendar with conflict detection
- Admin dashboard for capacity and reservation management
- Email notifications and PDF exports
- Audit logging and GDPR compliance
- Docker containerization

### Tech Stack
- **Frontend**: React 18+ with TypeScript, Vite
- **Backend**: Node.js + Express.js with TypeORM
- **Database**: PostgreSQL 15+
- **Authentication**: JWT with bcrypt password hashing
- **Email**: Nodemailer
- **Validation**: Joi + TypeScript
- **Testing**: Jest + React Testing Library
- **Infrastructure**: Docker Compose

### Project Structure
```
kira/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── entities/       # TypeORM models
│   │   ├── controllers/    # Route handlers
│   │   ├── services/       # Business logic
│   │   ├── middlewares/    # Auth, validation, error handling
│   │   ├── routes/         # API routes
│   │   ├── config/         # Configuration files
│   │   ├── utils/          # Helpers, validators, mailers
│   │   └── main.ts         # Entry point
│   ├── migrations/         # Database migrations
│   ├── tests/              # Test files
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── frontend/               # React TypeScript app
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API client, hooks
│   │   ├── types/          # TypeScript types
│   │   ├── store/          # State management (optional)
│   │   ├── styles/         # CSS/Tailwind
│   │   └── App.tsx         # Root component
│   ├── public/             # Static assets
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── Dockerfile
├── docs/
│   ├── API.md              # API documentation
│   ├── DATABASE.md         # ER diagram & schema
│   ├── DEPLOYMENT.md       # Deployment guide
│   ├── SECURITY.md         # Security measures
│   └── USER_GUIDE.md       # User documentation
├── docker-compose.yml      # Docker orchestration
├── .env.example            # Environment variables template
├── README.md               # Project README
└── .gitignore              # Git ignore file
```

### Implementation Checklist

- [ ] Initialize backend (npm, tsconfig, express setup)
- [ ] Initialize frontend (npm, vite, react setup)
- [ ] Create database schema and TypeORM entities
- [ ] Implement authentication system (register, login, JWT)
- [ ] Implement user profile management
- [ ] Implement technology and capacity management
- [ ] Implement calendar and slot management
- [ ] Implement reservation system with conflict detection
- [ ] Implement admin dashboard
- [ ] Implement notification system (emails)
- [ ] Implement PDF export functionality
- [ ] Implement audit logging
- [ ] Create Docker Compose setup
- [ ] Write comprehensive tests
- [ ] Create user and technical documentation

### Key Features to Implement

1. **Authentication & Authorization**
   - User registration with email verification
   - JWT-based authentication
   - Role-based access control (User, Admin)

2. **Reservation Management**
   - Multi-step booking wizard
   - Calendar view (week/month)
   - Conflict detection (capacity, dependencies)
   - Status workflow (Draft → Submitted → Approved/Rejected → Cancelled/Completed)

3. **Admin Tools**
   - Reservation approval/rejection workflow
   - Technology and capacity management
   - Audit log viewer
   - PDF export of reservations

4. **Notifications**
   - Email notifications for key events
   - Templated emails with variables
   - Reminders before events

5. **Data Protection**
   - GDPR compliance (consent, data export)
   - Password hashing (bcrypt/argon2)
   - CSRF/XSS protection
   - Rate limiting on auth endpoints

### Environment Setup

Copy `.env.example` to `.env` and configure:
- Database connection (PostgreSQL)
- JWT secret
- Email service credentials
- Frontend/API URLs

### Running the Project

**Development:**
```bash
docker-compose up -d
# Backend runs on http://localhost:3000
# Frontend runs on http://localhost:5173
```

**Production:**
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Testing

```bash
cd backend && npm test
cd frontend && npm test
```

### Key Constraints & Business Rules

- Capacity limits enforced (no overbooking)
- Reservation changes up to 14 days before event
- Cancellations require 2 weeks notice
- Dependencies between technologies (e.g., robot requires supervision)
- Vehicle movement blocks all technologies

---

**Last Updated**: March 18, 2026
