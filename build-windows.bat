@echo off
setlocal enabledelayedexpansion
title Build Rafiq (Native Rust — NSIS + Portable)
echo ======================================================
echo   Rafiq — Native Rust Windows Builder
echo ======================================================
echo.
where cargo >nul 2>nul
if errorlevel 1 (
  echo Rust toolchain not found. Install from https://rustup.rs and restart your terminal.
  pause
  exit /b 1
)
echo Step 1/3: Installing frontend dependencies...
call npm install
if errorlevel 1 (
  echo Failed to install dependencies. Please ensure Node.js 20+ is installed.
  pause
  exit /b 1
)
echo.
echo Step 2/3: Compiling Rust backend & NSIS Setup Installer...
call npm run build:win
if errorlevel 1 (
  echo Build failed. Ensure Visual Studio C++ Build Tools and Rust are installed.
  pause
  exit /b 1
)
echo.
echo Step 3/3: Collecting NSIS Installer and Portable EXE into release\ ...
if not exist "release" mkdir release
for /f "tokens=*" %%v in ('node -p "require('./package.json').version"') do set APP_VER=%%v
for %%f in ("src-tauri\target\release\bundle\nsis\*.exe") do (
  copy /Y "%%f" "release\Rafiq-Setup-%APP_VER%.exe" >nul
)
if exist "src-tauri\target\release\rafiq.exe" (
  copy /Y "src-tauri\target\release\rafiq.exe" "release\Rafiq-Portable-%APP_VER%.exe" >nul
)
echo.
echo Done! Outputs ready in release\:
echo   - release\Rafiq-Setup-%APP_VER%.exe   (NSIS Setup Installer)
echo   - release\Rafiq-Portable-%APP_VER%.exe (Standalone Portable EXE)
pause
