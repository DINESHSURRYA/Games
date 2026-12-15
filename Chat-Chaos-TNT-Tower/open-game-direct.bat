@echo off
title 🎮 Chat Chaos TNT Tower — Quick Open
cd /d "%~dp0"
echo Opening Chat Chaos TNT Tower directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
