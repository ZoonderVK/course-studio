@echo off
cd /d "%~dp0"
if "%~1"=="" (echo Drag the OLD CourseStudio folder onto this file. Keep the old program stopped. & pause & exit /b 1)
"%~dp0runtime\node.exe" "%~dp0app\scripts\import-installation.mjs" "%~1"
pause
