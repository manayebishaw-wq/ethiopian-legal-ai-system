# Automated PostgreSQL Backup Script (Windows / LocalDB or Docker)
param(
    [string]$DbHost = "localhost",
    [int]$DbPort = 5432,
    [string]$DbName = "legal",
    [string]$DbUser = "legal",
    [int]$KeepDays = 14
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot | Split-Path
$backupDir = Join-Path $root "database\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$pgDump = Join-Path $root "localdb\pgsql\bin\pg_dump.exe"
if (-not (Test-Path $pgDump)) {
    $pgDump = "pg_dump"
}

$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $backupDir "${DbName}_${stamp}.sql"

& $pgDump -h $DbHost -p $DbPort -U $DbUser -d $DbName --no-owner --no-acl -f $outFile
if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed with exit code $LASTEXITCODE"
}

Get-ChildItem -Path $backupDir -Filter "${DbName}_*.sql" |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } |
    Remove-Item -Force

Write-Host "Backup completed: $outFile" -ForegroundColor Green
