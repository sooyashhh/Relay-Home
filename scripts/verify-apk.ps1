param(
    [string]$Apk = 'apps\android\android\app\build\outputs\apk\debug\app-debug.apk',
    [string]$Architectures = 'x86_64,arm64-v8a'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
if (![System.IO.Path]::IsPathRooted($Apk)) { $Apk = Join-Path $root $Apk }
if (!(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
    $env:JAVA_HOME = Split-Path (Split-Path (Get-Command javac).Source)
}
$signer = Join-Path $root '.relay-cache\android-sdk\build-tools\36.0.0\apksigner.bat'
if (!(Test-Path $signer)) { $signer = Join-Path $env:ANDROID_HOME 'build-tools\36.0.0\apksigner.bat' }
& $signer verify --verbose $Apk
if ($LASTEXITCODE) {throw 'APK signature verification failed.'}
$files = & tar.exe -tf $Apk
if ($LASTEXITCODE) {throw 'Invalid APK archive.'}
$expected = @('assets/index.android.bundle')
foreach ($abi in $Architectures.Split(',')) {
    $expected += "lib/$abi/libreactnative.so"
    $expected += "lib/$abi/libhermes.so"
}
foreach ($entry in $expected) {
    if ($files -notcontains $entry) {throw "Missing APK entry $entry"}
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($Apk)
try {
    foreach ($suffix in '', '-night') {
        $name = 'assets_apartment' + $suffix.Replace('-', '') + '.png'
        $entries = @($archive.Entries | Where-Object Name -eq $name)
        if ($entries.Count -ne 1) { throw "Expected one $name asset." }
        $stream = $entries[0].Open()
        try {
            $source = Join-Path $root "apps/android/assets/apartment$suffix.png"
            if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $source).Hash) {
                throw "Bundled $name differs from current scene export."
            }
        } finally { $stream.Dispose() }
    }
} finally { $archive.Dispose() }
if ($files -match '\.(keystore|jks|pem)$') {throw 'Unexpected signing material inside APK.'}
Get-FileHash -LiteralPath $Apk -Algorithm SHA256
