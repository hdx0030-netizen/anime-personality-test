@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto :node
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)"
if errorlevel 1 goto :node
if not exist "node_modules\.bin\next.cmd" (
  echo Installing dependencies...
  call npm.cmd ci
  if errorlevel 1 goto :failed
)
set NEXT_TELEMETRY_DISABLED=1
set NEXT_PUBLIC_BASE_PATH=
set NEXT_PUBLIC_SITE_URL=
echo Open http://127.0.0.1:3000/ in your browser. Press Ctrl+C to stop.
call npm.cmd run dev
if errorlevel 1 goto :failed
exit /b 0
:node
echo Please install Node.js 24 from https://nodejs.org/ and try again.
pause
exit /b 1
:failed
echo Startup failed. Please review the messages above.
pause
exit /b 1
