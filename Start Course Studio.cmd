@echo off
cd /d "%~dp0"
if exist "Course Studio.exe" (start "" "%~dp0Course Studio.exe" & exit /b 0)
if exist "runtime\node.exe" (set "CS_NODE=%~dp0runtime\node.exe") else (set "CS_NODE=node")
if exist "app\scripts\desktop.mjs" ("%CS_NODE%" "app\scripts\desktop.mjs") else ("%CS_NODE%" "scripts\desktop.mjs")
pause
