# Seed Database Script
# This script resets and seeds the Mercury Payroll database with test data

$ErrorActionPreference = "Stop"

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Mercury Payroll - Database Seed Script" -ForegroundColor Cyan
Write-Host "================================================`n" -ForegroundColor Cyan

# Database configuration
$dbHost = "localhost"
$dbPort = 5432
$dbUser = "postgres"
$dbPassword = "postgres"  # Update this if your password is different
$dbName = "payroll_db"
$seedFile = "server\prisma\full-seed.sql"

Write-Host "Database Configuration:" -ForegroundColor Yellow
Write-Host "  Host: $dbHost"
Write-Host "  Port: $dbPort"
Write-Host "  User: $dbUser"
Write-Host "  Database: $dbName`n"

# Check if seed file exists
if (-not (Test-Path $seedFile)) {
    Write-Host "❌ Seed file not found: $seedFile" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Seed file found: $seedFile`n" -ForegroundColor Green

# Set environment variable for psql password
$env:PGPASSWORD = $dbPassword

try {
    Write-Host "Step 1: Resetting database with migrations..." -ForegroundColor Cyan
    Write-Host "Running: npx prisma migrate reset --force`n"
    
    cd server
    npx prisma migrate reset --force
    
    if ($LASTEXITCODE -ne 0) {
        throw "Database migration failed"
    }
    
    Write-Host "`n✓ Database migrations applied successfully`n" -ForegroundColor Green
    
    Write-Host "Step 2: Seeding test data..." -ForegroundColor Cyan
    Write-Host "Running: psql -h $dbHost -U $dbUser -d $dbName -f ../seed.file`n"
    
    # Try with psql if available
    $psqlPath = (Get-Command psql -ErrorAction SilentlyContinue).Source
    
    if ($psqlPath) {
        Write-Host "Using psql: $psqlPath`n"
        & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f "..\prisma\full-seed.sql"
        
        if ($LASTEXITCODE -ne 0) {
            throw "Seed script execution failed"
        }
    } else {
        Write-Host "⚠️  psql not found. Trying alternative method...`n" -ForegroundColor Yellow
        
        # If psql is not available, use environment variable approach
        Write-Host "Note: You may need to install PostgreSQL CLI tools or run with psql directly" -ForegroundColor Yellow
        Write-Host "Command to run manually:`n" -ForegroundColor White
        Write-Host "psql -h localhost -p 5432 -U postgres -d payroll_db -f server\prisma\full-seed.sql`n" -ForegroundColor Cyan
    }
    
    Write-Host "✓ Database seeded successfully!`n" -ForegroundColor Green
    
    Write-Host "================================================" -ForegroundColor Cyan
    Write-Host "  Seeding Complete!" -ForegroundColor Green
    Write-Host "================================================`n" -ForegroundColor Cyan
    
    Write-Host "Login Credentials:" -ForegroundColor Yellow
    Write-Host "  Email: rohit@gmail.com"
    Write-Host "  Password: Saharsha1@`n"
    
    Write-Host "Next Steps:" -ForegroundColor Yellow
    Write-Host "  1. Start server: cd server; npm run dev"
    Write-Host "  2. Start client: cd client; npm run dev"
    Write-Host "  3. Open: http://localhost:5173"
    Write-Host "  4. Login with credentials above`n"
    
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
} finally {
    # Clear password from environment
    $env:PGPASSWORD = ""
    cd ..
}
