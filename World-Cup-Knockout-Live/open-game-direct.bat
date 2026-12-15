@echo off
title World Cup Knockout Live — Quick Open
cd /d "%~dp0"
echo Opening World Cup Knockout Live directly in browser...
start "" "%~dp0index.html"
echo Done! Game should open in your browser now.
timeout /t 3 /nobreak >nul
