@echo off
cd /d "%~dp0.."
docker info >nul 2>&1
if errorlevel 1 (
  echo Starting Docker Desktop...
  docker desktop start --timeout 120
  if errorlevel 1 (
    echo Start Docker Desktop manually and retry.
    pause
    exit /b 1
  )
)
call npm run local
if errorlevel 1 (
  pause
  exit /b 1
)
echo VIRA: http://127.0.0.1:5173/feed/
