@echo off
setlocal

cd /d "%~dp0apps\api"

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Created apps\api\.env from .env.example
  echo.
  echo IMPORTANT:
  echo Edit apps\api\.env and set DATABASE_URL to your PostgreSQL database.
  echo Example:
  echo DATABASE_URL="postgresql://postgres:postgres@localhost:5432/uthai_travel"
  echo.
  pause
)

echo Installing/generating Prisma client and applying database schema...
echo.
npm run db:migrate
if errorlevel 1 (
  echo.
  echo Backend setup failed. Check DATABASE_URL in apps\api\.env and make sure PostgreSQL is running.
  pause
  exit /b 1
)

echo.
echo Seeding tourist attractions...
echo.
npm run db:seed
if errorlevel 1 (
  echo.
  echo Seed failed. Check the error above.
  pause
  exit /b 1
)

echo.
echo Starting PostgreSQL backend API...
echo API URL: http://127.0.0.1:4000
echo Health:  http://127.0.0.1:4000/health
echo.
echo Keep this window open while using the backend.
echo Press Ctrl+C to stop.
echo.

npm run dev

pause
