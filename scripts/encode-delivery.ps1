#Requires -Version 7.0
# Reproducible transport variants of the existing public artwork, never user files.
$ErrorActionPreference='Stop'
$public=Join-Path (Split-Path -Parent $PSScriptRoot) 'public'
$compact=Join-Path $public 'compact'
$dense=Join-Path $public 'dense'
$small=Join-Path $public 'small'
$regular=Join-Path $public 'regular'
New-Item -Path $compact,$dense,$small,$regular -ItemType Directory -Force | Out-Null
function Write-MusicWebpSize([string]$Name,[int]$Width,[int]$Quality,[string]$Variant,[string]$Destination=$compact){
  $inputPath=Join-Path $public "art/$Name.webp"
  $outputPath=Join-Path $Destination "$Variant.webp"
  & ffmpeg.exe -nostdin -hide_banner -loglevel error -y -i $inputPath -vf "scale=$($Width):-2:flags=lanczos" -frames:v 1 -c:v libwebp -compression_level 6 -quality $Quality -map_metadata -1 $outputPath
  if($LASTEXITCODE){throw "Encoding failed for $Variant"}
}
function Write-MusicAvifSize([string]$Name,[int]$Width,[string]$Destination,[string]$Variant=$Name,[int]$Crf=26){
  $inputPath=Join-Path $public "art/$Name.webp"
  $outputPath=Join-Path $Destination "$Variant.avif"
  & ffmpeg.exe -nostdin -hide_banner -loglevel error -y -i $inputPath -vf "scale=$($Width):-2:flags=lanczos" -frames:v 1 -c:v libaom-av1 -still-picture 1 -crf $Crf -cpu-used 2 -aom-params 'tune=ssim' -threads 2 -row-mt 1 -pix_fmt yuv420p -map_metadata -1 $outputPath
  if($LASTEXITCODE){throw "AVIF encoding failed for $Variant"}
}
foreach($id in 'coast','morning','radio','tide','summit','evening'){
  Write-MusicWebpSize $id 224 78 $id
  Write-MusicWebpSize $id 336 76 $id $dense
  Write-MusicWebpSize $id 168 75 $id $regular
  Write-MusicAvifSize $id 128 $small $id 29
  Write-MusicAvifSize $id 168 $regular $id 29
  Write-MusicAvifSize $id 336 $dense
}
Write-MusicWebpSize 'sunset' 1344 78 'sunset'
Write-MusicWebpSize 'sunset' 756 77 'sunsetmobile'
Write-MusicWebpSize 'sunset' 1920 78 'sunset' $dense
Write-MusicWebpSize 'sunset' 1008 77 'sunsetmobile' $dense
Write-MusicAvifSize 'sunset' 1120 $compact 'sunset' 31
Write-MusicAvifSize 'sunset' 720 $compact 'sunsetmobile' 30
Write-MusicAvifSize 'sunset' 1920 $dense 'sunset' 25
Write-MusicAvifSize 'sunset' 1008 $dense 'sunsetmobile'
