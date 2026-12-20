@echo off
rem 银行人内容运营平台 - 一键启动本地服务并打开浏览器
cd /d "%~dp0app"
if not exist node_modules (
  echo Installing dependencies, please wait...
  call npm install
)
start "" cmd /c "timeout /t 4 /nobreak >nul & start "" http://127.0.0.1:5174/"
echo.
echo Starting dev server at http://127.0.0.1:5174
echo Keep this window open while using the platform. Close it to stop the server.
echo.
call npm run dev -- --port 5174 --strictPort
