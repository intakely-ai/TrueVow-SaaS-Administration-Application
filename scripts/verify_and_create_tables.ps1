# Verify and Create Missing Tables from Migration Files
# This script extracts all CREATE TABLE statements and creates a verification script

$migrationPath = "supabase\migrations"
$outputFile = "scripts\all_tables_from_migrations.sql"
$verificationFile = "scripts\verify_tables_exist.sql"

Write-Host "🔍 Analyzing migration files..." -ForegroundColor Cyan

# Get all migration files
$migrationFiles = Get-ChildItem -Path $migrationPath -Filter "*.sql" | Sort-Object Name

$allTables = @()
$tableDefinitions = @{}

foreach ($file in $migrationFiles) {
    Write-Host "  Reading: $($file.Name)" -ForegroundColor Gray
    $content = Get-Content $file.FullName -Raw
    
    # Extract CREATE TABLE statements
    $createTableMatches = [regex]::Matches($content, "(?s)CREATE TABLE (?:IF NOT EXISTS )?(\w+)\s*\(")
    
    foreach ($match in $createTableMatches) {
        $tableName = $match.Groups[1].Value
        
        if (-not $allTables.Contains($tableName)) {
            $allTables += $tableName
            $tableDefinitions[$tableName] = @{
                File = $file.Name
                Definition = $match.Value
            }
        }
    }
}

Write-Host "`n✅ Found $($allTables.Count) unique tables across all migrations" -ForegroundColor Green

# Create verification SQL script
$verificationSQL = @"
-- =============================================================================
-- Table Verification Script
-- Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- Purpose: Verify which tables exist and create missing ones
-- =============================================================================

-- This script checks for table existence and reports missing tables
-- Run this in Supabase SQL Editor to see which tables are missing

"@

foreach ($table in $allTables | Sort-Object) {
    $verificationSQL += @"

-- Table: $table
-- Defined in: $($tableDefinitions[$table].File)
DO `$`$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = '$table'
    ) THEN
        RAISE NOTICE '❌ MISSING: $table (from $($tableDefinitions[$table].File))';
    ELSE
        RAISE NOTICE '✅ EXISTS: $table';
    END IF;
END `$`$;

"@
}

$verificationSQL += @"

-- =============================================================================
-- Summary Query
-- =============================================================================

SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = table_name_check)
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END AS status,
    table_name_check AS table_name
FROM (
    VALUES
"@

$tableList = $allTables | Sort-Object | ForEach-Object { "('$_')" }
$verificationSQL += ($tableList -join ",`n    ")

$verificationSQL += @"
) AS t(table_name_check)
ORDER BY status, table_name_check;

"@

# Write verification script
$verificationSQL | Out-File -FilePath $verificationFile -Encoding UTF8

Write-Host "`n📝 Created verification script: $verificationFile" -ForegroundColor Green
Write-Host "   Run this in Supabase SQL Editor to check which tables exist" -ForegroundColor Yellow

# Create summary report
$summaryFile = "scripts\table_analysis_summary.md"
$summary = @"
# Table Analysis Summary

**Generated:** $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
**Total Tables Found:** $($allTables.Count)

## Tables by Migration File

"@

$tablesByFile = @{}
foreach ($table in $allTables) {
    $file = $tableDefinitions[$table].File
    if (-not $tablesByFile.ContainsKey($file)) {
        $tablesByFile[$file] = @()
    }
    $tablesByFile[$file] += $table
}

foreach ($file in ($tablesByFile.Keys | Sort-Object)) {
    $summary += "`n### $file`n`n"
    foreach ($table in ($tablesByFile[$file] | Sort-Object)) {
        $summary += "- `$table`n"
    }
}

$summary += @"

## All Tables (Alphabetical)

"@

foreach ($table in ($allTables | Sort-Object)) {
    $summary += "- `$table` (from $($tableDefinitions[$table].File))`n"
}

$summary | Out-File -FilePath $summaryFile -Encoding UTF8

Write-Host "📊 Created summary report: $summaryFile" -ForegroundColor Green
Write-Host "`n✅ Analysis complete!" -ForegroundColor Green

