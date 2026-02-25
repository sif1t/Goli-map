# Supabase Setup Helper Script
Write-Host ""
Write-Host "Goli-Map Supabase Setup" -ForegroundColor Cyan
Write-Host "======================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Your current Supabase URL does not exist. You need to:" -ForegroundColor Yellow
Write-Host "  1. Create a new Supabase project, OR" -ForegroundColor Yellow
Write-Host "  2. Get credentials from an existing project" -ForegroundColor Yellow
Write-Host ""

Write-Host "Steps to get credentials:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Go to: https://supabase.com/dashboard" -ForegroundColor White
Write-Host "2. Sign in or create an account" -ForegroundColor White
Write-Host "3. Click 'New Project' if you do not have one" -ForegroundColor White
Write-Host "   - Name: Goli-Map" -ForegroundColor Gray
Write-Host "   - Database Password: choose and save it" -ForegroundColor Gray
Write-Host "   - Region: Singapore or Mumbai" -ForegroundColor Gray
Write-Host "   - Wait ~2 minutes for creation" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Go to: Settings - API" -ForegroundColor White
Write-Host "5. Copy your credentials:" -ForegroundColor White
Write-Host "   - Project URL" -ForegroundColor Gray
Write-Host "   - anon public key" -ForegroundColor Gray
Write-Host ""

Write-Host "Would you like to update your .env.local now? (Y/N): " -ForegroundColor Cyan -NoNewline
$response = Read-Host

if ($response -eq 'Y' -or $response -eq 'y') {
    Write-Host ""
    Write-Host "Enter your Supabase Project URL: " -ForegroundColor Cyan -NoNewline
    $url = Read-Host
    
    Write-Host "Enter your Supabase Anon Key: " -ForegroundColor Cyan -NoNewline
    $key = Read-Host
    
    if ($url -and $key) {
        $line1 = "# Replace these with your actual Supabase project credentials"
        $line2 = "# Get them from: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/api"
        $line3 = "NEXT_PUBLIC_SUPABASE_URL=$url"
        $line4 = "NEXT_PUBLIC_SUPABASE_ANON_KEY=$key"
        
        @($line1, $line2, $line3, $line4) | Out-File -FilePath ".env.local" -Encoding utf8
        Write-Host ""
        Write-Host ".env.local updated successfully!" -ForegroundColor Green
        Write-Host ""
        
        Write-Host "Testing connection..." -ForegroundColor Yellow
        try {
            $testUrl = "$url/rest/v1/"
            $headers = @{
                "apikey" = $key
                "Authorization" = "Bearer $key"
            }
            $null = Invoke-WebRequest -Uri $testUrl -Headers $headers -Method Get -TimeoutSec 5 -ErrorAction Stop
            Write-Host "Connection successful!" -ForegroundColor Green
            Write-Host ""
            
            Write-Host "Next steps:" -ForegroundColor Cyan
            Write-Host "1. Run the SQL schema in Supabase SQL Editor" -ForegroundColor White
            Write-Host "2. Restart your dev server: npm run dev" -ForegroundColor White
            Write-Host ""
        }
        catch {
            Write-Host "Could not connect. Please verify your credentials." -ForegroundColor Red
            Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
            Write-Host ""
        }
    }
    else {
        Write-Host ""
        Write-Host "URL or Key was empty. Please run the script again." -ForegroundColor Red
        Write-Host ""
    }
}
else {
    Write-Host ""
    Write-Host "No problem! Update .env.local manually when you have your credentials." -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "For more help, see: SUPABASE_SETUP.md" -ForegroundColor Gray
Write-Host ""
