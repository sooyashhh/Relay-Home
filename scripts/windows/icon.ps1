param([Parameter(Mandatory=$true)][string]$Path)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$canvas = [Drawing.Bitmap]::new(64,64)
$g = [Drawing.Graphics]::FromImage($canvas)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([Drawing.Color]::Transparent)
$green = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#194F45'))
$line = [Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml('#F9F7EA'),4)
$line.LineJoin = 'Round'
$g.FillEllipse($green,1,1,62,62)
$points = [Drawing.Point[]]@(
  [Drawing.Point]::new(15,29),[Drawing.Point]::new(32,15),
  [Drawing.Point]::new(49,29),[Drawing.Point]::new(49,47),
  [Drawing.Point]::new(15,47)
)
$g.DrawPolygon($line,$points)
$g.FillEllipse([Drawing.Brushes]::Aquamarine,27,29,10,10)
$icon = [Drawing.Icon]::FromHandle($canvas.GetHicon())
$file = [IO.File]::Create($Path)
try { $icon.Save($file) } finally {
  $file.Dispose()
  $icon.Dispose()
  $line.Dispose()
  $green.Dispose()
  $g.Dispose()
  $canvas.Dispose()
}
