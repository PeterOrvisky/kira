# KIRA - STEM Workshop Reservation System

A comprehensive web-based reservation system for managing STEM workshop bookings, technology access, and visitor management.

> **✅ COMPLETE & RUNNING!** See [QUICK_START.md](./QUICK_START.md) to start using the system right now.

## 📖 Documentation

| Document | Purpose |
|----------|---------|
| **[QUICK_START.md](./QUICK_START.md)** | 🚀 **START HERE** - Get the system running in 2 minutes |
| **[FEATURE_WALKTHROUGH.md](./FEATURE_WALKTHROUGH.md)** | 📖 Detailed walkthrough of each page and feature |
| **[IMPLEMENTATION_COMPLETE.md](./IMPLEMENTATION_COMPLETE.md)** | 🏗️ Technical architecture and what was built |
| [docs/API.md](./docs/API.md) | 📚 Complete API endpoint documentation |
| [docs/DATABASE.md](./docs/DATABASE.md) | 🗄️ Database schema and ER diagram |
| [docs/SECURITY.md](./docs/SECURITY.md) | 🔒 Security features and GDPR compliance |
| [docs/USER_GUIDE.md](./docs/USER_GUIDE.md) | 👥 User manual |

## 🎯 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- PostgreSQL 15+ (if not using Docker)

### Setup

1. **Clone and configure:**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

2. **Start with Docker Compose:**
   ```bash
   docker-compose up -d
   ```

3. **Access the application:**
   - Frontend: http://localhost:5173
   - API: http://localhost:3000
   - Database: localhost:5432

### Local Development (without Docker)

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## 📋 Project Structure

```
kira/
├── backend/          # Node.js/Express API
├── frontend/         # React TypeScript UI
├── docs/             # Documentation
├── docker-compose.yml
└── .env.example
```

## 🚀 Features

- ✅ User registration & email verification
- ✅ Interactive booking calendar
- ✅ Conflict detection & capacity management
- ✅ Admin approval workflow
- ✅ Email notifications
- ✅ PDF export functionality
- ✅ Audit logging
- ✅ GDPR compliance tools
- ✅ Rate limiting & security

## 📚 Documentation

- [API Documentation](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Security Measures](docs/SECURITY.md)
- [User Guide](docs/USER_GUIDE.md)

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test

# E2E tests (if configured)
npm run test:e2e
```

## 🔐 Security

- Password hashing with bcrypt/Argon2
- JWT authentication with secure tokens
- CSRF/XSS protection
- Rate limiting on auth endpoints
- GDPR-compliant data handling
- SQL injection prevention via TypeORM

## 📞 Support & Contribution

For issues or feature requests, please contact the project team.

## 📄 License

[Add your license here]

---

**Version**: 1.0.0  
**Last Updated**: March 18, 2026
