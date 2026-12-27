@echo off
setlocal
cd /d "%~dp0"
echo Relay Home - preparing the offline examiner lab...
if not exist "node_modules\.bin\tsx.cmd" goto missing
if not exist "apps\web\dist\home\assets\Results-*.js" (
  call npm.cmd run build
  if errorlevel 1 goto missing
)
if /i "%~1"=="--recording" (
  node --import tsx scripts/exam-lab.ts --open --recording
) else (
  node --import tsx scripts/exam-lab.ts --open
)
if errorlevel 1 goto missing
exit /b 0
:missing
echo Use the prepared development checkout with Node and project dependencies installed.
pause
exit /b 1
