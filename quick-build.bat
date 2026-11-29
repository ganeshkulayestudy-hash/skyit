@echo off
title SkyIT Quick Build

echo.
echo ========================================
echo   SkyIT Quick Build (Skip Warnings)
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] Building project (ignoring warnings)...
set SKIP_ENV_VALIDATION=true
call npm run build -- --no-lint
if errorlevel 1 (
    echo ERROR: Build failed!
    echo.
    echo Trying alternative build method...
    call npm run build
    if errorlevel 1 (
        echo Build still failed. Try these steps:
        echo.
        echo 1. Delete node_modules folder
        echo 2. Run: npm install
        echo 3. Run: npm run build
        echo.
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo   BUILD SUCCESSFUL!
echo ========================================
echo.
echo Build output is in: .next folder
echo Ready to deploy to Netlify!
echo.
pause
