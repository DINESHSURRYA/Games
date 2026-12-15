@echo off
title 🎮 Devdas Plays — Chat Chaos TNT Tower Server
color 0C
cls

echo ============================================
echo   DEVDAS PLAYS — CHAT CHAOS TNT TOWER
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

echo [2/3] Starting local web server on port 8088...
echo       (This window must stay open while you play)
echo.

start "Chat Chaos TNT Tower Server" powershell.exe -ExecutionPolicy Bypass -NoExit -File "%~dp0server.ps1"

echo [3/3] Waiting for server to start...
timeout /t 2 /nobreak >nul

echo.
echo ============================================
echo   Opening Chat Chaos TNT Tower in browser...
echo   URL: http://localhost:8088
echo ============================================
echo.

start "" "http://localhost:8088/index.html"

echo  Game is running!
echo  Keep this window AND the PowerShell server window open.
echo  Close both windows to stop the game.
echo.
echo  If the browser didn't open, go to:
echo  http://localhost:8088/index.html
echo.
pause
