@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title TELLY CLIENT - First Run and Launcher
color 0B

echo ========================================================
echo                 TELLY CLIENT 1.0.10
echo          Standalone project - first run setup
echo ========================================================
echo.

where node.exe >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found on this computer.
  echo Install Node.js LTS from https://nodejs.org/ once, then run START-TELLY.cmd again.
  echo This package does not need any previous TELLY folder or files.
  echo.
  pause
  exit /b 1
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm.cmd was not found. Repair the existing Node.js installation.
  echo.
  pause
  exit /b 1
)

echo [1/3] Checking Node.js and npm...
node.exe --version
call npm.cmd --version
if errorlevel 1 goto :failed

echo.
echo [2/3] Checking TELLY dependencies in this folder...
if not exist "node_modules\electron\dist\electron.exe" goto :install
if not exist "node_modules\eml-lib" goto :install
if not exist "node_modules\skinview3d" goto :install
if not exist "node_modules\obs-websocket-js" goto :install
echo Dependencies already exist in this extracted TELLY folder.
goto :check

:install
echo.
echo First launch: downloading and installing all TELLY dependencies.
echo This is done in this folder only; no older TELLY files are needed.
echo Keep this window open until installation finishes.
echo.
call npm.cmd install --no-audit --no-fund --progress=true
if errorlevel 1 goto :failed

:check
echo.
echo [3/3] Checking TELLY code...
call npm.cmd run check
if errorlevel 1 goto :failed

echo.
echo Starting TELLY CLIENT...
echo.
call npm.cmd start
set APP_EXIT=%ERRORLEVEL%
if not "%APP_EXIT%"=="0" (
  echo.
  echo [ERROR] TELLY exited with code %APP_EXIT%.
  echo Keep this window open and send a screenshot of this message.
  echo Logs, when available, are stored in %%APPDATA%%\.telly\logs\
  echo.
  pause
  exit /b %APP_EXIT%
)
endlocal
exit /b 0

:failed
echo.
echo [ERROR] Setup or validation failed.
echo The full error is shown above. Do not delete node_modules or any Minecraft data.
echo You do not need files from any older TELLY version.
echo.
pause
exit /b 1
