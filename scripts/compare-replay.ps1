param(
    [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9-]{1,32}$')][string]$Name,
    [string]$Reference = '.relay-cache\day16-original.apk',
    [string]$Candidate = 'deliverables\android\RelayHome-1.0-demo.apk'
)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot)
$previousLabel = $env:RELAY_PROFILE_LABEL
$adb = '.\.relay-cache\android-sdk\platform-tools\adb.exe'
$serial = 'emulator-5580'
function Install-ProfileBuild([string]$Apk) {
    if (!(& $adb -s $serial emu avd name | Select-String '^RelayHome35\s*$')) { throw 'Boot the dedicated AVD.' }
    & $adb -s $serial install -r $Apk
    if ($LASTEXITCODE) { throw "Install failed for $Apk" }
}
try {
    $builds = [ordered]@{candidate=$Candidate; reference=$Reference}
    foreach ($key in $builds.Keys) {
        if (!(Test-Path -LiteralPath $builds[$key] -PathType Leaf)) { throw "Missing $key APK" }
        if (Test-Path -LiteralPath "evidence/profile-$Name-$key") { throw 'Choose a new comparison name.' }
    }
    $restore = $false
    $run = $null
    try {
        foreach ($key in $builds.Keys) {
            $env:RELAY_PROFILE_LABEL = "$Name-$key"
            $hash = (Get-FileHash -LiteralPath $builds[$key]).Hash
            $restore = $key -eq 'reference'
            Install-ProfileBuild $builds[$key]
            Start-Sleep -Seconds 10
            $free = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory
            Write-Output "$key SHA256 $hash, free host KiB $free"
            $output = npm.cmd run test:device -- --replay-latest --profile | Out-String
            Write-Output $output
            if ($LASTEXITCODE -or $output -notmatch 'PASS .* run ([a-f0-9-]{36})') { throw "Replay failed for $key" }
            if ($run -and $run -ne $Matches[1]) { throw 'Saved run changed' }
            $run = $Matches[1]
            [ordered]@{runId=$run;sha256=$hash;hostFreeKiB=$free;serial=$serial} |
                ConvertTo-Json | Set-Content "evidence/profile-$Name-$key/build.json" -Encoding ascii
        }
    } finally {
        if ($restore) { Install-ProfileBuild $Candidate }
    }
} finally {
    $env:RELAY_PROFILE_LABEL = $previousLabel
    Pop-Location
}
