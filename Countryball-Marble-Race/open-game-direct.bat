@echo off
title 🎮 Countryball Marble Race — Quick Open
cd /d "%~dp0"
echo Opening Countryball Marble Race directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
