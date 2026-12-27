@echo off
setlocal
cd /d "%~dp0"
echo Relay Home developer CCTV test. No household camera or outbound alert.
if /i "%~1"=="-Offline" (echo Using previously verified recordings on loopback.) else (echo Uses public test recordings and two published video-only RTSP endpoints.)
call npm.cmd run test:cctv -- %*
set "result=%errorlevel%"
echo Test exit code %result%. Reports are under .relay-cache\crowd.
if not defined RELAY_CCTV_UNATTENDED pause
exit /b %result%
