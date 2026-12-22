@echo off
setlocal
cd /d "%~dp0"
set "GAME=%~1"
if not defined GAME set "GAME=%~dp0游戏"
if exist "%GAME%\游戏\爬塔杀.exe" set "GAME=%GAME%\游戏"
set "ELECTRON_RUN_AS_NODE="
set "NODE_OPTIONS="
set "NODE_EXTRA_CA_CERTS="
if not exist "%GAME%\爬塔杀.exe" goto :nofound
start "" /D "%GAME%" "%GAME%\爬塔杀.exe"
exit /b %errorlevel%
:nofound
echo 未找到 "%GAME%\爬塔杀.exe"。
echo 请保持启动游戏.bat 与游戏文件夹在同一目录，或传入包含爬塔杀.exe的目录。
pause
exit /b 1
