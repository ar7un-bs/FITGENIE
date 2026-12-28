@echo off
cd /d "%~dp0"
if not exist backend\.venv\Scripts\python.exe (
  py -3.11 -m venv backend\.venv || py -3.12 -m venv backend\.venv || python -m venv backend\.venv || goto failed
)
backend\.venv\Scripts\python.exe -m pip install -q -r backend\web-requirements.txt || goto failed
if not exist mobile\node_modules\.bin\expo.cmd (
  pushd mobile
  call npm.cmd ci || goto failed
  popd
)
backend\.venv\Scripts\python.exe launch.py
:failed
pause
