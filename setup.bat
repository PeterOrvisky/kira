@echo off
REM KIRA Quick Setup Script for Windows
REM This script automates the initial setup

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║     KIRA - STEM Workshop Reservation System                ║
echo ║     Automated Setup Script                                 ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Change to project root
cd /d "%~dp0"
echo Current directory: %cd%
echo.

REM Step 1: Copy environment file
echo [1/4] Creating .env file from template...
if exist ".env" (
    echo        .env already exists, skipping...
) else (
    copy ".env.example" ".env" >nul
    echo        ✓ Created .env
)
echo.

REM Step 2: Install backend dependencies
echo [2/4] Installing backend dependencies...
echo        This may take 3-5 minutes...
cd backend
if exist "package.json" (
    call npm install --legacy-peer-deps >nul 2>&1
    if errorlevel 1 (
        echo        ⚠ Backend installation encountered issues
        echo        Try running: cd backend ^&^& npm install
    ) else (
        echo        ✓ Backend dependencies installed
    )
) else (
    echo        ⚠ package.json not found in backend/
)
cd ..
echo.

REM Step 3: Install frontend dependencies
echo [3/4] Installing frontend dependencies...
echo        This may take 3-5 minutes...
cd frontend
if exist "package.json" (
    call npm install --legacy-peer-deps >nul 2>&1
    if errorlevel 1 (
        echo        ⚠ Frontend installation encountered issues
        echo        Try running: cd frontend ^&^& npm install
    ) else (
        echo        ✓ Frontend dependencies installed
    )
) else (
    echo        ⚠ package.json not found in frontend/
)
cd ..
echo.

REM Step 4: Verify Node installation
echo [4/4] Verifying installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo        ⚠ Node.js not found in PATH
    echo        Please install Node.js from https://nodejs.org
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
    echo        ✓ Node.js !NODE_VERSION!
)
echo.

echo ╔════════════════════════════════════════════════════════════╗
echo ║     Setup Complete!                                        ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Next Steps:
echo.
echo 1. Open TWO PowerShell/Command Prompt windows
echo.
echo    TERMINAL 1 - Backend Server:
echo    ┌─────────────────────────────────────────────────────┐
echo    │ cd "c:\vysoka-skola\projektovy_manazment\kira"      │
echo    │ cd backend                                          │
echo    │ npm run dev                                         │
echo    │ [Press Enter and wait for "listening on port 3000"]│
echo    └─────────────────────────────────────────────────────┘
echo.
echo    TERMINAL 2 - Frontend Server:
echo    ┌─────────────────────────────────────────────────────┐
echo    │ cd "c:\vysoka-skola\projektovy_manazment\kira"      │
echo    │ cd frontend                                         │
echo    │ npm run dev                                         │
echo    │ [Press Enter and wait for "Local: http://..."]     │
echo    └─────────────────────────────────────────────────────┘
echo.
echo 2. Open your browser and go to:
echo    http://localhost:5173
echo.
echo 3. Database Setup (optional for demo):
echo    - PostgreSQL must be running
echo    - Or use: docker-compose up -d db
echo.
echo For detailed setup guide, see: SETUP.md
echo.
pause
