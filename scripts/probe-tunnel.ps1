param(
    [string]$Url = "https://floppy-foxes-find.loca.lt"
)

Start-Sleep -Seconds 2
$ip = (curl.exe -s --max-time 10 https://loca.lt/mytunnelpassword)

Write-Host ""
Write-Host "======================================================"
Write-Host "  LocalTunnel READY"
Write-Host "======================================================"
Write-Host ("  URL:              {0}" -f $Url)
Write-Host ("  Tunnel password:  {0}" -f $ip)
Write-Host "  (your public IP - paste it on the warning page)"
Write-Host "======================================================"
Write-Host ""
Write-Host "Probe through tunnel:"
& curl.exe -s -o NUL -w "  status=%{http_code}  size=%{size_download}b  time=%{time_total}s`n" `
    -H "Bypass-Tunnel-Reminder: 1" `
    --max-time 30 `
    $Url
