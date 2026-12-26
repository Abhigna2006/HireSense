@echo off
cd /d "%~dp0"
if not exist node_modules\pdfjs-dist\build\pdf.mjs call npm.cmd ci --ignore-scripts --omit=optional
start "" /b powershell -NoProfile -Command "Start-Sleep 2; Start-Process http://127.0.0.1:4180"
node server.js
pause
