# Run in PowerShell 7. Use separate state directories for both local resolvers.
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source
$work = Join-Path $PSScriptRoot '.cache\gmdl-1.1.11'
$binary = Join-Path $work 'music-dl.exe'
$archive = Join-Path $PSScriptRoot '.cache\gmdl.zip'
New-Item -ItemType Directory -Force -Path (Join-Path $work 'data\downloads') | Out-Null
if (-not (Test-Path -LiteralPath $binary)) {
    $url = 'https://github.com/guohuiyuan/go-music-dl/releases/download/v1.1.11/go-music-dl_windows_amd64.zip'
    Invoke-WebRequest -Uri $url -OutFile $archive -TimeoutSec 90
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne '5FE2540A6B8FA6C550C00794BE2265AC9B247048C0A968C4ACAE7EF15A761D16') { throw 'Release checksum mismatch' }
    Expand-Archive -LiteralPath $archive -DestinationPath $work -Force
}
if ((Get-FileHash -LiteralPath $binary -Algorithm SHA256).Hash -ne '3B0F0DFB178BD49E944072F7666B03514780A855311F22B14BF53A77F501A7BE') { throw 'Unexpected go-music-dl build' }
$owned = @()
try {
  foreach ($port in 37783,37784) {
    $state = if ($port -eq 37783) { Join-Path $PSScriptRoot '.cache\anonymous' } else { Join-Path $PSScriptRoot 'private\owner-resolver' }
    New-Item -ItemType Directory -Force -Path (Join-Path $state 'data\downloads') | Out-Null
    $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if ($listener) {
        throw "Port $port is occupied. Refusing to reuse a resolver with unknown state."
    } else {
        $proc = Start-Process -FilePath $binary -ArgumentList 'web','--desktop','--no-browser','--port',"$port" -WorkingDirectory $state -WindowStyle Hidden -PassThru
        $owned += $proc
        Start-Sleep -Milliseconds 900
        $listening = Get-NetTCPConnection -State Listen -LocalPort $port -OwningProcess $proc.Id
        if ($listening.LocalAddress -ne '127.0.0.1') { throw 'Refusing a non-loopback music service' }
        if ($port -eq 37783) {
            $guest = Invoke-RestMethod -Uri 'http://127.0.0.1:37783/music/cookies' -TimeoutSec 5
            if ($guest.PSObject.Properties | Where-Object { $_.Value }) { throw 'Guest resolver must be anonymous' }
        }
    }
  }
    $existingSite = Get-NetTCPConnection -State Listen -LocalPort 37820 -ErrorAction SilentlyContinue
    if ($existingSite) {
        $reply = Invoke-RestMethod -Uri 'http://127.0.0.1:37820/api/library' -TimeoutSec 5
        if ($null -eq $reply.tracks) { throw 'Local port 37820 already in use' }
        Write-Host 'Donson Music is already available at http://127.0.0.1:37820/'
        if ($owned) { Wait-Process -Id $existingSite.OwningProcess }
    } else {
        & $node (Join-Path $PSScriptRoot 'server.mjs')
    }
} finally {
    foreach ($proc in $owned) { if (-not $proc.HasExited) { Stop-Process -Id $proc.Id } }
}
