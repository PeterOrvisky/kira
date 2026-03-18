# KIRA - Visual Setup Guide

## Visual Diagram of Setup Process

```
┌──────────────────────────────────────────────────────────────────┐
│  YOUR COMPUTER (Windows)                                         │
│                                                                  │
│  C:\vysoka-skola\projektovy_manazment\kira  <- Project Folder   │
│       ├── backend/          <- Backend code                      │
│       ├── frontend/         <- Frontend code                     │
│       ├── docs/             <- Documentation                     │
│       ├── .env.example      <- Config template                  │
│       ├── .env              <- Config (copy .env.example)      │
│       ├── setup.bat         <- Automated setup script           │
│       └── SETUP.md          <- Setup instructions               │
└──────────────────────────────────────────────────────────────────┘
```

## Step-by-Step Setup (With File Paths)

### STEP 1: Download & Install Prerequisites

```
□ Node.js (includes npm)
  Download from: https://nodejs.org/ (LTS version)
  
□ PostgreSQL (optional, for database)
  Download from: https://www.postgresql.org/
  
□ Git (optional, for version control)
  Download from: https://git-scm.com/
```

Verify installation:
```powershell
nodejs --version
npm --version
psql --version
```

### STEP 2: Open Command Prompt or PowerShell

Press `Win + R`, type `powershell` or `cmd`, press Enter.

### STEP 3: Navigate to Project Folder

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira"
```

Verify you're in the right place (you should see: backend/, frontend/, docs/, etc.):
```powershell
dir
```

### STEP 4: Run Automated Setup (EASIEST WAY)

Simply double-click the setup script or run:
```powershell
.\setup.bat
```

This automatically:
- ✓ Copies .env.example to .env
- ✓ Installs backend dependencies
- ✓ Installs frontend dependencies

Wait for it to complete (5-10 minutes).

---

## OR: Manual Setup (Step-by-Step)

### STEP 1: Copy Environment File

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira"
copy ".env.example" ".env"
```

### STEP 2: Install Backend Dependencies

**Open FIRST terminal/PowerShell:**

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\backend"
npm install
```

Folder structure:
```
backend/
├── package.json      ← npm reads this
├── tsconfig.json     ← TypeScript config
├── src/
│   ├── main.ts       ← Server code
│   ├── entities/     ← Database models
│   ├── services/     ← Business logic
│   └── ...
└── node_modules/     ← Created by npm install
```

### STEP 3: Install Frontend Dependencies

**Open SECOND terminal/PowerShell:**

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\frontend"
npm install
```

Folder structure:
```
frontend/
├── package.json      ← npm reads this
├── tsconfig.json     ← TypeScript config
├── vite.config.ts    ← Build config
├── src/
│   ├── main.tsx      ← App entry point
│   ├── App.tsx       ← Root component
│   ├── components/   ← React components
│   └── ...
└── node_modules/     ← Created by npm install
```

---

## Running the Application

### STEP 4: Start Backend Server

**In FIRST terminal (backend folder):**

```powershell
npm run dev
```

Expected output:
```
[ts-node-dev] v2.0.0
✓ Database connected
✓ Server listening on port 3000
✓ Health check: http://localhost:3000/health
```

### STEP 5: Start Frontend Server

**In SECOND terminal (frontend folder):**

```powershell
npm run dev
```

Expected output:
```
VITE v5.0.7  local:   http://localhost:5173/
```

### STEP 6: Open in Browser

Open your web browser and go to:
```
http://localhost:5173
```

You should see the KIRA welcome page!

---

## Terminal Layout (How to Organize)

```
┌─────────────────────────────────────────────────────────────┐
│  TERMINAL 1: Backend Server                                 │
├─────────────────────────────────────────────────────────────┤
│  C:\kira\backend> npm run dev                               │
│  [ts-node-dev] Server listening on port 3000                │
│  Server is running...                                       │
│  (Keep this running)                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  TERMINAL 2: Frontend Server                                │
├─────────────────────────────────────────────────────────────┤
│  C:\kira\frontend> npm run dev                              │
│  VITE v5.0.7 ready in 123 ms                                │
│  ➜  Local:   http://localhost:5173/                         │
│  (Keep this running)                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  BROWSER                                                     │
├─────────────────────────────────────────────────────────────┤
│  http://localhost:5173  ← KIRA Application                  │
│  http://localhost:3000  ← Backend API                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Quick Reference: Where to Run Each Command

| Command | Where to Run | What It Does |
|---------|-------------|------------|
| `cd c:\vysoka-skola\projektovy_manazment\kira` | Any terminal | Navigate to project |
| `copy .env.example .env` | Project root | Create config file |
| `cd backend` | From project root | Go to backend folder |
| `npm install` | Inside backend/ or frontend/ | Install dependencies |
| `npm run dev` | Inside backend/ | Start backend server (port 3000) |
| `npm run dev` | Inside frontend/ | Start frontend server (port 5173) |
| `npm run build` | Either folder | Build for production |
| `npm test` | Either folder | Run tests |

---

## File Structure You Should See

After setup, your project should look like:

```
c:\vysoka-skola\projektovy_manazment\kira/
│
├── backend/
│   ├── package.json          ← Dependencies list
│   ├── node_modules/         ← Installed packages (added by npm)
│   ├── src/
│   │   ├── main.ts           ← Server entry point
│   │   ├── entities/         ← Database models
│   │   ├── controllers/      ← API handlers
│   │   └── ...
│   └── dist/                 ← Compiled code (created on build)
│
├── frontend/
│   ├── package.json          ← Dependencies list
│   ├── node_modules/         ← Installed packages (added by npm)
│   ├── src/
│   │   ├── main.tsx          ← App entry point
│   │   ├── App.tsx           ← Root component
│   │   ├── components/       ← React components
│   │   └── ...
│   ├── vite.config.ts        ← Build configuration
│   └── dist/                 ← Built app (created on npm run build)
│
├── docs/
│   ├── API.md                ← API documentation
│   ├── DATABASE.md           ← Database schema
│   ├── DEPLOYMENT.md         ← Deployment guide
│   ├── SECURITY.md           ← Security info
│   └── USER_GUIDE.md         ← User manual
│
├── .env                      ← Your configuration (DON'T commit to git!)
├── .env.example              ← Template (commit this)
├── .gitignore                ← What to exclude from git
├── setup.bat                 ← Windows setup script
├── SETUP.md                  ← Setup instructions
├── README.md                 ← Project overview
├── docker-compose.yml        ← Docker configuration
└── nginx.conf                ← Web server config
```

---

## Troubleshooting Checklist

- [ ] Node.js installed? Run: `node --version`
- [ ] In correct folder? Run: `cd c:\vysoka-skola\projektovy_manazment\kira`
- [ ] npm works? Run: `npm --version`
- [ ] Backend installed? Check: `backend/node_modules` exists
- [ ] Frontend installed? Check: `frontend/node_modules` exists
- [ ] Port 3000 free? Run: `Get-Process | Where-Object {$_.ID -eq ((Get-NetTCPConnection -LocalPort 3000).OwningProcess}`
- [ ] Port 5173 free? Run: `Get-Process | Where-Object {$_.ID -eq ((Get-NetTCPConnection -LocalPort 5173).OwningProcess}`

---

## What's Running Where

```
Your Computer
├── npm process 1 (Backend)
│   └── Listening on http://localhost:3000
│       ├── /api/auth
│       ├── /api/reservations
│       ├── /api/technologies
│       └── /api/calendar
│
├── npm process 2 (Frontend)
│   └── Listening on http://localhost:5173
│       ├── /           ← Home page
│       ├── /login      ← Login page
│       ├── /register   ← Register page
│       ├── /calendar   ← Calendar view
│       └── ... (all React routes)
│
└── Browser
    └── http://localhost:5173  ← What you visit
```

---

## Common Issues & Fixes

### "Command not found: npm"
```powershell
# Solution: Install Node.js
# https://nodejs.org/
# Then restart PowerShell
```

### "Port 3000 already in use"
```powershell
# Solution: Kill the process
Get-Process | Where-Object {$_.Port -eq 3000} | Stop-Process -Force

# Or use a different port:
# Edit backend/.env: BACKEND_PORT=3001
```

### "npm install takes forever"
```powershell
# Solution: Clear npm cache and try again
npm cache clean --force
npm install --legacy-peer-deps
```

### "Cannot find module 'express'"
```powershell
# Solution: Run npm install in the backend folder
cd backend
npm install
```

---

**Need help? See SETUP.md for detailed instructions!**
