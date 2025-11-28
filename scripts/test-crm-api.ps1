# Test CRM FastAPI service (PowerShell)

Write-Host "🧪 Testing CRM FastAPI Service..." -ForegroundColor Cyan
Write-Host ""

Set-Location services\crm-api

# Activate virtual environment if it exists
if (Test-Path "venv") {
    & .\venv\Scripts\Activate.ps1
}

# Run test client
python test_client.py

