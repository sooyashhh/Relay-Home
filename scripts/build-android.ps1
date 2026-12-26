param([string]$Architectures = 'x86_64,arm64-v8a')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$localSdk = Join-Path $root '.relay-cache\android-sdk'
if (!(Test-Path "$env:ANDROID_HOME\platforms\android-36\android.jar") -and (Test-Path $localSdk)) {
    $env:ANDROID_HOME = $localSdk
}
if (!(Test-Path "$env:ANDROID_HOME\platforms\android-36\android.jar")) {throw 'Install Android SDK platform 36 and set ANDROID_HOME.'}
if (!(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
    $javac = (Get-Command javac -ErrorAction Stop).Source
    $env:JAVA_HOME = Split-Path (Split-Path $javac)
}
$cache = Join-Path $root '.relay-cache'
$previousGradleHome = $env:GRADLE_USER_HOME
# Keep React Native prefab header paths below Ninja's 260-character limit on Windows.
$drive = 'R:', 'Q:', 'P:', 'O:' | Where-Object { !(Test-Path "$_\") } | Select-Object -First 1
if (!$drive) {throw 'A free drive letter from O through R is needed for the temporary build cache mapping.'}
New-Item -ItemType Directory -Force $cache | Out-Null
& subst.exe $drive $cache
if ($LASTEXITCODE) {throw 'Could not map the project cache to a short path.'}
$env:GRADLE_USER_HOME = "$drive\gradle"
$env:ANDROID_USER_HOME = Join-Path $root '.relay-cache\android-user'
Push-Location (Join-Path $root 'apps\android\android')
try {
    & .\gradlew.bat :app:assembleDebug "-PreactNativeArchitectures=$Architectures" --no-daemon --max-workers=3 --console=plain
    if ($LASTEXITCODE -ne 0) {throw "Android build failed with exit $LASTEXITCODE"}
    Get-Item app\build\outputs\apk\debug\app-debug.apk | Select-Object FullName,Length
} finally {
    Pop-Location
    $env:GRADLE_USER_HOME = $previousGradleHome
    & subst.exe $drive /D
}
