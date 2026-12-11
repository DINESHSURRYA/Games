@echo off
title ⚡ Devdas Plays — Neon Ball Blitz Server
color 0B
cls

echo ============================================
echo   DEVDAS PLAYS — NEON BALL BLITZ
echo   Game Server Starting...
echo ============================================
echo.

cd /d "%~dp0"

echo [1/3] Checking PowerShell...
powershell -Command "Write-Host 'PowerShell OK'" 2>nul
if %errorlevel% neq 0 (
    echo ERROR: PowerShell not found!
    pause
    exit /b 1
)

echo [2/3] Starting local web server on port 8082...
echo       (This window must stay open while you play)
echo.

start "Neon Ball Blitz Server" powershell.exe -ExecutionPolicy Bypass -NoExit -File "%~dp0server.ps1"

echo [3/3] Waiting for server to start...
timeout /t 2 /nobreak >nul

echo.
echo ============================================
echo   Opening Neon Ball Blitz in your browser...
echo   URL: http://localhost:8082
echo ============================================
echo.

start "" "http://localhost:8082/index.html"

echo  Game is running!
echo  Keep this window AND the PowerShell server window open.
echo  Close both windows to stop the game.
echo.
echo  If the browser didn't open, go to:
echo  http://localhost:8082/index.html
echo.
pause
