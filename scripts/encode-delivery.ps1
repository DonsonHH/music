#Requires -Version 7.0
# Reproducible transport variants of the existing public artwork, never user files.
$ErrorActionPreference='Stop'
$public=Join-Path (Split-Path -Parent $PSScriptRoot) 'public'
$compact=Join-Path $public 'compact'
New-Item -Path $compact -ItemType Directory -Force | Out-Null
function Write-MusicWebpSize([string]$Name,[int]$Width,[int]$Quality,[string]$Variant){
  $inputPath=Join-Path $public "art/$Name.webp"
  $outputPath=Join-Path $compact "$Variant.webp"
  & ffmpeg.exe -nostdin -hide_banner -loglevel error -y -i $inputPath -vf "scale=$($Width):-2:flags=lanczos" -frames:v 1 -c:v libwebp -compression_level 6 -quality $Quality -map_metadata -1 $outputPath
  if($LASTEXITCODE){throw "Encoding failed for $Variant"}
}
foreach($id in 'coast','morning','radio','tide','summit','evening'){
  Write-MusicWebpSize $id 224 78 $id
}
Write-MusicWebpSize 'sunset' 1344 78 'sunset'
Write-MusicWebpSize 'sunset' 756 77 'sunsetmobile'
