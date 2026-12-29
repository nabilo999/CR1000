@echo off
cd /d "%~dp0"
title CR1000 local archive
echo Open http://127.0.0.1:4992/ in your browser.
echo Keep this window open while using the archive.
start "" "http://127.0.0.1:4992/"
node serve.cjs

