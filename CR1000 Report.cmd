@echo off
cd /d "%~dp0"
node analytics\view.cjs
if errorlevel 1 (
 echo Could not refresh. Check your SSH connection to Oracle.
 pause
 exit /b 1
)
start "" "work\analytics\CR1000.html"
