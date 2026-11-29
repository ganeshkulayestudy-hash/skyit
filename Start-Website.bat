@echo off
setlocal
title Sky IT - Website (keep this window open)
cd /d "%~dp0"

echo ==================================================
echo   Sky IT website
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Install Node.js 22 LTS from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

REM --- already running? just open it ---
netstat -ano | findstr ":3100 " | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo The website is already running. Opening it in your browser...
  start "" http://localhost:3100
  timeout /t 3 >nul
  exit /b 0
)

REM --- first run: install packages ---
if not exist node_modules (
  echo Installing packages ^(first time only, needs internet^)...
  call npm install
  if errorlevel 1 goto :fail
)

REM --- one-time staff-portal setup code (needed to create the first Super Admin) ---
if not exist .env.local type nul > .env.local
findstr /b /c:"SETUP_TOKEN=" .env.local >nul 2>nul
if errorlevel 1 (
  for /f "usebackq" %%t in (`node -p "require('crypto').randomBytes(16).toString('hex')"`) do set TOK=%%t
  >> .env.local echo.
  >> .env.local echo SETUP_TOKEN=%TOK%
  echo.
  echo A staff-portal setup code was created. It is saved in the file .env.local ^(line SETUP_TOKEN^).
  echo You only need it the very first time you open http://localhost:3100/portal/setup
  echo.
)

REM --- build once (or again after Update-and-Start-Website.bat) ---
if not exist ".next\BUILD_ID" (
  echo Building the website ^(about a minute, first time only^)...
  call npm run build
  if errorlevel 1 goto :fail
)

echo.
echo Website:       http://localhost:3100
echo Staff portal:  http://localhost:3100/portal
echo.
echo Keep this window open while you use the site. Close it ^(or press Ctrl+C^) to stop.
echo.
start "" cmd /c "timeout /t 6 >nul & start http://localhost:3100"
call npm start
goto :end

:fail
echo.
echo [ERROR] Something went wrong - see the messages above.
:end
pause
