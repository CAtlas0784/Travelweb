@echo off
setlocal

cd /d "%~dp0apps\web"

echo Starting Uthai Thani AI Travel Assistant frontend...
echo.
echo Open this URL in your browser:
echo http://127.0.0.1:5173/
echo.
echo Keep this window open while using the website.
echo Press Ctrl+C to stop the server.
echo.

npm exec vite -- --host 127.0.0.1 --port 5173

pause
