$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$dir=Join-Path $root '.relay-cache\rtsp27'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
function Get-VerifiedFixtureFile($url,$file,$digest) {
    if (!(Test-Path -LiteralPath $file)) { Invoke-WebRequest -Uri $url -OutFile $file }
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $digest) { throw 'Unexpected fixture digest' }
}
$zip=Join-Path $root '.relay-cache\mediamtx-1.23.zip'
Get-VerifiedFixtureFile 'https://github.com/bluenviron/mediamtx/releases/download/v1.23.0/mediamtx_v1.23.0_windows_amd64.zip' $zip '4bd2a2d5347c9644faa1479aacfb6bd7d376870f4b27a60de829ac8d3c5a1534'
Get-VerifiedFixtureFile 'https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/astronaut.png' (Join-Path $dir 'person.png') '88431CD9653CCD539741B555FB0A46B61558B301D4110412B5BC28B5E3EA6CB5'
Expand-Archive -LiteralPath $zip -DestinationPath $dir -Force
Get-Command ffmpeg -ErrorAction Stop | Select-Object Source
