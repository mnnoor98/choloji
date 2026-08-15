param(
    [string]$DatabaseHost = 'localhost',
    [int]$DatabasePort = 5432,
    [string]$DatabaseName = 'chologi_db',
    [string]$DatabaseUser = 'postgres',
    [int]$RefreshSeconds = 20
)

$ErrorActionPreference = 'Stop'

if (-not $env:PGPASSWORD) {
    throw 'Set PGPASSWORD in the current session before starting the demo live fleet.'
}

$psql = 'C:\Program Files\PostgreSQL\18\bin\psql.exe'
$seed = Join-Path $PSScriptRoot '..\database\003_nearby_demo_fleet.sql'

while ($true) {
    & $psql -h $DatabaseHost -p $DatabasePort -U $DatabaseUser -d $DatabaseName -v ON_ERROR_STOP=1 -f $seed | Out-Null
    Start-Sleep -Seconds $RefreshSeconds
}
