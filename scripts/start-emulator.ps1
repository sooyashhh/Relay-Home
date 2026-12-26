param(
    [switch]$Headless,
    [switch]$Install,
    [switch]$EmulatedCamera,
    [ValidatePattern('^[a-zA-Z0-9-]{1,32}$')][string]$FreshName
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$env:ANDROID_HOME = Join-Path $root '.relay-cache\android-sdk'
$env:ANDROID_USER_HOME = Join-Path $root '.relay-cache\android-user'
$env:ANDROID_AVD_HOME = Join-Path $env:ANDROID_USER_HOME 'avd'
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
$emulator = Join-Path $env:ANDROID_HOME 'emulator\emulator.exe'
$serial = 'emulator-5580'
if ($FreshName) {
    if ($Install) { throw 'For fresh verification, let the fresh-start check perform the first install.' }
    if (& $adb devices | Select-String '^emulator-5580\s') { throw 'Stop the project AVD before booting a fresh profile.' }
    $env:ANDROID_AVD_HOME = Join-Path $env:ANDROID_USER_HOME "avd-$FreshName"
    if (Test-Path -LiteralPath $env:ANDROID_AVD_HOME) { throw 'Choose a new profile name. Existing profiles are retained.' }
}
if (!(Test-Path "$env:ANDROID_HOME\system-images\android-35\default\x86_64\system.img")) {
    throw 'Install the project-local Android 35 AOSP x86_64 system image.'
}
if (!(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
    $env:JAVA_HOME = Split-Path (Split-Path (Get-Command javac).Source)
}
if (!(Test-Path "$env:ANDROID_AVD_HOME\RelayHome35.ini")) {
    New-Item -ItemType Directory -Force $env:ANDROID_AVD_HOME | Out-Null
    'no' | & "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd --name RelayHome35 --package 'system-images;android-35;default;x86_64' --device pixel_5
    if ($LASTEXITCODE) {throw 'Could not create RelayHome35.'}
}
if (!(& $adb devices | Select-String '^emulator-5580\s')) {
    $config = Join-Path $env:ANDROID_AVD_HOME 'RelayHome35.avd\config.ini'
    $settings = (Get-Content $config -Raw) -replace 'hw.lcd.width=\d+', 'hw.lcd.width=720' -replace 'hw.lcd.height=\d+', 'hw.lcd.height=1600' -replace 'hw.lcd.density=\d+', 'hw.lcd.density=320'
    Set-Content $config $settings -Encoding ascii
    $options = '-avd RelayHome35 -port 5580 -no-snapshot -no-boot-anim -gpu host -feature -Vulkan,-GLDirectMem,-QuickbootFileBacked -cores 1 -no-metrics'
    if ($Headless) { $options += ' -no-window' }
    if ($EmulatedCamera) { $options += ' -camera-back emulated -camera-front emulated -no-audio' }
    $window = if ($Headless) {'Hidden'} else {'Normal'}
    Start-Process -FilePath $emulator -WindowStyle $window -ArgumentList $options -RedirectStandardOutput "$root\.relay-cache\emulator.log" -RedirectStandardError "$root\.relay-cache\emulator-error.log"
}
$deadline = (Get-Date).AddMinutes(6)
do {
    if ((Get-Date) -gt $deadline) {throw 'Boot timed out. Inspect .relay-cache/emulator.log and emulator-error.log.'}
    Start-Sleep -Seconds 3
    $ready = & $adb -s $serial shell getprop sys.boot_completed 2>$null
} until ($ready -eq '1')
if (!(& $adb -s $serial emu avd name | Select-String '^RelayHome35\s*$')) {
    throw 'Port 5580 belongs to another emulator.'
}
& $adb -s $serial shell wm size 720x1600
& $adb -s $serial shell wm density 320
& $adb -s $serial shell wm dismiss-keyguard
if ($Install) {
    & $adb -s $serial install -r "$root\apps\android\android\app\build\outputs\apk\debug\app-debug.apk"
    if ($LASTEXITCODE) {throw 'APK installation failed.'}
}
Write-Output "RelayHome35 ready on $serial"


