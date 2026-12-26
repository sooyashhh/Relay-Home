param([ValidatePattern('^[a-zA-Z0-9-]+$')][string]$Name = 'checkpoint', [switch]$IncludeWindows)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Push-Location (Split-Path $PSScriptRoot)
try {
    $paths = @(git ls-files --cached --others --exclude-standard -- .gitignore .env.example AGENTS.md HANDOFF.md MASTER.md README.md START-HERE.txt Start-Demo.cmd package.json package-lock.json tsconfig.json eslint.config.mjs apps packages ml tests scripts evidence deliverables/android deliverables/report deliverables/paper deliverables/presentation)
    if ($LASTEXITCODE) { throw 'Run in the Relay Home Git workspace.' }
    $root = (Get-Location).Path
    if ($IncludeWindows) {
        $native='deliverables/Relay Home 1.14.exe'
        $phone='deliverables/android/RelayHome-1.14.apk'
        if ((Get-FileHash -LiteralPath $phone).Hash -ne (Get-Content -Raw -LiteralPath "$phone.sha256").Trim()) {
            throw 'Android APK digest mismatch'
        }
        if ((Get-FileHash -LiteralPath $native).Hash -ne (Get-Content -Raw -LiteralPath "$native.sha256").Trim()) {
            throw 'Windows executable digest mismatch'
        }
        $paths += $native, "$native.sha256"
    }
    $paths += Get-ChildItem apps/web/dist -Recurse -File | ForEach-Object { $_.FullName.Substring($root.Length+1).Replace('\','/') }
    $paths = $paths | Sort-Object -Unique
    foreach ($path in $paths) {
        if ($path -match '(^|/)incident-photos/|\.sealed(\.tmp)?$') {throw 'Private incident snapshots cannot be packaged'}
        if ($path -match '(^|/)family-v1\.bin(\.tmp)?$') {throw 'Private profile storage cannot be packaged'}
        if ($path -match '(^|/)(night-check\.json(\.tmp)?|wifi-identity\.json|paired-receiver\.json|platform-tools\.txt|wifi-address\.txt)$') { throw "Private runtime file $path" }
        if ($path -match '(^|/)(\.env(?!\.example$)|\.relay-|node_modules/|\.gradle/|\.cxx/|build/|local\.properties|secrets?\b|credentials?\b)|\.(log|key|pem|p12|pfx|keystore|jks|db|sqlite3?|zip)$' -or
            (Get-Item -LiteralPath $path -Force).Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) { throw "Review excluded path $path" }
    }
    $requiredPaths = @(
        'deliverables/android/RelayHome-1.14.apk','deliverables/android/RelayHome-1.14.apk.sha256',
        'apps/web/src/InternetAlerts.tsx','scripts/windows/internet-alerts.ts',
        'apps/android/android/app/src/main/java/org/relayhome/demo/InternetAlerts.kt',
        'packages/core/src/recorder.ts','evidence/entry/recorder-alerts.md',
        'deliverables/android/RelayHome-1.13.apk','deliverables/android/RelayHome-1.13.apk.sha256',
        'apps/web/src/CameraInputs.tsx','apps/android/ExternalCamera.tsx','packages/core/src/posture.ts',
        'apps/android/android/app/src/main/java/org/relayhome/demo/CameraInput.kt',
        'apps/android/android/app/src/main/java/org/relayhome/demo/Posture.kt',
        'packages/core/src/incident-review.ts','evidence/entry/installed-cameras.md',
        'apps/web/src/Safety.tsx','apps/android/Safety.tsx','packages/core/src/protection.ts','scripts/windows/photos.ts','scripts/windows/sealed.ts',
        'apps/android/android/app/src/main/java/org/relayhome/demo/IncidentPhotos.kt','apps/android/android/app/src/main/java/org/relayhome/demo/Protection.kt',
        'apps/android/android/app/src/main/java/org/relayhome/demo/Emergency.kt','evidence/entry/live-protection.md',
        'deliverables/android/RelayHome-1.12.apk','deliverables/android/RelayHome-1.12.apk.sha256',
        'scripts/windows/automatic-family.ts','apps/android/android/app/src/main/java/org/relayhome/demo/AutomaticFamily.kt',
        'evidence/entry/automatic-family.md',
        'deliverables/android/RelayHome-1.11.apk','deliverables/android/RelayHome-1.11.apk.sha256',
        'apps/vision/anti-spoof-mn3.onnx','apps/vision/LICENSE-anti-spoof-mn3.txt',
        'scripts/windows/live-check.ts','apps/android/android/app/src/main/java/org/relayhome/demo/LiveCheck.kt',
        'evidence/entry/anti-spoofing.md',
        'deliverables/android/RelayHome-1.10.apk','deliverables/android/RelayHome-1.10.apk.sha256',
        'apps/vision/person.onnx','apps/vision/face.onnx','apps/vision/family.onnx','apps/vision/SOURCES.txt',
        'scripts/windows/vision-worker.ts','apps/web/src/PeoplePanel.tsx','apps/android/PeopleSettings.tsx',
        'apps/android/android/app/src/main/java/org/relayhome/demo/People.kt','evidence/entry/person-camera.md',
        'deliverables/android/RelayHome-1.9.apk','deliverables/android/RelayHome-1.9.apk.sha256',
        'packages/core/src/entry-lens.ts','apps/android/android/app/src/main/java/org/relayhome/demo/EntryLens.kt',
        'deliverables/android/RelayHome-1.8.apk','deliverables/android/RelayHome-1.8.apk.sha256',
        'apps/web/src/EntryDrills.tsx','apps/web/src/entry-drills.css','apps/web/src/HouseView.tsx',
        'apps/server/src/perimeter.ts','packages/core/src/perimeter.ts',
        'deliverables/android/RelayHome-1.7.apk','deliverables/android/RelayHome-1.7.apk.sha256',
        'apps/web/src/SecurityHome.tsx','apps/web/src/security.css','scripts/windows/night-check.ts','tests/night.test.ts',
        'deliverables/android/RelayHome-1.6-security.apk','deliverables/android/RelayHome-1.6-security.apk.sha256',
        'evidence/security/checks.md','evidence/security/home-light-1366.png','evidence/security/home-dark-390.png',
        'evidence/security/home-dark-1366.png','evidence/security/home-light-390.png',
        'evidence/security/android-home.png','evidence/security/android-dark.png','evidence/security/android-address.png',
        'apps/web/src/recordings.css','scripts/recording-check.ts','evidence/replay/checks.md',
        'evidence/replay/theft.png','evidence/replay/phone.png','evidence/replay/offline.png',
        'evidence/replay/watch-phone.png','evidence/replay/history.png','evidence/replay/entry.png',
        'evidence/replay/dark.png','evidence/replay/dark-phone.png',
        'apps/web/src/Studio.tsx','apps/web/src/studio.css','apps/web/src/home/scene.ts',
        'scripts/studio-check.ts','scripts/studio-objects.ts','tests/lab.test.ts',
        'evidence/studio/checks.md','evidence/studio/theft.png','evidence/studio/smoke-phone.png',
        'apps/android/Continuous.tsx','scripts/windows/background.ts','scripts/windows/wireless.ts',
        'scripts/continuous-check.ts','scripts/tray-check.ts','tests/wireless.test.ts',
        'evidence/continuous/checks.md','deliverables/android/RelayHome-1.3-guard.apk',
        'deliverables/android/RelayHome-1.3-guard.apk.sha256',
        'Start-Demo.cmd','START-HERE.txt','scripts/live-demo.ts','apps/web/src/HandsOn.tsx',
        'apps/web/dist/index.html','apps/web/dist/resident-sw.js','ml/artifacts/personalized.json',
        'ml/artifacts/withoutRoutine.json','ml/artifacts/predictions.csv','HANDOFF.md','README.md',
        '.env.example','package-lock.json','deliverables/android/RelayHome-1.0-demo.apk',
        'evidence/delivery.csv','evidence/offline/replay.json','deliverables/report/results-v1.json',
        'deliverables/report/demo-script.md','deliverables/report/acceptance.md',
        'deliverables/report/Relay-Home-Report.docx','deliverables/report/Relay-Home-Report.pdf',
        'deliverables/paper/Relay-Home-Paper.docx','deliverables/paper/Relay-Home-Paper.pdf',
        'deliverables/presentation/Relay-Home-Viva.pptx','deliverables/presentation/cues.json'
    )
    $html = Get-Content -LiteralPath 'apps/web/dist/index.html' -Raw
    foreach ($asset in [regex]::Matches($html, '(?:src|href)="/(assets/[^"]+)"')) {
        $requiredPaths += 'apps/web/dist/' + $asset.Groups[1].Value
    }
    foreach ($required in $requiredPaths) {
        if ($paths -notcontains $required) { throw "Missing $required" }
    }
    $zip = Join-Path $root "deliverables/RelayHome-$Name.zip"
    $archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
    try {
        foreach ($path in $paths) {
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $root $path), $path)
        }
    } finally { $archive.Dispose() }
    $read = [IO.Compression.ZipFile]::OpenRead($zip)
    try {
        if ($read.Entries.Count -ne $paths.Count) { throw 'Archive count mismatch' }
        foreach ($item in $read.Entries) {
            $stream = $item.Open()
            try {
                if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $item.FullName).Hash) { throw "Mismatch for $($item.FullName)" }
            } finally { $stream.Dispose() }
        }
        Write-Output "Verified $($paths.Count) files."
    } finally { $read.Dispose() }
    $digest = Get-FileHash -LiteralPath $zip -Algorithm SHA256
    Set-Content -LiteralPath "$zip.sha256" -Value $digest.Hash -Encoding ascii -NoNewline
    $digest
} finally { Pop-Location }
