@echo off
setlocal
title Devdas Plays -- 24/7 Overnight Auto-Stream Server
color 0B
cd /d "%~dp0"

set "MINUTES=10"
set "PORT=8000"
set "EXTRA_ARGS="

if not "%~1"=="" set "MINUTES=%~1"
if /I "%~2"=="shuffle" set "EXTRA_ARGS=-Shuffle"
if /I "%~1"=="shuffle" (
    set "MINUTES=10"
    set "EXTRA_ARGS=-Shuffle"
)

echo ================================================================
echo   DEVDAS PLAYS -- 24/7 OVERNIGHT AUTO-STREAM LAUNCHER
echo ================================================================
echo   Starting unified game server in this terminal...
echo   Auto Mode       : ON (All 11 games)
echo   Screen Mode     : FULL ENTIRE SCREEN (F11 + 100%% Game Canvas)
echo   Game Switch     : Every %MINUTES% minute(s)
echo   Modes ^& Themes  : Auto-cycling continuously
echo   Press Ctrl+C in this terminal to stop the server.
echo ================================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0stream-server.ps1" -Port %PORT% -Minutes %MINUTES% %EXTRA_ARGS%

if errorlevel 1 (
    echo.
    echo [ERROR] Server exited with error code %errorlevel%.
    pause
)
endlocal
