@echo off
setlocal
title CholoJai Stopper

pushd "%~dp0"

echo.
echo ========================================
echo        Stopping CholoJai Services
echo ========================================
echo.

echo [1/6] Stopping CholoJai API...
call :stop_window "CholoJai API - localhost:5000"

echo [2/6] Stopping CholoJai Worker...
call :stop_window "CholoJai Worker"

echo [3/6] Stopping Mobile frontend...
call :stop_window "CholoJai Mobile - localhost:4200"

echo [4/6] Stopping Admin frontend...
call :stop_window "CholoJai Admin - localhost:4201"

echo [5/6] Stopping GPS Simulator...
call :stop_window "CholoJai GPS Simulator"

rem Window titles can be changed by npm or dotnet after startup. Clear only the
rem three TCP ports reserved by the CholoJai launcher as a safe fallback.
call :stop_port 5000
call :stop_port 4200
call :stop_port 4201

echo [6/6] Stopping Docker services...
where docker >nul 2>&1
if errorlevel 1 if exist "C:\Program Files\Docker\Docker\resources\bin\docker.exe" (
    set "PATH=C:\Program Files\Docker\Docker\resources\bin;%PATH%"
)

where docker >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Docker was not found. Application windows were stopped, but Docker services were not changed.
) else (
    docker compose down
    if errorlevel 1 (
        echo [WARNING] Docker services could not be stopped. Docker Desktop may not be running.
    ) else (
        echo Docker services stopped. Database and object-storage data were preserved.
    )
)

echo.
echo CholoJai stop sequence completed.
popd
endlocal
exit /b 0

:stop_window
taskkill /FI "WINDOWTITLE eq *%~1*" /T /F >nul 2>&1
if errorlevel 1 (
    echo   Not running: %~1
) else (
    echo   Stopped: %~1
)
exit /b 0

:stop_port
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%~1 .*LISTENING"') do (
    taskkill /PID %%P /T /F >nul 2>&1
    if not errorlevel 1 echo   Cleared CholoJai port %~1 ^(PID %%P^)
)
exit /b 0
