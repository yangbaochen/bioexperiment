@echo off
cd /d "%~dp0"
set ASTRO_TELEMETRY_DISABLED=1
echo ==============================================
echo  生物制药实验流程导航 - 本地开发服务器
echo ==============================================
echo.
echo  启动成功后，请在浏览器打开：
echo    http://localhost:4321/
echo.
echo  停止服务：按 Ctrl+C，或直接关闭本窗口。
echo.
npm run dev
pause
