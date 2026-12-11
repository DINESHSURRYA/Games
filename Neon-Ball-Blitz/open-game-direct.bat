@echo off
title ⚡ Neon Ball Blitz — Quick Open
cd /d "%~dp0"
echo Opening Neon Ball Blitz directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
