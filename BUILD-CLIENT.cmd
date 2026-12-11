@echo off
setlocal EnableExtensions
cd /d "%~dp0"

where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Java was not found. Install Java 21 or newer and add it to PATH.
  pause
  exit /b 1
)

echo Checking Java runtime...
java -version

set "GRADLE_VERSION=8.12.1"
set "GRADLE_HOME=%LOCALAPPDATA%\TELLY-Gradle\gradle-%GRADLE_VERSION%"
set "GRADLE_EXE=%GRADLE_HOME%\bin\gradle.bat"

if not exist "%GRADLE_EXE%" (
  echo Downloading Gradle %GRADLE_VERSION% from the official Gradle distribution service...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $base=Join-Path $env:LOCALAPPDATA 'TELLY-Gradle'; New-Item -ItemType Directory -Force -Path $base | Out-Null; $zip=Join-Path $base 'gradle-%GRADLE_VERSION%-bin.zip'; if (!(Test-Path $zip)) { Invoke-WebRequest -UseBasicParsing 'https://services.gradle.org/distributions/gradle-%GRADLE_VERSION%-bin.zip' -OutFile $zip }; Expand-Archive -LiteralPath $zip -DestinationPath $base -Force"
  if errorlevel 1 (
    echo [ERROR] Could not download Gradle. Check your internet connection and run this file again.
    pause
    exit /b 1
  )
)

call "%GRADLE_EXE%" --no-daemon clean build
if errorlevel 1 (
  echo.
  echo [ERROR] Build failed. Read the first compiler or dependency error above.
  pause
  exit /b 1
)

echo.
echo [SUCCESS] Build completed:
echo %CD%\build\libs\telly-client-1.0.9.jar
pause
