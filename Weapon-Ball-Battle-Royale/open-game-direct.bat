@echo off
title 🎮 Weapon Ball Battle Royale — Quick Open
cd /d "%~dp0"
echo Opening Weapon Ball Battle Royale directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
