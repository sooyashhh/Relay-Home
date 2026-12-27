$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
$dir=New-Item -ItemType Directory -Path (Join-Path '.relay-cache' ('recovery-'+[guid]::NewGuid().ToString('N')))
$dir=$dir.FullName
$mongo=Join-Path $dir 'mongodb'
New-Item -ItemType Directory -Path $mongo | Out-Null
Copy-Item -LiteralPath (Join-Path $env:ProgramFiles 'MongoDB\Server\8.2\bin\mongod.exe') -Destination $mongo
New-Item -ItemType File -Path (Join-Path $dir 'isolated.test') | Out-Null
& .\node_modules\.bin\esbuild.cmd scripts/windows/runtime.ts --bundle --platform=node --target=node22 --external:playwright-core "--outfile=$dir\demo.cjs"
if($LASTEXITCODE){throw 'Hub bundle failed'}
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:exe /platform:x64 /main:RecoveryCheck /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll "/out:$dir\check.exe" scripts\windows\Launcher.cs scripts\windows\RecoveryCheck.cs
if($LASTEXITCODE){throw 'Launcher compile failed'}
& "$dir\check.exe" (Get-Command node.exe).Source
exit $LASTEXITCODE
