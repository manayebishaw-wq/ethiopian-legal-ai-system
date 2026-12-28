# Mizan — stop all local dev services
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\dev-stop.ps1

$root  = $PSScriptRoot | Split-Path
$pgBin = Join-Path $root "localdb\pgsql\bin"
$data  = Join-Path $root "localdb\data"

# Stop web (node) and backend (uvicorn)
Get-Process -ErrorAction SilentlyContinue |
    Where-Object { $_.ProcessName -eq "node" -and $_.MainWindowTitle -notmatch "Visual Studio" } |
    Stop-Process -Force -ErrorAction SilentlyContinue

Get-CimInstance Win32_Process -Filter "Name='python.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match "uvicorn" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

# Stop PostgreSQL
& "$pgBin\pg_ctl.exe" -D $data stop 2>&1

Write-Host "All services stopped." -ForegroundColor Green
