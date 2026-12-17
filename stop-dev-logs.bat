@echo off
cd /d "%~dp0"

echo Stopping Dev Logs...
call npx pm2 stop dev-logs
call npx pm2 delete dev-logs
echo Done.
pause
