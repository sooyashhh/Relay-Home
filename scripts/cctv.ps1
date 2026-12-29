param([switch]$Offline,[switch]$GpuEndurance,[switch]$Concurrent,[ValidateRange(0,31)][int]$Adapter=0)
$ErrorActionPreference='Stop'
$env:PSModulePath="$PSHOME\Modules;"+$env:PSModulePath
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
if($GpuEndurance){
    $Offline=$true
    $devices=@(python scripts/review-adapters.py)
    $selected=$devices | Where-Object {$_ -match "^$Adapter "}
    if($LASTEXITCODE -or !$selected){throw "DXGI adapter $Adapter unavailable"}
    Write-Output "30-minute offline GPU endurance on $selected"
    if(!(Test-Path -LiteralPath '.relay-cache/review/yolox_m.onnx' -PathType Leaf)){
        throw 'Follow evidence/entry/review-study.md to prepare the pinned directional model.'
    }
    $env:RELAY_PERSON_PROVIDER="dml:$Adapter"
    $env:RELAY_DIRECTIONAL_MODELS=(Resolve-Path '.relay-cache/review').Path
    $env:RELAY_REQUIRE_M='1'
    $env:RELAY_CCTV_REQUIRE_DML='1'
    $env:RELAY_CCTV_SECONDS='1800'
}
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
$checks=@()
if($Concurrent){
    if(!$GpuEndurance){throw 'Concurrent requires the offline GPU endurance profile.'}
    $flags+='--concurrent'
    $checks+='--concurrent'
}
if(!$Offline){$flags+='--public'}
& .\node_modules\.bin\tsx.cmd --test tests/cctv-policy.test.ts
if($LASTEXITCODE){throw 'Accelerated controller checks failed.'}
$runId=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
& .\node_modules\.bin\tsx.cmd scripts/cctv-check.ts "--run-id=$runId" @flags
if($LASTEXITCODE){throw 'CCTV integration checks failed. Inspect the timestamped report.'}
$report=Get-Item -LiteralPath ".relay-cache/crowd/run-$runId"
python scripts/cctv-report.py $report.Name
if($LASTEXITCODE){throw 'CCTV report verification failed.'}
if($GpuEndurance){
    python scripts/cctv_gpu.py $report.Name @checks
    if($LASTEXITCODE){throw 'GPU endurance verification failed.'}
}
Write-Output "Performance report: $($report.FullName)\summary.md"
exit 0
