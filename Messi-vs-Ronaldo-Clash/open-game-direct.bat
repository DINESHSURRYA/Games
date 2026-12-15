@echo off
title ⚽ Messi vs Ronaldo Clash — Quick Open
cd /d "%~dp0"
echo Opening Messi vs Ronaldo Clash directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
