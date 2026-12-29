@echo off
cd /d "%~dp0"
title CR1000 - Firebase sign-in only
echo This signs you in locally. It does not publish the site.
call npm.cmd run login
if errorlevel 1 (
  echo Sign-in did not complete. Keep this window open to read the error.
) else (
  echo You can close this window. Only share your Firebase project ID.
)
pause
