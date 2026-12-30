@echo off
setlocal
cd /d "%~dp0"
title CR1000 - Cloudflare Pages sign-in
set WRANGLER_HIDE_BANNER=true
set WRANGLER_SEND_METRICS=false
echo Sign in to a free Cloudflare account. This does not create or publish a site.
node --use-system-ca node_modules/wrangler/bin/wrangler.js login --scopes account:read user:read pages:write
if errorlevel 1 (
  echo Login did not complete. Do not share tokens or the browser callback URL.
) else (
  echo Sign-in complete. You can close this window.
)
pause
