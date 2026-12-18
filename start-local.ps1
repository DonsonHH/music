# Run in PowerShell 7. Both listeners are loopback-only.
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source
$work = Join-Path $PSScriptRoot '.cache\gmdl'
$binary = Join-Path $work 'music-dl.exe'
$archive = Join-Path $PSScriptRoot '.cache\gmdl.zip'
New-Item -ItemType Directory -Force -Path (Join-Path $work 'data\downloads') | Out-Null
if (-not (Test-Path -LiteralPath $binary)) {
    $url = 'https://github.com/guohuiyuan/go-music-dl/releases/download/v1.1.10/go-music-dl_windows_amd64.zip'
    Invoke-WebRequest -Uri $url -OutFile $archive -TimeoutSec 90
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne '3E40EB29CD556BB2225E049CCF2ABF3FB7A6692DB708B8386682A36CFF38950C') { throw 'Release checksum mismatch' }
    Expand-Archive -LiteralPath $archive -DestinationPath $work -Force
}
if ((Get-FileHash -LiteralPath $binary -Algorithm SHA256).Hash -ne '52692063F7E199A71ED9B397F8A4A818796A9D12FA9B470169F6BE9F1CE25F67') { throw 'Unexpected go-music-dl build' }
$owned = $null
try {
    $listener = Get-NetTCPConnection -State Listen -LocalPort 37783 -ErrorAction SilentlyContinue
    if ($listener) {
        $existing = Get-Process -Id $listener.OwningProcess
        if ($listener.LocalAddress -ne '127.0.0.1' -or $existing.Path -ne $binary) { throw 'Local port 37783 already in use' }
    } else {
        $owned = Start-Process -FilePath $binary -ArgumentList 'web','--desktop','--no-browser','--port','37783' -WorkingDirectory $work -WindowStyle Hidden -PassThru
        Start-Sleep -Milliseconds 900
        $listening = Get-NetTCPConnection -State Listen -LocalPort 37783 -OwningProcess $owned.Id
        if ($listening.LocalAddress -ne '127.0.0.1') { throw 'Refusing a non-loopback music service' }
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
    if ($owned -and -not $owned.HasExited) { Stop-Process -Id $owned.Id }
}
