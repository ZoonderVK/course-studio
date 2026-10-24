@echo off
cd /d "%~dp0"
if "%~1"=="" (echo Drag NEW extracted CourseStudio folder here. & pause & exit /b 1)
"%~dp0runtime\node.exe" "app\scripts\update-portable.mjs" "%~1"
pause
