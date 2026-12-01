@echo off
title Rafiq
echo ======================================================
echo   Rafiq
echo ======================================================
echo.
echo Step 1/3: Installing dependencies...
call npm install
if errorlevel 1 (
  echo Failed to install dependencies. Please ensure Node.js 20+ is installed.
  pause
  exit /b 1
)
echo.
echo Step 2/3: Building Rafiq...
call npm run build:web
if errorlevel 1 (
  echo Failed to build Rafiq.
  pause
  exit /b 1
)
echo.
echo Step 3/3: Packaging Rafiq Windows installer...
call npm run build:win
echo.
echo Done! Your installer is ready inside the release\ folder (Rafiq-Setup-*.exe)
pause
