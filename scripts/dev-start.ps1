# Mizan — Local Development Startup (PostgreSQL + Alembic + FastAPI + Next.js)
$ErrorActionPreference = "Continue"
$root   = $PSScriptRoot | Split-Path
$pgBin  = Join-Path $root "localdb\pgsql\bin"
$data   = Join-Path $root "localdb\data"
$venvPy = Join-Path $root "backend\.venv\Scripts\python.exe"
$alembicExe = Join-Path $root "backend\.venv\Scripts\alembic.exe"

Write-Host "== Mizan Ethiopian Legal AI Startup ==" -ForegroundColor Cyan

# 1. PostgreSQL (port 5432)
$ready = & "$pgBin\pg_isready.exe" -h localhost -p 5432 2>&1
if ($ready -notmatch "accepting connections") {
    Write-Host "Starting PostgreSQL on port 5432..." -ForegroundColor Yellow
    & "$pgBin\pg_ctl.exe" -D $data -o "-p 5432 -c listen_addresses=localhost" -l "$root\localdb\pg.log" start
    Start-Sleep -Seconds 3
} else {
    Write-Host "PostgreSQL already running on port 5432" -ForegroundColor Green
}

# 2. Run Alembic migrations
Write-Host "Applying database migrations..." -ForegroundColor Yellow
Push-Location "$root\backend"
& $alembicExe upgrade head
Pop-Location

# 3. FastAPI Backend (port 8000)
$health = $false
try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $health = $true }
} catch {}
if (-not $health) {
    Write-Host "Starting FastAPI backend on port 8000..." -ForegroundColor Yellow
    Start-Process -FilePath $venvPy `
        -ArgumentList "-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000" `
        -WorkingDirectory "$root\backend" -WindowStyle Minimized
    Start-Sleep -Seconds 4
} else {
    Write-Host "Backend already running" -ForegroundColor Green
}

# 4. Next.js Web (port 3000)
$webUp = $false
try {
    $r = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $webUp = $true }
} catch {}
if (-not $webUp) {
    Write-Host "Starting Next.js web on port 3000..." -ForegroundColor Yellow
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c","cd /d `"$root\web`" && npm run dev" -WindowStyle Minimized
} else {
    Write-Host "Web already running" -ForegroundColor Green
}

Write-Host ""
Write-Host "  Web UI     http://localhost:3000" -ForegroundColor Green
Write-Host "  API Docs   http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "  Admin      admin@legal.et / ChangeMe123!" -ForegroundColor Green
