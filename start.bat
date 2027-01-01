@echo off
cd /d "%~dp0"
set "PY=py -3"
py -3 -c "import socket; s=socket.socket(); s.bind(('127.0.0.1',8000)); s.close()" >nul 2>&1
if errorlevel 1 (
  python -c "import socket; s=socket.socket(); s.bind(('127.0.0.1',8000)); s.close()" >nul 2>&1
  if errorlevel 1 (
    echo LocalMinutes cannot start: port 8000 is already in use, or Python is unavailable.
    pause
    exit /b 1
  )
  set "PY=python"
)
start "LocalMinutes server" /min %PY% -m http.server 8000 --bind 127.0.0.1
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:8000/"
echo LocalMinutes is running at http://127.0.0.1:8000/ . Close the LocalMinutes server window to stop it.
pause
