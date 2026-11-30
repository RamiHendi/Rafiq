@echo off
title Rafiq
echo ======================================================
echo   Rafiq
echo ======================================================
echo.
if not exist "node_modules" (
  echo Installing dependencies for first run...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies. Please install Node.js 20+ from https://nodejs.org
    pause
    exit /b 1
  )
)
echo Building and starting Rafiq...
call npm start
