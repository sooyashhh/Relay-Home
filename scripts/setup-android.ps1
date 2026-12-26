# Run interactively on a new machine so its operator can review the SDK terms.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$cache = Join-Path $root '.relay-cache'
$env:ANDROID_HOME = Join-Path $cache 'android-sdk'
$env:ANDROID_USER_HOME = Join-Path $cache 'android-user'
$tools = Join-Path $env:ANDROID_HOME 'cmdline-tools'
$manager = Join-Path $tools 'latest\bin\sdkmanager.bat'
if (!(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
    $env:JAVA_HOME = Split-Path (Split-Path (Get-Command javac).Source)
}
if (!(Test-Path $manager)) {
    New-Item -ItemType Directory -Force $tools | Out-Null
    $archive = Join-Path $cache 'android-cli.zip'
    $hash = '38B020BC7228564CED7CA5657410569F2528E1A64D4987D9A3EB5CA19C2FDF4A'
    if (!(Test-Path $archive) -or (Get-FileHash $archive).Hash -ne $hash) {
        $download = Join-Path $cache 'commandlinetools-win-17093898.zip'
        & curl.exe --fail --location --retry 2 -o $download https://dl.google.com/android/repository/commandlinetools-win-17093898_latest.zip
        if ($LASTEXITCODE -or (Get-FileHash $download).Hash -ne $hash) {throw 'CLI download failed integrity check.'}
        $archive = $download
    }
    & tar.exe -xf $archive -C $tools
    if ($LASTEXITCODE) {throw 'Could not extract Android command-line tools.'}
    Rename-Item -LiteralPath (Join-Path $tools 'cmdline-tools') -NewName latest
}
$required = [ordered]@{
    'platform-tools' = 'adb.exe'
    'platforms/android-36' = 'android.jar'
    'build-tools/36.0.0' = 'apksigner.bat'
    'ndk/27.1.12297006' = 'source.properties'
    'cmake/3.22.1' = 'bin/ninja.exe'
    'emulator' = 'emulator.exe'
    'system-images/android-35/default/x86_64' = 'system.img'
}
function Get-MissingAndroidPackages {
    foreach ($name in $required.Keys) {
        $file = Join-Path (Join-Path $env:ANDROID_HOME $name) $required[$name]
        if (!(Test-Path -LiteralPath $file)) { $name }
    }
}
$missing = @(Get-MissingAndroidPackages)
if ($missing.Count) {
    & $manager "--sdk_root=$env:ANDROID_HOME" @missing
    if ($LASTEXITCODE) {throw 'Android SDK setup failed.'}
    $missing = @(Get-MissingAndroidPackages)
    if ($missing.Count) {throw "SDK packages missing after installation: $missing"}
}
& "$env:ANDROID_HOME\platform-tools\adb.exe" version
& "$env:ANDROID_HOME\emulator\emulator.exe" -accel-check
if ($LASTEXITCODE) {throw 'Android emulator acceleration unavailable.'}
