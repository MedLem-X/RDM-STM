# =====================================================================
#  SimulAPI 2.0 - generation de l'icone multi-resolutions (app.ico)
#  Format ICO classique (DIB 32 bits) : compatible GDI+, csc.exe,
#  Explorateur Windows et WebView2.
#  Usage : powershell -ExecutionPolicy Bypass -File build\make-icon.ps1
# =====================================================================
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$outPath = Join-Path $PSScriptRoot "app.ico"
$sizes = @(16, 24, 32, 48, 64, 128, 256)
$images = New-Object System.Collections.ArrayList

function New-RoundedPath([System.Drawing.RectangleF]$rect, [float]$radius) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
    $path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
    $path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
    $path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function ConvertTo-IconDib([System.Drawing.Bitmap]$bmp) {
    $size = $bmp.Width
    $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
    $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $stride = $data.Stride
    $raw = New-Object byte[] ($stride * $size)
    [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $raw, 0, $raw.Length)
    $bmp.UnlockBits($data)

    $maskRow = [int]([math]::Ceiling($size / 32.0) * 4)
    $maskSize = $maskRow * $size
    $xorSize = $size * $size * 4
    $imageSize = 40 + $xorSize + $maskSize

    $ms = New-Object System.IO.MemoryStream
    $w = New-Object System.IO.BinaryWriter($ms)
    $w.Write([uint32]40)
    $w.Write([int32]$size)
    $w.Write([int32]($size * 2))
    $w.Write([uint16]1)
    $w.Write([uint16]32)
    $w.Write([uint32]0)
    $w.Write([uint32]($xorSize + $maskSize))
    $w.Write([int32]0)
    $w.Write([int32]0)
    $w.Write([uint32]0)
    $w.Write([uint32]0)

    for ($y = $size - 1; $y -ge 0; $y--) {
        $w.Write($raw, ($y * $stride), ($size * 4))
    }
    $w.Write((New-Object byte[] $maskSize))
    $w.Flush()
    $bytes = $ms.ToArray()
    $w.Dispose()
    $ms.Dispose()
    return ,$bytes
}

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [float][math]::Max(0.5, $size * 0.035)
    $rect = New-Object System.Drawing.RectangleF($pad, $pad, ($size - 2 * $pad), ($size - 2 * $pad))
    $path = New-RoundedPath $rect ([float]($size * 0.23))

    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(59, 130, 246), [System.Drawing.Color]::FromArgb(29, 78, 216), [float]135)
    $g.FillPath($brush, $path)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(126, 168, 255), [float][math]::Max(0.8, $size * 0.018))
    $g.DrawPath($pen, $path)

    $fontSize = [float]($size * 0.30)
    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $textRect = New-Object System.Drawing.RectangleF(0, ($size * 0.02), $size, $size)
    $g.DrawString("API", $font, [System.Drawing.Brushes]::White, $textRect, $format)

    $dot = [float]($size * 0.27)
    $dx = [float]($size - $pad - $dot + $size * 0.02)
    $dy = [float]($pad - $size * 0.02)
    $dotPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(11, 20, 36), [float][math]::Max(0.7, $size * 0.05))
    $g.FillEllipse([System.Drawing.Brushes]::LimeGreen, $dx, $dy, $dot, $dot)
    $g.DrawEllipse($dotPen, $dx, $dy, $dot, $dot)

    $g.Dispose()
    [void]$images.Add((ConvertTo-IconDib $bmp))
    $bmp.Dispose()
}

$icoStream = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($icoStream)
$writer.Write([uint16]0)
$writer.Write([uint16]1)
$writer.Write([uint16]$images.Count)

$offset = 6 + (16 * $images.Count)
for ($i = 0; $i -lt $images.Count; $i++) {
    $size = $sizes[$i]
    $w = if ($size -ge 256) { 0 } else { $size }
    $writer.Write([byte]$w)
    $writer.Write([byte]$w)
    $writer.Write([byte]0)
    $writer.Write([byte]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]32)
    $writer.Write([uint32]$images[$i].Length)
    $writer.Write([uint32]$offset)
    $offset += $images[$i].Length
}
foreach ($bytes in $images) { $writer.Write($bytes) }
$writer.Flush()
[System.IO.File]::WriteAllBytes($outPath, $icoStream.ToArray())
$writer.Dispose()
$icoStream.Dispose()

Write-Host ("Icone generee : {0} ({1} octets, {2} resolutions)" -f $outPath, (Get-Item $outPath).Length, $images.Count)
