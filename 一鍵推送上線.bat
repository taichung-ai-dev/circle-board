@echo off
chcp 65001 >nul
set GIT="C:\Users\user\AppData\Local\hermes\tools\git-2.56.1+1-win32-x64\cmd\git.exe"
%GIT% add .
%GIT% commit -m "manual update"
%GIT% push
pause
