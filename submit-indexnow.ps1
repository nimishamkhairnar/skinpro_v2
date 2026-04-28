# IndexNow URL submission script
# Submits all sitemap URLs to Bing/Yandex/Naver/Seznam for instant indexing
# Usage: .\submit-indexnow.ps1
# Run after deploying new content to push to non-Google search engines.

$ErrorActionPreference = 'Stop'

$key = '466e3ef8d729759e16de2fca66bafe11'
$host_ = 'skininsightai.app'
$keyLocation = "https://$host_/$key.txt"

Write-Host "Fetching sitemap from https://$host_/sitemap.xml ..." -ForegroundColor Cyan
$sitemapXml = Invoke-WebRequest -Uri "https://$host_/sitemap.xml" -UseBasicParsing | Select-Object -ExpandProperty Content
$urls = ([regex]::Matches($sitemapXml, '<loc>([^<]+)</loc>')) | ForEach-Object { $_.Groups[1].Value }
Write-Host "Found $($urls.Count) URLs in sitemap." -ForegroundColor Green

$body = @{
    host        = $host_
    key         = $key
    keyLocation = $keyLocation
    urlList     = $urls
} | ConvertTo-Json -Compress

$endpoints = @(
    @{ name = 'IndexNow (multi)'; url = 'https://api.indexnow.org/IndexNow' },
    @{ name = 'Bing';             url = 'https://www.bing.com/IndexNow'    },
    @{ name = 'Yandex';           url = 'https://yandex.com/indexnow'      }
)

foreach ($ep in $endpoints) {
    try {
        $r = Invoke-WebRequest -Uri $ep.url -Method POST -ContentType 'application/json; charset=utf-8' -Body $body -UseBasicParsing
        Write-Host "✅ $($ep.name): $($r.StatusCode) $($r.StatusDescription)" -ForegroundColor Green
    } catch {
        Write-Host "❌ $($ep.name): $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`nDone. URLs will be crawled within minutes-hours." -ForegroundColor Cyan
