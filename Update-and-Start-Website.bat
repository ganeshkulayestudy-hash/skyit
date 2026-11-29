@echo off
REM Use this after the website files were updated: it forces a fresh build, then starts the site.
cd /d "%~dp0"
if exist ".next" rmdir /s /q ".next"
if exist node_modules\.package-lock.json del /q node_modules\.package-lock.json
call npm install
call "%~dp0Start-Website.bat"
