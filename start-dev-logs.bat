@echo off
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH.
  pause
  exit /b 1
)

if not exist "node_modules\pm2" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

if not exist ".next\BUILD_ID" (
  echo Building app first...
  call npm run build
  if errorlevel 1 (
    echo Build failed.
    pause
    exit /b 1
  )
)

echo Starting Dev Logs with PM2...
call npx pm2 start ecosystem.config.cjs
if errorlevel 1 (
  echo PM2 start failed.
  pause
  exit /b 1
)

call npx pm2 save
echo.
echo Dev Logs is running in the background.
echo Open http://localhost:3000
echo.
call npx pm2 status
pause
