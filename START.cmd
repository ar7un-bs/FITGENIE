@echo off
setlocal
cd /d "%~dp0mobile" || exit /b 1
if not exist .env.local copy /Y .env.example .env.local >nul
if not exist node_modules\.bin\expo.cmd goto install
if exist node_modules\expo-updates\package.json goto start
:install
call npm.cmd ci
if errorlevel 1 goto failed
:start
echo Scan the QR code with Expo Go on the same Wi-Fi, or press W for web.
call npx.cmd expo start --go --clear --port 3000
if errorlevel 1 goto failed
exit /b 0
:failed
echo FitGenie could not start. Check the error above.
pause
exit /b 1
