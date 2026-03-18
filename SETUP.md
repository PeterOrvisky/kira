# KIRA - Complete Setup & Run Guide

## 📋 Prerequisites

Before starting, make sure you have installed:

1. **Node.js** (v18+) - Download from https://nodejs.org/
   - Check: `node --version` and `npm --version`

2. **PostgreSQL** (v15+) - Download from https://www.postgresql.org/
   - Check: `psql --version`

3. **Git** (optional, for version control)

## 🚀 Step-by-Step Setup Instructions

### Step 1: Navigate to Project Root

Open PowerShell or Command Prompt and go to your project folder:

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira"
```

You should see:
```
Mode    LastWriteTime       Length Name
----    -------             ------ ----
d-----  18.3.2026           backend/
d-----  18.3.2026           frontend/
d-----  18.3.2026           docs/
-a----  18.3.2026  docker-compose.yml
-a----  18.3.2026  .env.example
-a----  18.3.2026  README.md
```

### Step 2: Copy Environment Configuration

```powershell
copy ".env.example" ".env"
```

This creates your `.env` file with default values. Edit it if needed:

```powershell
# Optional: View and edit .env
notepad ".env"
```

### Step 3: Install Backend Dependencies

Open a **NEW terminal window** and run:

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\backend"
npm install
```

⏳ This takes 3-5 minutes. Wait for it to complete.

### Step 4: Install Frontend Dependencies

Open **ANOTHER NEW terminal window** and run:

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\frontend"
npm install
```

⏳ This also takes 3-5 minutes.

### Step 5: Setup PostgreSQL Database

**Option A: Using Local PostgreSQL (Recommended for Windows)**

In PowerShell as Administrator:

```powershell
# 1. Start PostgreSQL service
net start PostgreSQL-x64-15

# Or if using PostgreSQL 14:
net start PostgreSQL-x64-14

# 2. Create database and user
# Open PSQL command line
psql -U postgres

# Inside PSQL, type these commands:
CREATE USER kira_user WITH PASSWORD 'change_me_in_production';
CREATE DATABASE kira_db OWNER kira_user;
GRANT ALL PRIVILEGES ON DATABASE kira_db TO kira_user;
\q
```

**Option B: Using Docker (If Installed)**

```powershell
docker-compose up -d db cache
```

### Step 6: Run Database Migrations

In the **backend** terminal:

```powershell
npm run migrate
```

Or seed with sample data (optional):

```powershell
npm run seed
```

## ▶️ Running the Application

### Method 1: Run Both Services in Separate Terminals (RECOMMENDED)

**Terminal 1 - Backend API Server:**
```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\backend"
npm run dev
```

Expected output:
```
[ts-node-dev] v2.0.0
Server is running on port 3000
Database connection established
```

**Terminal 2 - Frontend Development Server:**
```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira\frontend"
npm run dev
```

Expected output:
```
VITE v5.0.7
➜  Local:   http://localhost:5173/
```

### Method 2: Using Docker (If Available)

```powershell
cd "c:\vysoka-skola\projektovy_manazment\kira"
docker-compose up
```

This starts all services (database, backend, frontend) automatically.

## 🌐 Accessing the Application

Once both servers are running:

1. **Frontend**: Open browser and go to http://localhost:5173
2. **Backend API**: http://localhost:3000
3. **Health Check**: http://localhost:3000/health

## 📊 Verify Everything Works

Test the backend API:

```powershell
# In a new terminal, test the health endpoint
curl http://localhost:3000/health

# Or in PowerShell:
Invoke-WebRequest http://localhost:3000/health | Select-Object -ExpandProperty Content
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2026-03-18T...",
  "database": "Connected"
}
```

## ❌ Troubleshooting

### Issue: `npm command not found`
**Solution:** 
- Node.js not installed properly. Reinstall from https://nodejs.org/
- Restart PowerShell after installation

### Issue: `PostgreSQL service not found`
**Solution:**
```powershell
# Check if PostgreSQL is installed
Services.msc  # Look for PostgreSQL

# Or reinstall from https://www.postgresql.org/
```

### Issue: Port 3000 or 5173 already in use
**Solution:**
```powershell
# Kill the process using that port
# For port 3000:
Get-Process | Where-Object {$_.ID -eq ((Get-NetTCPConnection -LocalPort 3000).OwningProcess} | Stop-Process -Force

# For port 5173:
Get-Process | Where-Object {$_.ID -eq ((Get-NetTCPConnection -LocalPort 5173).OwningProcess} | Stop-Process -Force
```

### Issue: Database connection failed
**Solution:**
- Verify PostgreSQL is running: `net start PostgreSQL-x64-15`
- Check .env file has correct DB credentials
- Verify database `kira_db` exists: `psql -U postgres -l`

### Issue: npm install fails
**Solution:**
```powershell
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rmdir node_modules /s /q
del package-lock.json

# Reinstall
npm install --legacy-peer-deps
```

## 🛑 Stopping the Application

Press `Ctrl+C` in each terminal window running a server.

## 📝 Quick Reference

| Command | Location | What it does |
|---------|----------|-------------|
| `npm install` | `backend/` or `frontend/` | Install dependencies |
| `npm run dev` | `backend/` | Start backend server (port 3000) |
| `npm run dev` | `frontend/` | Start frontend server (port 5173) |
| `npm run build` | Either folder | Build for production |
| `npm test` | Either folder | Run tests |
| `npm run lint` | Either folder | Check code quality |

## 🎯 Full Setup Script (Windows Batch)

Create a file called `setup.bat` in your project root:

```batch
@echo off
echo Starting KIRA Setup...

REM Change to project directory
cd /d "c:\vysoka-skola\projektovy_manazment\kira"

REM Copy environment file
echo Copying .env...
copy ".env.example" ".env"

REM Install backend
echo Installing backend dependencies...
cd backend
call npm install
cd ..

REM Install frontend
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo Setup complete!
echo.
echo Next steps:
echo 1. Ensure PostgreSQL is running
echo 2. Run: cd backend && npm run dev (in one terminal)
echo 3. Run: cd frontend && npm run dev (in another terminal)
echo 4. Open browser to http://localhost:5173
```

Run it:
```powershell
.\setup.bat
```

## 📚 Full Setup Video Summary

```
1. Open PowerShell
   └─ cd "c:\vysoka-skola\projektovy_manazment\kira"

2. Copy environment
   └─ copy ".env.example" ".env"

3. Terminal 1: Install & Run Backend
   ├─ cd backend
   ├─ npm install
   └─ npm run dev

4. Terminal 2: Install & Run Frontend
   ├─ cd frontend
   ├─ npm install
   └─ npm run dev

5. Open Browser
   └─ http://localhost:5173
```

---

**Last Updated**: March 18, 2026
