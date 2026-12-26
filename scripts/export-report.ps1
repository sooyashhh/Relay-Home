param([string]$OutputDirectory = '.relay-cache\report-review', [switch]$Paper)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$source = Join-Path $root 'deliverables\report\Relay-Home-Report.docx'
if ($Paper) { $source = Join-Path $root 'deliverables\paper\Relay-Home-Paper.docx' }
$folder = New-Item -ItemType Directory -Force (Join-Path $root $OutputDirectory)
$target = Join-Path $folder.FullName ([IO.Path]::GetFileNameWithoutExtension($source) + '.pdf')
$word = New-Object -ComObject Word.Application
$report = $null
try {
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3
    $report = $word.Documents.Open($source,$false,$true,$false)
    $report.Repaginate()
    $report.ExportAsFixedFormat($target,17)
    Get-Item -LiteralPath $target | Select-Object FullName,Length
} finally {
    if ($report) { $report.Close(0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($report) }
    $word.Quit(0)
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
