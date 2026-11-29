@echo off
setlocal
cd /d "%~dp0"
if not exist "runtime\python.exe" goto missing
"runtime\python.exe" -B "app\bootstrap.py" %*
if errorlevel 1 pause
exit /b
:missing
echo Extract the entire Windows portable ZIP before launching.
pause
