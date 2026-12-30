@echo off
cd /d "%~dp0"
python analytics\connect.py
if not errorlevel 1 echo Open Dashboards in Datadog US5 to check the metrics.
pause
