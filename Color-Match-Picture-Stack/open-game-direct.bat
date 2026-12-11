@echo off
title 🎮 Devdas Plays — Quick Open
cd /d "%~dp0"
echo Opening game directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul

