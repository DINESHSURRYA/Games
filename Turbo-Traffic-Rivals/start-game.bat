@echo off
title 🏎️ Devdas Plays — Turbo Traffic Rivals Server
color 0E
cls

echo ============================================
echo   DEVDAS PLAYS — TURBO TRAFFIC RIVALS
echo   Supercar & Superbike Highway Server...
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

echo [2/3] Starting local web server on port 8083...
echo       (This window must stay open while you play)
echo.

start "Turbo Traffic Rivals Server" powershell.exe -ExecutionPolicy Bypass -NoExit -File "%~dp0server.ps1"

echo [3/3] Waiting for server to start...
timeout /t 2 /nobreak >nul

echo.
echo ============================================
echo   Opening Turbo Traffic Rivals in browser...
echo   URL: http://localhost:8083
echo ============================================
echo.

start "" "http://localhost:8083/index.html"

echo  Game is running!
echo  Keep this window AND the PowerShell server window open.
echo  Close both windows to stop the game.
echo.
echo  If the browser didn't open, go to:
echo  http://localhost:8083/index.html
echo.
pause
