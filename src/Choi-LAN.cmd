@echo off
setlocal
chcp 65001 >nul
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Cần cài Node.js 18 trở lên trên máy chủ. Tải tại https://nodejs.org/
  pause
  exit /b 1
)
node.exe "%~dp0lan.mjs"
if errorlevel 1 pause
