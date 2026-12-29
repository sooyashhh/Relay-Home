@echo off
setlocal
cd /d "%~dp0"
echo Relay Home - preparing the offline examiner lab...
if exist "Offline\lab.cjs" (
  if not exist "Offline\node.exe" goto extract
  cd /d "%~dp0Offline"
  if /i "%~1"=="--verify" (
    .\node.exe lab.cjs --verify
  ) else (
    if /i "%~1"=="--recording" (
      .\node.exe lab.cjs --open --recording
    ) else (
      .\node.exe lab.cjs --open
    )
  )
  if errorlevel 1 goto extract
  exit /b 0
)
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

:extract
echo Extract the entire ZIP before starting the lab. Keep the Offline folder beside this launcher.
if /i "%~1"=="--verify" exit /b 1
pause
exit /b 1
