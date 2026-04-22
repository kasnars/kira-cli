@echo off
echo ============================================
echo  Kira CLI Test Script
echo ============================================
echo.

echo [1/5] Checking Node.js version...
node --version
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    pause
    exit /b 1
)
echo.

echo [2/5] Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo.

echo [3/5] Linking package globally...
call npm link
if errorlevel 1 (
    echo WARNING: npm link failed, but you can still run with: node bin\kira
)
echo.

echo [4/5] Testing modules...
node test-config.js
if errorlevel 1 (
    echo ERROR: Configuration test failed
    pause
    exit /b 1
)
echo.

echo [5/5] Module loading test...
node -e "var index = require('./src/index.js'); var ai = require('./src/core/ai'); var ssh = require('./src/core/ssh-client'); console.log('All modules loaded successfully');"
if errorlevel 1 (
    echo ERROR: Module loading test failed
    pause
    exit /b 1
)
echo.

echo ============================================
echo  All tests passed!
echo ============================================
echo.
echo To start Kira CLI, run: kira
echo Or: node bin\kira
echo.
pause
