@echo off
setlocal

cd /d "%~dp0apps\api"

echo Starting DEMO backend API...
echo API URL: http://127.0.0.1:4000
echo Health:  http://127.0.0.1:4000/health
echo.
echo This demo backend uses memory only. No PostgreSQL needed.
echo Data resets when this window closes.
echo.
echo Keep this window open while using the backend.
echo Press Ctrl+C to stop.
echo.

npm run dev:demo

pause
