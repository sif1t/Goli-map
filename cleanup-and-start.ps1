Write-Host "Cleaning up and restarting dev server..." -ForegroundColor Cyan
Write-Host ""

# Kill all Node processes
Write-Host "1. Killing Node processes..." -ForegroundColor Yellow
taskkill /F /IM node.exe 2>$null | Out-Null
Start-Sleep -Seconds 1

# Remove .next folder
Write-Host "2. Removing .next folder..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Path ".next" -Recurse -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

Write-Host "3. Starting dev server..." -ForegroundColor Yellow
Write-Host ""

# Start dev server
npm run dev
