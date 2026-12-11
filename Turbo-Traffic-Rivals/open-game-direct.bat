@echo off
title 🏎️ Turbo Traffic Rivals — Quick Open
cd /d "%~dp0"
echo Opening Turbo Traffic Rivals directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
