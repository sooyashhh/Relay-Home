# Per-user Windows deployment. Preserve existing files.
$ErrorActionPreference = 'Stop'
$repo = Split-Path (Split-Path $PSScriptRoot)
$source = Join-Path $repo 'deliverables\Relay Home 1.14.exe'
$folder = Join-Path $env:LOCALAPPDATA 'Relay Home'
$app = Join-Path $folder 'Relay Home 1.14.exe'
$installed = Join-Path $folder 'Relay Home 1.13.exe'
$safety = Join-Path $folder 'Relay Home 1.12.exe'
$automatic = Join-Path $folder 'Relay Home 1.11.exe'
$challenge = Join-Path $folder 'Relay Home 1.10.exe'
$profiles = Join-Path $folder 'Relay Home 1.9.exe'
$live = Join-Path $folder 'Relay Home 1.8.exe'
$entry = Join-Path $folder 'Relay Home 1.7.exe'
$security = Join-Path $folder 'Relay Home Security.exe'
$replay = Join-Path $folder 'Relay Home Replay.exe'
$studio = Join-Path $folder 'Relay Home Studio.exe'
$guard = Join-Path $folder 'Relay Home Guard.exe'
$mobile = Join-Path $folder 'Relay Home Mobile.exe'
$watch = Join-Path $folder 'Relay Home Watch.exe'
$shortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Relay Home.lnk'
$expected = (Get-Content -Raw -LiteralPath "$source.sha256").Trim()
if ((Get-FileHash -LiteralPath $source).Hash -ne $expected) { throw 'The Windows build differs from its recorded hash.' }
$shell = New-Object -ComObject WScript.Shell
if (Test-Path -LiteralPath $shortcut) {
    $target = $shell.CreateShortcut($shortcut).TargetPath
    if ($target -notin @((Join-Path $folder 'Relay Home.exe'),$app,$watch,$mobile,$guard,$studio,$replay,$security,$entry,$live,$profiles,$challenge,$automatic,$safety,$installed)) { throw 'An unrelated desktop shortcut was preserved.' }
    if ($target -ne $app) {
        $backup = Join-Path $folder 'Relay Home 1.0.lnk'
        if ($target -eq $watch) { $backup = Join-Path $folder 'Relay Home 1.1.lnk' }
        if ($target -eq $mobile) { $backup = Join-Path $folder 'Relay Home 1.2.lnk' }
        if ($target -eq $guard) { $backup = Join-Path $folder 'Relay Home 1.3.lnk' }
        if ($target -eq $studio) { $backup = Join-Path $folder 'Relay Home 1.4.lnk' }
        if ($target -eq $replay) { $backup = Join-Path $folder 'Relay Home 1.5.lnk' }
        if ($target -eq $security) { $backup = Join-Path $folder 'Relay Home 1.6.lnk' }
        if ($target -eq $automatic) { $backup = Join-Path $folder 'Relay Home 1.11.lnk' }
        if ($target -eq $safety) { $backup = Join-Path $folder 'Relay Home 1.12.lnk' }
        if ($target -eq $installed) { $backup = Join-Path $folder 'Relay Home 1.13.lnk' }
        if ($target -eq $challenge) { $backup = Join-Path $folder 'Relay Home 1.10.lnk' }
        if ($target -eq $profiles) { $backup = Join-Path $folder 'Relay Home 1.9.lnk' }
        if ($target -eq $live) { $backup = Join-Path $folder 'Relay Home 1.8.lnk' }
        if ($target -eq $entry) { $backup = Join-Path $folder 'Relay Home 1.7.lnk' }
        if (!(Test-Path -LiteralPath $backup)) { [IO.File]::Copy($shortcut,$backup,$false) }
        if ($shell.CreateShortcut($backup).TargetPath -ne $target) { throw 'Verify existing rollback shortcut.' }
    }
}
if (!(Test-Path -LiteralPath $folder)) { New-Item -ItemType Directory -Path $folder | Out-Null }
if (!(Test-Path -LiteralPath $app)) { [IO.File]::Copy($source,$app,$false) }
if ((Get-FileHash -LiteralPath $app).Hash -ne $expected) { throw 'Another installed build was preserved.' }
$adb = Join-Path $repo '.relay-cache\android-sdk\platform-tools\adb.exe'
$config = Join-Path $folder 'platform-tools.txt'
if ((Test-Path -LiteralPath $adb) -and !(Test-Path -LiteralPath $config)) { [IO.File]::WriteAllText($config,$adb) }
$link = $shell.CreateShortcut($shortcut)
$link.TargetPath = $app
$link.WorkingDirectory = $folder
$link.IconLocation = "$app,0"
$link.Description = 'Smart Home Security and Emergency Alert System'
$link.Save()
if ($shell.CreateShortcut($shortcut).TargetPath -ne $app) { throw 'Check the desktop shortcut.' }
# Keep the previous sign-in choice. Only migrate our exact prior command.
$runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$name = 'Relay Home Guard'
$prior = Get-ItemPropertyValue -LiteralPath $runKey -Name $name -ErrorAction SilentlyContinue
if ($prior -in @(('"' + $guard + '" --auto'),('"' + $studio + '" --auto'),('"' + $replay + '" --auto'),('"' + $security + '" --auto'),('"' + $entry + '" --auto'),('"' + $live + '" --auto'),('"' + $profiles + '" --auto'),('"' + $challenge + '" --auto'),('"' + $automatic + '" --auto'))) {
    $updated = '"' + $app + '" --auto'
    Set-ItemProperty -LiteralPath $runKey -Name $name -Value $updated
    if ((Get-ItemPropertyValue -LiteralPath $runKey -Name $name) -ne $updated) { throw 'Check Relay Home startup.' }
}
Write-Output $shortcut
