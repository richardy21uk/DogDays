@echo off
setlocal
cd /d "%~dp0"
title DogDays Sound Maker
set "UV_INSTALL_DIR=%~dp0tools"
set "UV_NO_MODIFY_PATH=1"
set "UV_PYTHON_INSTALL_DIR=%~dp0tools\python"
set "HF_HUB_DISABLE_SYMLINKS_WARNING=1"
set "UV=%~dp0tools\uv.exe"
if exist "tools\ready.txt" goto login
echo First run: downloading Python and PyTorch. This is several GB.
if not exist "%UV%" powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
if not exist "%UV%" goto fail
if not exist ".venv\Scripts\python.exe" "%UV%" venv --python 3.11 .venv
if errorlevel 1 goto fail
"%UV%" pip install --python .venv\Scripts\python.exe torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cu128
if errorlevel 1 goto fail
"%UV%" pip install --python .venv\Scripts\python.exe -r requirements.txt
if errorlevel 1 goto fail
echo ok> "tools\ready.txt"
:login
".venv\Scripts\python.exe" -c "import sys,huggingface_hub as h;sys.exit(0 if h.get_token() else 1)"
if not errorlevel 1 goto run
echo.
echo Paste your Hugging Face token here (READ ME.txt, step 1). It stays on this computer.
".venv\Scripts\huggingface-cli.exe" login
if errorlevel 1 goto fail
:run
".venv\Scripts\python.exe" make_sounds.py
if errorlevel 1 goto fail
start "" "%~dp0sfx"
pause
exit /b 0
:fail
echo.
echo It stopped before finishing. If the text above doesn't tell you why, copy it and send it to Claude.
pause
exit /b 1
