# Kill all running localtunnel processes (Windows)
$procs = Get-CimInstance Win32_Process -Filter "name = 'node.exe'" |
    Where-Object { $_.CommandLine -match 'localtunnel' -or $_.CommandLine -match '\\lt\\bin' }

if (-not $procs) {
    Write-Host "no localtunnel processes found"
    exit 0
}

foreach ($p in $procs) {
    Write-Host "killing pid=$($p.ProcessId)  cmd=$($p.CommandLine)"
    try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop } catch { Write-Host "already gone" }
}
