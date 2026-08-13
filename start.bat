@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download and install LTS from: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

start "" "http://localhost:5173/invoice-gen/"
echo Starting Invoice Gen...
echo Open: http://localhost:5173/invoice-gen/
echo Keep this window open. Press Ctrl+C to stop.
echo.
call npm run dev
