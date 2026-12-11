@echo off
setlocal
cd /d "%~dp0"
echo This optional installer is not required separately.
echo START-TELLY.cmd automatically installs dependencies on first launch.
echo.
call npm.cmd install --no-audit --no-fund --progress=true
if errorlevel 1 echo Dependency installation failed.
if errorlevel 1 pause
if not errorlevel 1 echo Done. Now run START-TELLY.cmd.
if not errorlevel 1 pause
endlocal
