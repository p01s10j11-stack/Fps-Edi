@echo off
title Arena dos Ovos
cd /d "%~dp0"
set PY=
where python >nul 2>nul && set PY=python
where py >nul 2>nul && set PY=py
if not defined PY (echo Instale o Python em python.org e abra este arquivo de novo.& pause & exit /b)
rem Libera o celular no firewall: pede permissao so na primeira vez
netsh advfirewall firewall show rule name="Arena dos Ovos" >nul 2>&1 || powershell -NoProfile -Command "Start-Process netsh -Verb RunAs -Wait -ArgumentList 'advfirewall firewall add rule name=\"Arena dos Ovos\" dir=in action=allow protocol=TCP localport=8000 profile=private remoteip=localsubnet'"
start "" msedge --app=http://localhost:8000
%PY% servidor\server.py
pause
