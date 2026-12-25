@echo off
rem Uploads the Windows depot only. For the Linux/SteamOS depot use upload.sh in WSL or Linux
rem (Windows cannot keep the Linux executable flag). steamcmd asks for the password itself.
rem   steampipe\upload_windows.bat <steam_login>
if "%~1"=="" ( echo usage: %0 ^<steam_login^> & exit /b 1 )
cd /d "%~dp0"
if not exist "..\dist\steam\ImNewToCasino-win32-x64\ImNewToCasino.exe" ( echo Build first: npm run release:all & exit /b 1 )
if "%STEAMCMD%"=="" set STEAMCMD=steamcmd.exe
"%STEAMCMD%" +login %1 +run_app_build "%cd%\app_build_5970560_windows_only.vdf" +quit
