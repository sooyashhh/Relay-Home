@echo off
setlocal
cd /d "%~dp0"
echo Relay Home - offline recorded video analysis. No alerts.
powershell.exe -NoProfile -STA -File "%~dp0scripts\pick-hall.ps1"
set "result=%errorlevel%"
if not defined RELAY_CCTV_UNATTENDED pause
exit /b %result%
