# Скачать cloudflared.exe в scripts/ если ещё нет
$ProgressPreference = 'SilentlyContinue'
$dst = Join-Path $PSScriptRoot 'cloudflared.exe'

if (Test-Path $dst) {
    $sizeMB = [math]::Round((Get-Item $dst).Length / 1MB, 1)
    Write-Host "cloudflared.exe already exists ($sizeMB MB) at $dst"
    exit 0
}

Write-Host "Downloading cloudflared.exe (~30 MB) ..."
Invoke-WebRequest `
    -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' `
    -OutFile $dst `
    -UseBasicParsing

$sizeMB = [math]::Round((Get-Item $dst).Length / 1MB, 1)
Write-Host "OK -> $dst ($sizeMB MB)"
