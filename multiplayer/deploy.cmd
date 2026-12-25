@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo   UNO multiplayer worker deploy
echo ============================================
echo.

rem --- make sure "node" is on PATH (WorkBuddy bundles its own node) ---
where node >nul 2>&1
if errorlevel 1 (
  for /d %%D in ("%USERPROFILE%\.workbuddy-ai\binaries\node\versions\*") do (
    if exist "%%D\node.exe" set "PATH=%%D;%PATH%"
  )
)
if errorlevel 1 if exist "C://Program Files//nodejs//node.exe" set "PATH=C://Program Files\nodejs;%PATH%"
where node >nul 2>&1
if errorlevel 1 (
  echo [x] node.exe not found. Install Node.js or run this from WorkBuddy terminal.
  pause
  exit /b 1
)

set "WR=node_modules\.bin\wrangler.cmd"
if not exist "%WR%" set "WR=npx --yes wrangler@4"
call %WR% whoami 2>&1 | findstr /i "not authenticated" >nul
if not errorlevel 1 (
  echo [1/2] Not logged in. Opening browser for Cloudflare login...
  echo       Please finish authorization in the browser, then come back here.
  call %WR% login
) else (
  echo [1/2] Already logged in.
)
echo.
echo [2/2] Deploying worker to Cloudflare...
call %WR% deploy
echo.
echo ============================================
echo   Finished. Exit code: %errorlevel%
echo ============================================
pause
