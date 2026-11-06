@echo off
cd /d "%~dp0"
if "%~1"=="" (echo Drag the EXISTING CourseStudio folder onto this file in the NEW archive. & pause & exit /b 1)
"%~dp0runtime\node.exe" "%~dp0app\scripts\apply-offline-update.mjs" "%~1"
pause
