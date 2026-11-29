@echo off
title SkyIT Build and Deploy

echo.
echo ========================================
echo   SkyIT Build Script for Netlify
echo ========================================
echo.

REM Navigate to project folder
cd /d "%~dp0"

echo [1/4] Clearing old build files...
rmdir /s /q .next 2>nul
echo Done!

echo.
echo [2/4] Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: npm install failed!
    pause
    exit /b 1
)

echo.
echo [3/4] Building project...
call npm run build
if errorlevel 1 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo   BUILD SUCCESSFUL!
echo ========================================
echo.
echo The build files are ready in the .next folder
echo.
echo Next steps:
echo 1. Commit your changes to Git
echo 2. Push to your GitHub repository
echo 3. Netlify will automatically detect and deploy
echo.
echo OR manually deploy:
echo - Go to Netlify Dashboard
echo - Connect your GitHub repo
echo - Build command: npm run build
echo - Publish directory: .next
echo.
pause
