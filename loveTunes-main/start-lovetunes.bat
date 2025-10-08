@echo off
title LoveTunes Startup
color 0A
echo.
echo  ██╗      ██████╗ ██╗   ██╗███████╗████████╗██╗   ██╗███╗   ██╗███████╗███████╗
echo  ██║     ██╔═══██╗██║   ██║██╔════╝╚══██╔══╝██║   ██║████╗  ██║██╔════╝██╔════╝
echo  ██║     ██║   ██║██║   ██║█████╗     ██║   ██║   ██║██╔██╗ ██║█████╗  ███████╗
echo  ██║     ██║   ██║╚██╗ ██╔╝██╔══╝     ██║   ██║   ██║██║╚██╗██║██╔══╝  ╚════██║
echo  ███████╗╚██████╔╝ ╚████╔╝ ███████╗   ██║   ╚██████╔╝██║ ╚████║███████╗███████║
echo  ╚══════╝ ╚═════╝   ╚═══╝  ╚══════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═══╝╚══════╝╚══════╝
echo.
echo  🎵 Where Love and Music Sync - Local Development 🎵
echo.
echo [1/3] Starting Socket.IO Server...
start "LoveTunes Server" cmd /k "node ./server/server.js"
timeout /t 2 /nobreak >nul

echo [2/3] Starting Next.js Frontend...
start "LoveTunes Frontend" cmd /k "npm run dev"
timeout /t 2 /nobreak >nul

echo [3/3] Opening Browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000

echo.
echo ✅ LoveTunes is starting up!
echo 📱 Frontend: http://localhost:3000
echo 🔌 Server: http://localhost:3001
echo.
echo 💡 Tip: Wait 5-10 seconds for servers to fully load
echo 🔄 If page doesn't load, refresh your browser
echo.
echo Press any key to close this launcher...
pause >nul