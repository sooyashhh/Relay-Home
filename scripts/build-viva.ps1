param([ValidatePattern('^[a-zA-Z0-9-]+$')][string]$Name = (Get-Date -Format 'yyyyMMdd-HHmmss'))
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot)
try {
    foreach ($key in 'RUNTIME_NODE','RUNTIME_PYTHON','RUNTIME_NODE_MODULES','SKILL_DIR') {
        $path = [Environment]::GetEnvironmentVariable($key)
        if (!$path -or !(Test-Path -LiteralPath $path)) { throw "Set $key to a valid authoring path." }
    }
    $target = ".relay-cache/viva-final/$Name.pptx"
    if (Test-Path -LiteralPath $target) { throw 'Choose a new output name.' }
    $dir = New-Item -ItemType Directory -Force .relay-cache/viva
    $link = Join-Path $dir.FullName 'node_modules'
    if (!(Test-Path -LiteralPath $link)) {
        New-Item -ItemType Junction -Path $link -Target $env:RUNTIME_NODE_MODULES | Out-Null
    }
    Copy-Item scripts/viva.mjs .relay-cache/viva/build.mjs
    & $env:RUNTIME_NODE .relay-cache/viva/build.mjs $Name
    if ($LASTEXITCODE) { throw 'Presentation export failed.' }
    & $env:RUNTIME_PYTHON scripts/verify-viva.py $target .relay-cache/viva/cues.json
    if ($LASTEXITCODE) { throw 'Review the presentation before use.' }
    Get-FileHash -LiteralPath $target
} finally { Pop-Location }
