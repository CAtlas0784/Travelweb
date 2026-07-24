@echo off
setlocal

cd /d "%~dp0apps\web"

set VITE_API_URL=http://127.0.0.1:4000
set VITE_DEMO_MODE=false

echo Starting frontend connected to backend...
echo.
echo Frontend: http://127.0.0.1:5173/
echo Backend:  http://127.0.0.1:4000
echo.
echo Keep this window open while using the website.
echo Press Ctrl+C to stop.
echo.

npm exec vite -- --host 127.0.0.1 --port 5173

pause
