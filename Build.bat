@echo off
setlocal

cd /d "%~dp0"

echo Checking Uthai Thani AI Travel Assistant before public test...
echo.

if not exist "node_modules" (
  echo node_modules not found. Installing dependencies first...
  call npm install
  if errorlevel 1 goto failed
)

echo 1/4 Validate Prisma schema
call npm exec prisma -- validate --schema apps/api/prisma/schema.prisma
if errorlevel 1 goto failed

echo.
echo 2/4 Type-check frontend
call npx tsc -p apps/web/tsconfig.json --noEmit
if errorlevel 1 goto failed

echo.
echo 3/4 Type-check demo backend
call npx tsc --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --esModuleInterop --skipLibCheck --types node --noEmit apps/api/src/demo-server.ts
if errorlevel 1 goto failed

echo.
echo 4/4 Build frontend production files
call npm run build -w apps/web
if errorlevel 1 goto failed

echo.
echo Build checks passed.
echo.
echo Notes:
echo - This checks frontend production build and demo backend.
echo - Production backend with Prisma still needs DATABASE_URL and prisma generate/migrate.
echo - Ignored files like node_modules, .env, dist, logs will not be committed.
echo.
pause
exit /b 0

:failed
echo.
echo Build failed. Read the error above.
pause
exit /b 1
