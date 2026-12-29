$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
$portable=Test-Path -LiteralPath '.\Offline\hall.cjs'
if (!$portable -and !(Test-Path -LiteralPath '.\node_modules\.bin\tsx.cmd')) { throw 'Use the prepared development checkout with dependencies installed.' }
Add-Type -AssemblyName System.Windows.Forms
$dialog=New-Object System.Windows.Forms.OpenFileDialog
$dialog.Title='Choose an authorized local recording to analyze'
$dialog.Filter='Video (*.mp4;*.mov;*.m4v)|*.mp4;*.mov;*.m4v'
try {
    if ($dialog.ShowDialog() -ne 'OK') { exit 0 }
    $video=$dialog.FileName
} finally { $dialog.Dispose() }
if ($portable) {
    Push-Location -LiteralPath '.\Offline'
    try { & .\node.exe .\hall.cjs $video --portable } finally { Pop-Location }
} else {
    & node --import tsx scripts/hall-review.ts $video
}
if ($LASTEXITCODE) { exit $LASTEXITCODE }
Write-Output 'Keep the analysis private alongside the original. Opening the offline lab.'
& .\Open-Exam-Lab.cmd --recording
exit $LASTEXITCODE
