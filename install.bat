@echo off
setlocal EnableExtensions
title Ecom Harness Installer

cd /d "%~dp0"
echo ==============================================================
echo   Ecom Harness - One-Click Windows Installer
echo ==============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js is not installed yet.
  echo     Please install Node.js 22+ LTS from: https://nodejs.org
  echo     Then double-click install.bat again.
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do echo   Found Node.js %%v

where pnpm >nul 2>nul
if errorlevel 1 (
  echo   Installing pnpm package manager...
  call corepack enable >nul 2>nul
  where pnpm >nul 2>nul
  if errorlevel 1 (
    call npm install -g pnpm
    if errorlevel 1 (
      echo [!] Could not install pnpm automatically. Please check your internet connection.
      pause
      exit /b 1
    )
  )
)

echo.
echo   Setting up workspace and plugins...
call node ".\scripts\setup.mjs"
if errorlevel 1 (
  echo [!] Setup hit an error. Check the message above.
  pause
  exit /b 1
)

echo.
echo   Creating Desktop and Start Menu shortcuts...
call node ".\scripts\install-shortcuts.mjs"

echo.
echo ==============================================================
echo   All done! Double-click "Ecom Harness" on your Desktop anytime.
echo ==============================================================
echo.
pause
