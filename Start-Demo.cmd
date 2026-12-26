@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" if exist "deliverables\Relay Home 1.14.exe" (
  start "" "%~dp0deliverables\Relay Home 1.14.exe"
  exit /b
)
title Relay Home - Hands-on demo
echo Relay Home - Local simulation
echo Share only the resident window with the audience.
echo Keep the examiner controls private.
echo.
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 with npm and MongoDB Server first. See README.md.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\tsx.cmd" (
  echo First launch needs the locked npm packages. Connect to the internet.
  choice /m "Install the project dependencies now"
  if errorlevel 2 exit /b 1
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    echo Setup failed. Check your connection and open README.md.
    pause
    exit /b 1
  )
)
if /i "%~1"=="--check" (
  call npm.cmd --offline run demo:live -- --check
  exit /b
)
call npm.cmd --offline run demo:live
if errorlevel 1 (
  echo Check that Chrome is installed and MongoDB is running. Close any earlier demo.
  pause
  exit /b 1
)
endlocal
