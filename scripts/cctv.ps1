param([switch]$Offline)
$ErrorActionPreference='Stop'
$env:PSModulePath="$PSHOME\Modules;"+$env:PSModulePath
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
foreach($cmd in 'node','python','ffmpeg','ffprobe'){Get-Command $cmd -ErrorAction Stop | Out-Null}
if (!(Test-Path -LiteralPath '.\node_modules\.bin\tsx.cmd')){throw 'Run npm.cmd ci in the development checkout first.'}
if (!(Get-Service -Name MongoDB -ErrorAction SilentlyContinue | Where-Object Status -eq Running)){
    $local=New-Object System.Net.Sockets.TcpClient
    try { $local.Connect('127.0.0.1',27017) } finally { $local.Dispose() }
}
if($Offline){
    foreach($path in @('mediamtx-1.23.zip','rtsp27/person.png','crowd/night.webm')){
        if(!(Test-Path -LiteralPath ".relay-cache/$path")){throw 'Run the connected setup once before offline testing.'}
    }
    if(!(Test-Path '.relay-cache/crowd/tools/ffmpeg-lan.zip') -and !(Test-Path '.relay-cache/one-click/ffmpeg-lan.zip')){
        throw 'Decoder archive not cached. Run connected setup once.'
    }
    Get-Content 'evidence/entry/crowd-inputs.sha256' -TotalCount 8 | ForEach-Object {
        $name=($_ -split '\s+')[1]
        if(!(Test-Path -LiteralPath ".relay-cache/crowd/$name")){throw 'Recordings missing. Run connected setup once.'}
    }
}
& "$PSScriptRoot\rtsp-fixture.ps1"
python scripts/cctv-media.py
if($LASTEXITCODE){throw 'Test recording verification failed.'}
$flags=@()
if(!$Offline){$flags+='--public'}
& .\node_modules\.bin\tsx.cmd --test tests/cctv-policy.test.ts
if($LASTEXITCODE){throw 'Accelerated controller checks failed.'}
& .\node_modules\.bin\tsx.cmd scripts/cctv-check.ts @flags
if($LASTEXITCODE){throw 'CCTV integration checks failed. Inspect the timestamped report.'}
$latest=Get-ChildItem -LiteralPath '.relay-cache/crowd' -Directory -Filter 'run-*' |
    Where-Object Name -match '^run-[0-9]+$' | Sort-Object Name -Descending | Select-Object -First 1
if(!$latest){throw 'Report directory missing.'}
python scripts/cctv-report.py $latest.Name
Write-Output "Performance report: $($latest.FullName)\summary.md"
exit $LASTEXITCODE
