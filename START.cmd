@echo off
cd /d "%~dp0mobile"
if not exist .env.local copy /Y .env.example .env.local >nul
if not exist node_modules\.bin\expo.cmd (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
echo Scan the QR code with Expo Go, or press W for web.
call npx.cmd expo start --clear --port 3000
:failed
pause
