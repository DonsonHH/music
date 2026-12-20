#Requires -Version 7.0
[CmdletBinding(DefaultParameterSetName='Install')]
param([Parameter(Mandatory,ParameterSetName='Install')][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]+$')][string]$Server,
      [Parameter(ParameterSetName='Install')][ValidateRange(1,65535)][int]$Port=22,
      [Parameter(Mandatory,ParameterSetName='Migrate')][string]$MigrateFrom,
      [string]$NodePath,
      [switch]$PairOnly)
$ErrorActionPreference='Stop'
$base=Join-Path $HOME '.donson-music'
$device=Join-Path $base 'Admin'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$ssh=Join-Path $env:SystemRoot 'System32\OpenSSH\ssh-keygen.exe'
$files=@('device.json','device_ed25519','device_ed25519.pub','known_hosts')

function Assert-PlainPath([string]$Path){
  if((Get-Item -LiteralPath $Path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected link in device path'}
}
function Protect-DevicePath([string]$Path){
  Assert-PlainPath $Path
  $owner=(Get-Acl -LiteralPath $Path).GetOwner([Security.Principal.SecurityIdentifier]).Value
  if($owner -ne $sid){
    if($owner -ne 'S-1-5-32-544'){throw 'Unexpected device owner'}
    & icacls.exe $Path '/setowner' "*$sid" | Out-Null
    if($LASTEXITCODE -ne 0){throw 'Cannot assign device to the current user'}
  }
  $grant=if((Get-Item -LiteralPath $Path).PSIsContainer){"*$($sid):(OI)(CI)F"}else{"*$($sid):F"}
  & icacls.exe $Path '/inheritance:r' '/grant:r' $grant | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Cannot protect device files'}
  $acl=Get-Acl -LiteralPath $Path
  if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid -or
    @($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])|Where-Object {$_.IdentityReference.Value -ne $sid}).Count){
    throw 'Only the current Windows user may own or access this location'
  }
}
function New-PrivateFolder([string]$Path){
  if(!(Test-Path -LiteralPath $Path)){[IO.Directory]::CreateDirectory($Path) | Out-Null}
  Protect-DevicePath $Path
}
New-PrivateFolder $base
if($MigrateFrom){
  $source=(Resolve-Path -LiteralPath $MigrateFrom).Path
  Assert-PlainPath $source
  foreach($name in $files){
    $file=Join-Path $source $name
    Assert-PlainPath $file
    if(!(Test-Path -LiteralPath $file -PathType Leaf)){throw 'Incomplete source pairing'}
    if(Test-Path -LiteralPath $device){
      Assert-PlainPath $device
      $dest=Join-Path $device $name
      Assert-PlainPath $dest
      if((Get-FileHash -LiteralPath $file).Hash -ne (Get-FileHash -LiteralPath $dest).Hash){throw 'Existing pairing differs. Nothing copied.'}
    }
  }
  if(!(Test-Path -LiteralPath $device)){
    $stage=Join-Path $base ('pair-'+[Guid]::NewGuid().ToString('N'))
    New-PrivateFolder $stage
    foreach($name in $files){
      $file=Join-Path $source $name
      $dest=Join-Path $stage $name
      [IO.File]::Copy($file,$dest,$false)
      Protect-DevicePath $dest
      if((Get-FileHash -LiteralPath $file).Hash -ne (Get-FileHash -LiteralPath $dest).Hash){throw 'Copy verification failed'}
    }
    [IO.Directory]::Move($stage,$device)
  }
  $config=Get-Content -LiteralPath (Join-Path $device 'device.json') -Raw | ConvertFrom-Json
  $Server=$config.host
  $Port=$config.port
  if($Server -notmatch '^[A-Za-z0-9][A-Za-z0-9.-]+$' -or $Port -lt 1 -or $Port -gt 65535){throw 'Invalid pairing'}
}
$lookup=if($Port -eq 22){$Server}else{"[$Server]:$Port"}
$pin=Join-Path $device 'known_hosts'
$settings=Join-Path $device 'device.json'
$deviceKey=Join-Path $device 'device_ed25519'
if(!(Test-Path -LiteralPath $device)){
  if(Test-Path -LiteralPath (Join-Path $env:LOCALAPPDATA 'DonsonMusic\Admin')){throw 'Use -MigrateFrom with the existing pairing directory'}
  $known=Join-Path $HOME '.ssh\known_hosts'
  $records=@(& $ssh -F $lookup -f $known 2>$null | Where-Object {$_ -and -not $_.StartsWith('#')})
  if($LASTEXITCODE -ne 0 -or !$records.Count){throw 'Verify the SSH host key before pairing'}
  New-PrivateFolder $device
  @{host=$Server;port=$Port} | ConvertTo-Json | Set-Content -LiteralPath $settings -Encoding utf8
  $records | Set-Content -LiteralPath $pin -Encoding ascii
  & $ssh -q -t ed25519 -N '' -C 'DonsonMusic-desktop' -f $deviceKey
  if($LASTEXITCODE -ne 0){throw 'Cannot create desktop key'}
}
Protect-DevicePath $device
foreach($name in $files){Protect-DevicePath (Join-Path $device $name)}
$current=Get-Content -LiteralPath $settings -Raw | ConvertFrom-Json
if($current.host -ne $Server -or $current.port -ne $Port){throw 'Another music server is paired'}
& $ssh -F $lookup -f $pin 2>$null | Out-Null
if($LASTEXITCODE -ne 0){throw 'Unrecognized pinned host'}
if($PairOnly){Write-Output 'Device is ready for pairing';return}

$runtime=Join-Path $base 'Runtime'
New-PrivateFolder $runtime
$desktop=[Environment]::GetFolderPath('Desktop')
$shortcut=Join-Path $desktop 'Donson Music 管理中心.lnk'
$shell=New-Object -ComObject WScript.Shell
$existing=$shell.CreateShortcut($shortcut)
if((Test-Path -LiteralPath $shortcut) -and $existing.WorkingDirectory -ne $PSScriptRoot){throw 'An unrelated shortcut already exists'}
if(!$NodePath){
  if($existing.TargetPath -and $existing.TargetPath.StartsWith("$runtime\",[StringComparison]::OrdinalIgnoreCase)){
    $NodePath=$existing.TargetPath
  }else{$NodePath=(Get-Command node.exe -ErrorAction Stop).Source}
}
$node=(Get-Item -LiteralPath $NodePath).FullName
$signature=Get-AuthenticodeSignature -LiteralPath $node
if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch '^CN=(OpenJS Foundation|Node.js Foundation),'){
  throw 'Specify an official signed Windows node.exe using -NodePath'
}
$version=[Version](Get-Item -LiteralPath $node).VersionInfo.ProductVersion.TrimStart('v')
if($version -lt [Version]'22.16.0'){throw 'Use Node.js 22.16 or later'}
$stable=Join-Path $runtime "node-$version.exe"
if(!(Test-Path -LiteralPath $stable)){[IO.File]::Copy($node,$stable,$false)}
Protect-DevicePath $stable
if((Get-FileHash -LiteralPath $node).Hash -ne (Get-FileHash -LiteralPath $stable).Hash){throw 'Runtime verification failed'}
& $stable (Join-Path $PSScriptRoot 'launch.mjs') '--verify'
if($LASTEXITCODE -ne 0){throw 'Music administration is not ready'}
if(Test-Path -LiteralPath $shortcut){
  $backup=Join-Path $base ('shortcut-'+[Guid]::NewGuid().ToString('N')+'.lnk')
  [IO.File]::Copy($shortcut,$backup,$false)
  Protect-DevicePath $backup
}
try{
  $entry=$shell.CreateShortcut($shortcut)
  $entry.TargetPath=$stable
  $entry.WorkingDirectory=$PSScriptRoot
  $entry.Arguments='launch.mjs'
  $entry.Description='Donson Music 管理中心'
  $icon=Join-Path $PSScriptRoot 'music.ico'
  $entry.IconLocation=if(Test-Path -LiteralPath $icon){"$icon,0"}else{"$env:SystemRoot\System32\shell32.dll,116"}
  $entry.WindowStyle=7
  $entry.Save()
  $check=$shell.CreateShortcut($shortcut)
  if($check.TargetPath -ne $stable -or $check.Arguments -ne 'launch.mjs' -or $check.WorkingDirectory -ne $PSScriptRoot){throw 'Shortcut verification failed'}
}catch{
  if($backup){[IO.File]::Copy($backup,$shortcut,$true)}
  throw
}
Write-Output $shortcut
