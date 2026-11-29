@echo off
echo Stopping any running dev servers...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak
echo.
echo Starting dev server on port 3100...
npm run dev
pause
