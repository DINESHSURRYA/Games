@echo off
title 🎮 Ring Escape Ball Battle — Quick Open
cd /d "%~dp0"
echo Opening Ring Escape Ball Battle directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
