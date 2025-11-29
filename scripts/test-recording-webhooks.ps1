# Test Recording System Webhooks
# This script helps test webhook endpoints

param(
    [string]$BaseUrl = "http://localhost:3000",
    [string]$ApiKey = ""
)

Write-Host "🧪 Testing Recording System Webhooks" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Test reminder endpoint
Write-Host "Testing Reminder Endpoint..." -ForegroundColor Yellow
$reminderUrl = "$BaseUrl/api/v1/support/recordings/reminders"
$reminderHeaders = @{
    "Content-Type" = "application/json"
}

if ($ApiKey) {
    $reminderHeaders["X-API-Key"] = $ApiKey
}

try {
    $reminderBody = @{
        reminder_type = "before_deletion"
    } | ConvertTo-Json

    $reminderResponse = Invoke-RestMethod -Uri $reminderUrl -Method POST -Headers $reminderHeaders -Body $reminderBody
    Write-Host "  ✅ Reminder endpoint: OK" -ForegroundColor Green
    Write-Host "     Response: $($reminderResponse | ConvertTo-Json -Compress)" -ForegroundColor Gray
} catch {
    Write-Host "  ❌ Reminder endpoint: FAILED" -ForegroundColor Red
    Write-Host "     Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "Note: To test Twilio/Zoom webhooks, you'll need to:" -ForegroundColor Yellow
Write-Host "1. Use Twilio CLI or Zoom webhook tester" -ForegroundColor White
Write-Host "2. Configure webhooks in Twilio/Zoom console" -ForegroundColor White
Write-Host "3. Make actual calls/meetings to trigger webhooks" -ForegroundColor White
Write-Host ""


