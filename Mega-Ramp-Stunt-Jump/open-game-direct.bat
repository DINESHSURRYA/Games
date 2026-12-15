@echo off
title 🎮 Mega Ramp Stunt Jump — Quick Open
cd /d "%~dp0"
echo Opening Mega Ramp Stunt Jump directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
