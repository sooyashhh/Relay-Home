@echo off
setlocal
cd /d "%~dp0"
call Test-CCTV.cmd -Offline -GpuEndurance %*
exit /b %errorlevel%
