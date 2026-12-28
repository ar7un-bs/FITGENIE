@echo off
cd /d "%~dp0"
if not exist .env.local copy /Y .env.example .env.local >nul
if not exist node_modules\.bin\expo.cmd (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run web -- --port 3000
:failed
pause
