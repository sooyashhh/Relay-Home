param([int]$Port = 27017, [string]$Binary = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
if (!$Binary) {
    $binCommand = Get-Command mongod -ErrorAction SilentlyContinue
    if ($binCommand) { $Binary = $binCommand.Source }
    else { $Binary = (Get-ChildItem "$env:ProgramFiles\MongoDB\Server\*\bin\mongod.exe" | Sort-Object FullName -Descending | Select-Object -First 1).FullName }
}
if (!$Binary) { throw 'MongoDB Server is required.' }
$storage = Join-Path $root ".relay-data\mongo-$Port"
New-Item -ItemType Directory -Force $storage | Out-Null
& $Binary --bind_ip 127.0.0.1 --port $Port --dbpath $storage
exit $LASTEXITCODE
