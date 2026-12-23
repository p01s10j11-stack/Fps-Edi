@echo off
title Bake de luz
cd /d "%~dp0bake"
where node >nul 2>nul || (echo Instale o Node.js em nodejs.org e abra de novo.& pause & exit /b)
if not exist node_modules call npm install
node bake.mjs
pause
