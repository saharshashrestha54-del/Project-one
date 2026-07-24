$ErrorActionPreference = "Stop"

Write-Host "Database Seeding Script" -ForegroundColor Cyan
Write-Host "======================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Resetting database..." -ForegroundColor Yellow
cd server
npx prisma migrate reset --force

if ($LASTEXITCODE -ne 0) {
    Write-Host "Migration failed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 2: Seeding test data..." -ForegroundColor Yellow
Write-Host ""

# Try to execute SQL directly
$env:PGPASSWORD = "postgres"

# Check if psql is available
$psqlPath = (Get-Command psql -ErrorAction SilentlyContinue).Source

if ($psqlPath) {
    Write-Host "Found psql at: $psqlPath" -ForegroundColor Green
    & psql -h localhost -p 5432 -U postgres -d payroll_db -f "../server/prisma/full-seed.sql"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "SUCCESS! Database seeded!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Login with:" -ForegroundColor Cyan
        Write-Host "  Email: rohit@gmail.com" -ForegroundColor White
        Write-Host "  Password: Saharsha1@" -ForegroundColor White
    } else {
        Write-Host "SQL execution failed" -ForegroundColor Red
    }
} else {
    Write-Host "psql not found. Using manual approach..." -ForegroundColor Yellow
    Write-Host "Run this command in PowerShell:" -ForegroundColor Yellow
    Write-Host 'psql -h localhost -p 5432 -U postgres -d payroll_db -f "server\prisma\full-seed.sql"' -ForegroundColor Cyan
}

$env:PGPASSWORD = ""
cd ..
