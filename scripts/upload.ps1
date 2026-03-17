param (
    [Parameter(Mandatory = $false)]
    [ValidateSet("App", "Bot", "All")]
    [string]$Service = "All"
)

# Synology Deployment Script (Automated via PuTTY Tools)

$User = if ($env:NAS_USER) { $env:NAS_USER } else { "RonnyM" }
$HostIP = if ($env:NAS_HOST) { $env:NAS_HOST } else { "10.0.0.85" }
# Two separate target paths!
$PathApp = if ($env:NAS_APP_PATH) { $env:NAS_APP_PATH } else { "/volume1/docker/CookieApp" }
$PathBot = if ($env:NAS_BOT_PATH) { $env:NAS_BOT_PATH } else { "/volume1/docker/Notification" }
# $Password = "ENTER_PASSWORD_HERE" # Do NOT hardcode in production
$Password = $env:NAS_PASSWORD

Write-Host "--- Synology Architecture Split Deployment ---" -ForegroundColor Cyan
Write-Host "Target Service: $Service" -ForegroundColor Gray

# Ensure we are in the project root
$ScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location "$ScriptRoot\.."
$Root = Get-Location
Write-Host "Working in: $Root" -ForegroundColor Gray

# --- PHASE 1: CookieApp Deployment ---
if ($Service -eq "All" -or $Service -eq "App") {
    Write-Host "`n[PHASE 1] Deploying CookieApp..." -ForegroundColor Yellow
    $ArchiveApp = "cookie_app.tar"
    if (Test-Path $ArchiveApp) { Remove-Item $ArchiveApp }

    # Pack everything EXCEPT the Bot folder and other unnecessary bits
    # Pack everything EXCEPT the Bot folder (Alternativification), Dockerfile.bot, and other unnecessary bits
    tar --exclude='Alternativification' --exclude='Dockerfile.bot' --exclude='node_modules' --exclude='.next' --exclude='.git' --exclude='out' -cf $ArchiveApp .

    Write-Host "Uploading CookieApp..." -ForegroundColor Gray
    pscp -pw $Password -batch -scp $ArchiveApp "$($User)@$($HostIP):$ArchiveApp"

    # Prepare Remote Command for App
    $HomePath = "/volume1/homes/$User"
    $CmdApp = "echo '$Password' | sudo -S bash -c 'mkdir -p $PathApp && " +
    "mv $HomePath/$ArchiveApp $PathApp/ && " +
    "cd $PathApp && " +
    "tar -xf $ArchiveApp && " +
    "rm $ArchiveApp && " +
    "cp docker-compose.app.yml docker-compose.yml && " +
    "/usr/local/bin/docker-compose -p cookie-app up -d --build && " +
    "/usr/local/bin/docker image prune -f'"

    Write-Host "Building CookieApp on NAS..." -ForegroundColor Gray
    plink -pw $Password -batch "$($User)@$($HostIP)" $CmdApp
    Remove-Item $ArchiveApp
}

# --- PHASE 2: Notification Deployment ---
if ($Service -eq "All" -or $Service -eq "Bot") {
    Write-Host "`n[PHASE 2] Deploying Notification Bot..." -ForegroundColor Yellow
    $ArchiveBot = "cookie_bot.tar"
    if (Test-Path $ArchiveBot) { Remove-Item $ArchiveBot }

    # Pack ONLY the Alternativification folder, Dockerfile.bot, and .env
    # We will rename Dockerfile.bot to Dockerfile on the NAS
    tar -cf $ArchiveBot Alternativification Dockerfile.bot .env docker-compose.bot.yml

    Write-Host "Uploading Notification..." -ForegroundColor Gray
    pscp -pw $Password -batch -scp $ArchiveBot "$($User)@$($HostIP):$ArchiveBot"

    # Prepare Remote Command for Bot
    $HomePath = "/volume1/homes/$User"
    $CmdBot = "echo '$Password' | sudo -S bash -c 'mkdir -p $PathBot && " +
    "mv $HomePath/$ArchiveBot $PathBot/ && " +
    "cd $PathBot && " +
    "tar -xf $ArchiveBot && " +
    "rm $ArchiveBot && " +
    "mv Dockerfile.bot Dockerfile && " +
    "cp docker-compose.bot.yml docker-compose.yml && " +
    "/usr/local/bin/docker-compose -p cookie-bot up -d --build && " +
    "/usr/local/bin/docker image prune -f'"

    Write-Host "Building Notification on NAS..." -ForegroundColor Gray
    plink -pw $Password -batch "$($User)@$($HostIP)" $CmdBot
    Remove-Item $ArchiveBot
}

Write-Host "`n--- Architektur-Split erfolgreich abgeschlossen! ---" -ForegroundColor Green
Write-Host "CookieApp und Notification arbeiten nun als getrennte Docker-Projekte." -ForegroundColor Cyan
