@echo off
title Rafiq (Native Rust)
echo ======================================================
echo   Rafiq — Native Rust Windows Prayer Companion
echo ======================================================
echo.
where cargo >nul 2>nul
if errorlevel 1 (
  echo Rust toolchain not found. Install from https://rustup.rs and restart your terminal.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Installing frontend dependencies for first run...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies. Please install Node.js 20+ from https://nodejs.org
    pause
    exit /b 1
  )
)
echo Launching Rafiq via Tauri v2 (Rust + WebView2)...
call npm start
