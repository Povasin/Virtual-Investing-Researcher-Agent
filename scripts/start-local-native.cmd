@echo off
cd /d "%~dp0.."
call npm run local:native
if errorlevel 1 pause
