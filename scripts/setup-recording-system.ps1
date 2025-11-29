# Setup Recording System - PowerShell Script
# This script helps verify and configure the recording system

Write-Host "📞 TrueVow Recording System Setup" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check if migration file exists
$migrationFile = "supabase\migrations\028_truevow_customer_interaction_recording.sql"
if (Test-Path $migrationFile) {
    Write-Host "✅ Migration file found: $migrationFile" -ForegroundColor Green
} else {
    Write-Host "❌ Migration file not found: $migrationFile" -ForegroundColor Red
    exit 1
}

# Check if API endpoints exist
$endpoints = @(
    "app\api\v1\tenants\[tenant_id]\recording-config\route.ts",
    "app\api\v1\support\recordings\route.ts",
    "app\api\v1\support\recordings\[recording_id]\export\route.ts",
    "app\api\v1\support\recordings\reminders\route.ts",
    "app\api\v1\sales\calls\webhook\route.ts",
    "app\api\v1\customer-success\calls\webhook\route.ts",
    "app\api\v1\business-development\calls\webhook\route.ts",
    "app\api\v1\support\video\zoom\webhook\route.ts"
)

Write-Host "`nChecking API endpoints..." -ForegroundColor Yellow
$missingEndpoints = @()
foreach ($endpoint in $endpoints) {
    if (Test-Path $endpoint) {
        Write-Host "  ✅ $endpoint" -ForegroundColor Green
    } else {
        Write-Host "  ❌ $endpoint" -ForegroundColor Red
        $missingEndpoints += $endpoint
    }
}

if ($missingEndpoints.Count -gt 0) {
    Write-Host "`n⚠️  Missing endpoints found!" -ForegroundColor Yellow
} else {
    Write-Host "`n✅ All API endpoints found" -ForegroundColor Green
}

# Check if UI components exist
Write-Host "`nChecking UI components..." -ForegroundColor Yellow
$uiComponents = @(
    "components\tenants\RecordingConfigEditor.tsx",
    "app\(dashboard)\tenants\[tenant_id]\recording\page.tsx"
)

$missingUI = @()
foreach ($component in $uiComponents) {
    if (Test-Path $component) {
        Write-Host "  ✅ $component" -ForegroundColor Green
    } else {
        Write-Host "  ❌ $component" -ForegroundColor Red
        $missingUI += $component
    }
}

if ($missingUI.Count -gt 0) {
    Write-Host "`n⚠️  Missing UI components found!" -ForegroundColor Yellow
} else {
    Write-Host "`n✅ All UI components found" -ForegroundColor Green
}

# Check if utility functions exist
Write-Host "`nChecking utility functions..." -ForegroundColor Yellow
$utilities = @(
    "lib\recordings\recordingService.ts"
)

foreach ($util in $utilities) {
    if (Test-Path $util) {
        Write-Host "  ✅ $util" -ForegroundColor Green
    } else {
        Write-Host "  ❌ $util" -ForegroundColor Red
    }
}

# Check environment variables
Write-Host "`nChecking environment variables..." -ForegroundColor Yellow
$envFile = ".env.local"
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    
    $requiredVars = @(
        "NEXT_PUBLIC_APP_URL",
        "RECORDING_CRON_API_KEY",
        "ZOOM_WEBHOOK_VERIFICATION_TOKEN"
    )
    
    foreach ($var in $requiredVars) {
        if ($envContent -match $var) {
            Write-Host "  ✅ $var" -ForegroundColor Green
        } else {
            Write-Host "  ⚠️  $var (not found - optional)" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "  ⚠️  .env.local not found" -ForegroundColor Yellow
}

# Summary
Write-Host "`n=================================" -ForegroundColor Cyan
Write-Host "Setup Check Complete" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Run migration in Supabase SQL Editor" -ForegroundColor White
Write-Host "2. Configure Twilio webhooks (see docs/RECORDING_SYSTEM_SETUP_GUIDE.md)" -ForegroundColor White
Write-Host "3. Configure Zoom webhook (see docs/RECORDING_SYSTEM_SETUP_GUIDE.md)" -ForegroundColor White
Write-Host "4. Set up cron job for reminders (see docs/RECORDING_SYSTEM_SETUP_GUIDE.md)" -ForegroundColor White
Write-Host ""


