@echo off
cd /d "C:\Users\IT PC\Desktop\running system\dev_logs"
if not exist "server.mjs" (
  echo Could not find the Dev Logs folder:
  echo C:\Users\IT PC\Desktop\running system\dev_logs
  pause
  exit /b 1
)
node server.mjs
pause
