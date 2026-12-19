#Requires -Version 7.0
[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]+$')][string]$Server,
      [ValidateRange(1,65535)][int]$Port=22,
      [string]$NodePath=(Get-Command node.exe -ErrorAction Stop).Source,
      [switch]$PairOnly)
$ErrorActionPreference='Stop'
$device=Join-Path $env:LOCALAPPDATA 'DonsonMusic\Admin'
$deviceKey=Join-Path $device 'device_ed25519'
$ssh=Join-Path $env:SystemRoot 'System32\OpenSSH\ssh-keygen.exe'
$known=Join-Path $HOME '.ssh\known_hosts'
$pin=Join-Path $device 'known_hosts'
$lookup=if($Port -eq 22){$Server}else{"[$Server]:$Port"}
$records=@(& $ssh -F $lookup -f $known 2>$null | Where-Object {$_ -and -not $_.StartsWith('#')})
if($LASTEXITCODE -ne 0 -or !$records.Count){throw 'Verify the SSH host key before pairing'}
if(!(Test-Path -LiteralPath $device)){New-Item -ItemType Directory -Path $device -Force | Out-Null}
$directory=Get-Item -LiteralPath $device
if($directory.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected device directory'}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
& icacls.exe $device '/inheritance:r' '/grant:r' "*$($sid):(OI)(CI)F" | Out-Null
if($LASTEXITCODE -ne 0){throw 'Cannot protect the device directory'}
$settings=Join-Path $device 'device.json'
if(Test-Path -LiteralPath $settings){
  $current=Get-Content -LiteralPath $settings -Raw | ConvertFrom-Json
  if($current.host -ne $Server -or $current.port -ne $Port){throw 'Another music server is paired'}
}else{
  @{host=$Server;port=$Port} | ConvertTo-Json | Set-Content -LiteralPath $settings -Encoding utf8
}
if(!(Test-Path -LiteralPath $pin)){$records | Set-Content -LiteralPath $pin -Encoding ascii}
& $ssh -F $lookup -f $pin 2>$null | Out-Null
if($LASTEXITCODE -ne 0){throw 'Unrecognized pinned host'}
if(!(Test-Path -LiteralPath $deviceKey)){
  & $ssh -q -t ed25519 -N '' -C 'DonsonMusic-desktop' -f $deviceKey
  if($LASTEXITCODE -ne 0){throw 'Cannot create desktop key'}
}
if(!(Test-Path -LiteralPath "$deviceKey.pub")){throw 'Missing paired public key'}
& icacls.exe $deviceKey '/inheritance:r' '/grant:r' "*$($sid):F" | Out-Null
if($LASTEXITCODE -ne 0){throw 'Cannot protect the desktop key'}
if($PairOnly){Write-Output 'Device is ready for pairing';return}
& $NodePath (Join-Path $PSScriptRoot 'launch.mjs') '--verify'
if($LASTEXITCODE -ne 0){throw 'Music administration is not ready'}
$desktop=[Environment]::GetFolderPath('Desktop')
$shortcut=Join-Path $desktop 'Donson Music 管理中心.lnk'
$shell=New-Object -ComObject WScript.Shell
$entry=$shell.CreateShortcut($shortcut)
if((Test-Path -LiteralPath $shortcut) -and $entry.WorkingDirectory -ne $PSScriptRoot){throw 'An unrelated shortcut already exists'}
$entry.TargetPath=(Get-Item -LiteralPath $NodePath).FullName
$entry.WorkingDirectory=$PSScriptRoot
$entry.Arguments='launch.mjs'
$entry.Description='Donson Music 管理中心'
$icon=Join-Path $PSScriptRoot 'music.ico'
$entry.IconLocation=if(Test-Path -LiteralPath $icon){"$icon,0"}else{"$env:SystemRoot\System32\shell32.dll,116"}
$entry.WindowStyle=7
$entry.Save()
$check=$shell.CreateShortcut($shortcut)
if($check.TargetPath -ne $entry.TargetPath -or $check.Arguments -ne $entry.Arguments -or $check.WorkingDirectory -ne $PSScriptRoot){throw 'Shortcut verification failed'}
Write-Output $shortcut
