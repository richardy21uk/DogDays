@echo off
rem Makes the DogDays Windows version in desktop\dist\DogDays-win. Needs Node.js 22 or newer: https://nodejs.org
cd /d "%~dp0.."
where node >nul 2>nul || (echo Install Node.js from https://nodejs.org first, then run this again. & pause & exit /b 1)
call npm install || (pause & exit /b 1)
cd desktop
call npm install || (pause & exit /b 1)
node build.mjs win || (pause & exit /b 1)
echo.
echo Done. The game is in desktop\dist\DogDays-win\DogDays.exe
pause
