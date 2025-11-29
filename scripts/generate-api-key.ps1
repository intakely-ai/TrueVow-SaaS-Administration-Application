# Generate Secure API Key for Recording System Cron Job
# This generates a cryptographically secure random key

Write-Host "🔑 Generating Secure API Key" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

# Generate 32-byte random key (64 hex characters)
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$apiKey = [System.BitConverter]::ToString($bytes).Replace("-", "").ToLower()

Write-Host "Generated API Key:" -ForegroundColor Green
Write-Host $apiKey -ForegroundColor Yellow
Write-Host ""
Write-Host "Add to .env.local:" -ForegroundColor Cyan
Write-Host "RECORDING_CRON_API_KEY=$apiKey" -ForegroundColor White
Write-Host ""
Write-Host "Use this key in your cron job configuration:" -ForegroundColor Cyan
Write-Host "Header: X-API-Key: $apiKey" -ForegroundColor White
Write-Host ""


