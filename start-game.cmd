@echo off
cd /d "%~dp0"
if not exist node_modules\vite\bin\vite.js (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run dev -- --open
goto :eof
:failed
echo Could not install the game dependencies. Check your network connection and try again.
pause
