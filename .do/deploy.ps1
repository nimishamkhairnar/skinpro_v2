# Deploys the skin-score Next.js app to DigitalOcean App Platform via doctl CLI.
#
# PREREQ: Create a DO API token (Read+Write) at:
#   https://cloud.digitalocean.com/account/api/tokens
#
# Then run:
#   .\.do\deploy.ps1 -Token "dop_v1_xxxxxxxxxxxxxxxxxxxxxxxx"

param(
  [Parameter(Mandatory = $true)]
  [string]$Token,

  [string]$AppName    = "skin-score",
  [string]$SpecPath   = ".do/app.yaml"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

# ── Locate doctl (winget install puts it under LOCALAPPDATA, not on PATH until shell restart) ──
$doctl = (Get-Command doctl -ErrorAction SilentlyContinue)?.Source
if (-not $doctl) {
  $cand = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter doctl.exe -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName
  if (-not $cand) { throw "doctl not found. Install with: winget install DigitalOcean.Doctl" }
  $doctl = $cand
}
Write-Host "Using doctl: $doctl" -ForegroundColor Cyan

# ── Authenticate ──
& $doctl auth init --access-token $Token | Out-Null
Write-Host "✓ Authenticated to DigitalOcean" -ForegroundColor Green

# ── Verify spec ──
if (-not (Test-Path $SpecPath)) { throw "Spec file not found at $SpecPath" }

# ── Create or update the app ──
$existing = & $doctl apps list --format ID,Spec.Name --no-header 2>$null |
  Where-Object { $_ -match "\s$AppName\s*$" } |
  ForEach-Object { ($_ -split "\s+")[0] }

if ($existing) {
  Write-Host "App '$AppName' exists (id=$existing) — updating with spec $SpecPath" -ForegroundColor Yellow
  & $doctl apps update $existing --spec $SpecPath
} else {
  Write-Host "Creating new app '$AppName' from spec $SpecPath" -ForegroundColor Yellow
  & $doctl apps create --spec $SpecPath --wait
}

# ── Show final URL & DNS records to add at name.com ──
$appId = (& $doctl apps list --format ID,Spec.Name --no-header |
  Where-Object { $_ -match "\s$AppName\s*$" } | ForEach-Object { ($_ -split "\s+")[0] })

Write-Host "`n────────────────────────────────────────" -ForegroundColor Cyan
Write-Host " App live URL & domain status:" -ForegroundColor Cyan
Write-Host "────────────────────────────────────────`n" -ForegroundColor Cyan
& $doctl apps get $appId

Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "  1. At name.com DNS for skin-score.app, add the records DO shows above." -ForegroundColor Yellow
Write-Host "     Typical:  ALIAS/ANAME @  ->  <yourapp>.ondigitalocean.app" -ForegroundColor Yellow
Write-Host "               CNAME    www  ->  <yourapp>.ondigitalocean.app" -ForegroundColor Yellow
Write-Host "  2. SSL cert auto-issues within ~10 min after DNS resolves." -ForegroundColor Yellow
Write-Host "  3. Add real env-var secrets:  doctl apps update $appId --spec .do/app.yaml" -ForegroundColor Yellow
