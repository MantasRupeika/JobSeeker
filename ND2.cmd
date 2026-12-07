@echo off
setlocal
set "ND2_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if exist "%ND2_NODE%" goto run
set "ND2_NODE="
for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined ND2_NODE set "ND2_NODE=%%N"
if not defined ND2_NODE (
  echo Nerastas Node.js. Reikia Node.js 24.22.3.
  exit /b 1
)
:run
"%ND2_NODE%" "%~dp0nd2\paprastai.cjs" %*
set "ND2_RESULT=%errorlevel%"
if "%~1"=="" pause
exit /b %ND2_RESULT%
