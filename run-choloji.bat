@echo off
setlocal
title CholoJai Launcher

pushd "%~dp0"

where docker >nul 2>&1
if errorlevel 1 if exist "C:\Program Files\Docker\Docker\resources\bin\docker.exe" (
    set "PATH=C:\Program Files\Docker\Docker\resources\bin;%PATH%"
)

if /I "%~1"=="stop" goto :stop

echo.
echo ========================================
echo       CholoJai Development Launcher
echo ========================================
echo.

call :require docker "Docker Desktop"
if errorlevel 1 goto :failed
call :require dotnet ".NET SDK"
if errorlevel 1 goto :failed
call :require node "Node.js"
if errorlevel 1 goto :failed
call :require npm "npm"
if errorlevel 1 goto :failed

if not exist ".env" (
    copy /Y ".env.example" ".env" >nul
    echo [ACTION REQUIRED] A new .env file was created.
    echo Replace the placeholder passwords and secrets, save it, then run this file again.
    start "CholoJai Environment" notepad ".env"
    goto :failed
)

findstr /C:"replace-with-local-only" ".env" >nul
if not errorlevel 1 (
    echo [ACTION REQUIRED] .env still contains placeholder secrets.
    echo Replace them, save the file, then run this file again.
    start "CholoJai Environment" notepad ".env"
    goto :failed
)

echo [1/8] Checking Docker Desktop...
docker info >nul 2>&1
if errorlevel 1 (
    if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
        echo Docker Desktop is not running. Starting it now...
        start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        echo Waiting for Docker Desktop to become ready...
        for /L %%I in (1,1,60) do (
            docker info >nul 2>&1 && goto :docker_ready
            timeout /t 2 /nobreak >nul
        )
    )
    echo [ERROR] Docker Desktop could not be started.
    goto :failed
)
:docker_ready

echo [2/8] Starting PostgreSQL, Redis, and object storage...
docker compose up -d
if errorlevel 1 goto :failed

echo [3/8] Restoring the .NET backend...
dotnet restore
if errorlevel 1 goto :failed

echo [4/8] Installing application dependencies when needed...
if not exist "apps\mobile\node_modules" call npm --prefix apps/mobile ci
if errorlevel 1 goto :failed
if not exist "apps\admin-web\node_modules" call npm --prefix apps/admin-web ci
if errorlevel 1 goto :failed
if not exist "apps\gps-simulator\node_modules" call npm --prefix apps/gps-simulator ci
if errorlevel 1 goto :failed

echo [5/8] Building the GPS simulator...
call npm --prefix apps/gps-simulator run build
if errorlevel 1 goto :failed

echo [6/8] Starting the backend services...
start "CholoJai API - localhost:5000" cmd /k "dotnet run --project src\CholoJai.Api"
start "CholoJai Worker" cmd /k "dotnet run --project src\CholoJai.Worker"

echo [7/8] Starting the frontend applications...
start "CholoJai Mobile - localhost:4200" cmd /k "npm --prefix apps/mobile start"
start "CholoJai Admin - localhost:4201" cmd /k "npm --prefix apps/admin-web start -- --port 4201"

echo [8/8] Starting the GPS simulator and opening the applications...
start "CholoJai GPS Simulator" cmd /k "npm --prefix apps/gps-simulator start"
start "" cmd /c "timeout /t 10 /nobreak >nul & start http://localhost:4200 & start http://localhost:4201"

echo.
echo CholoJai is starting in separate windows.
echo Mobile:        http://localhost:4200
echo Admin:         http://localhost:4201
echo API:           http://localhost:5000
echo MinIO console: http://localhost:9001
echo Worker:        running in a separate terminal
echo GPS simulator: running in a separate terminal
echo.
echo To stop Docker services later, run:
echo     run-choloji.bat stop
echo Close the API, Mobile, and Admin windows with Ctrl+C.
goto :success

:stop
where docker >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker command was not found.
    echo Install Docker Desktop, or add Docker to PATH and open a new terminal.
    echo No Docker service was stopped.
    goto :stop_failed
)
echo Stopping CholoJai Docker services...
docker compose down
if errorlevel 1 goto :stop_failed
echo Docker services stopped. Database data was preserved.
goto :success

:stop_failed
echo.
echo CholoJai Docker services could not be stopped.
popd
pause
exit /b 1

:require
where %~1 >nul 2>&1
if errorlevel 1 (
    echo [ERROR] %~2 is not installed or is not available in PATH.
    exit /b 1
)
exit /b 0

:failed
echo.
echo CholoJai could not be started. Fix the message above and run this file again.
popd
pause
exit /b 1

:success
popd
endlocal
exit /b 0
