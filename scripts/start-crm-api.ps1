# Start CRM FastAPI service (PowerShell)

Write-Host "🚀 Starting CRM FastAPI Service..." -ForegroundColor Cyan
Write-Host ""

Set-Location services\crm-api

# Check if virtual environment exists
if (-not (Test-Path "venv")) {
    Write-Host "📦 Creating virtual environment..." -ForegroundColor Yellow
    python -m venv venv
}

# Activate virtual environment
Write-Host "🔌 Activating virtual environment..." -ForegroundColor Yellow
& .\venv\Scripts\Activate.ps1

# Install dependencies
Write-Host "📥 Installing dependencies..." -ForegroundColor Yellow
pip install -r requirements.txt

# Start service
Write-Host "✅ Starting FastAPI service on port 8001..." -ForegroundColor Green
Write-Host ""
uvicorn main:app --host 0.0.0.0 --port 8001 --reload

