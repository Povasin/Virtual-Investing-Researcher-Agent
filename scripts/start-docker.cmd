@echo off
cd /d "%~dp0.."
docker compose up --build -d --wait
if errorlevel 1 (
  echo Docker startup failed. Check Docker Desktop and the error above.
  pause
  exit /b 1
)
echo VIRA: http://127.0.0.1:8080
docker compose ps
pause
