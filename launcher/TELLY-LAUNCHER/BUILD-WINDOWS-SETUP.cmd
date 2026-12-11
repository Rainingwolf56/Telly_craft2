@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (pause & exit /b 1)
)
call npm.cmd run dist:win
if errorlevel 1 pause
endlocal
