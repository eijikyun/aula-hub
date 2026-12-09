# Genera build/icon.ico, build/icon.png y public/favicon.png con System.Drawing
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Add-Type -AssemblyName System.Drawing

$buildDir = Join-Path $raiz 'build'
$pubDir = Join-Path $raiz 'public'
New-Item -ItemType Directory -Force $buildDir | Out-Null
New-Item -ItemType Directory -Force $pubDir | Out-Null

function New-RoundedRect([System.Drawing.RectangleF]$rect, [float]$r) {
    $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $gp.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
    $gp.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
    $gp.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
    $gp.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
    $gp.CloseFigure()
    return $gp
}

function Draw-AppIcon([int]$size) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.Clear([System.Drawing.Color]::Transparent)

    $u = $size / 64.0
    $rect = New-Object System.Drawing.RectangleF (2*$u), (2*$u), (60*$u), (60*$u)
    $gp = New-RoundedRect $rect (14*$u)

    $grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        [System.Drawing.PointF]::new(0, 0),
        [System.Drawing.PointF]::new($size, $size),
        [System.Drawing.Color]::FromArgb(67, 189, 10),
        [System.Drawing.Color]::FromArgb(44, 134, 0)
    )
    $g.FillPath($grad, $gp)

    # Birrete blanco (graduation cap)
    $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $soft = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(230, 245, 225))
    $diamond = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(32*$u, 15*$u),
        [System.Drawing.PointF]::new(52*$u, 26*$u),
        [System.Drawing.PointF]::new(32*$u, 37*$u),
        [System.Drawing.PointF]::new(12*$u, 26*$u)
    )
    $g.FillPolygon($white, $diamond)

    # Copa inferior
    $cup = New-Object System.Drawing.Drawing2D.GraphicsPath
    $cup.AddPolygon([System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(20*$u, 32*$u),
        [System.Drawing.PointF]::new(32*$u, 38.5*$u),
        [System.Drawing.PointF]::new(44*$u, 32*$u),
        [System.Drawing.PointF]::new(44*$u, 42*$u),
        [System.Drawing.PointF]::new(32*$u, 48*$u),
        [System.Drawing.PointF]::new(20*$u, 42*$u)
    ))
    $g.FillPath($soft, $cup)

    # Borla lateral
    $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([Math]::Max(1.2, 2.4*$u))
    $pen.StartCap = 'Round'
    $pen.EndCap = 'Round'
    $g.DrawLine($pen, 48*$u, 28.5*$u, 48*$u, 43*$u)
    $g.FillEllipse($white, 45.5*$u, 41.5*$u, 5*$u, 5*$u)

    $pen.Dispose(); $cup.Dispose(); $soft.Dispose(); $white.Dispose(); $grad.Dispose(); $gp.Dispose(); $g.Dispose()
    return $bmp
}

$tamanos = 16, 24, 32, 48, 64, 128, 256
$pngs = foreach ($t in $tamanos) {
    $bmp = Draw-AppIcon $t
    if ($t -eq 256) {
        $bmp.Save((Join-Path $buildDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
    }
    if ($t -eq 64) {
        $bmp.Save((Join-Path $pubDir 'favicon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
    }
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    ,$ms.ToArray()
}

$ico = Join-Path $buildDir 'icon.ico'
$fs = [System.IO.File]::Create($ico)
$bw = New-Object System.IO.BinaryWriter $fs
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]$tamanos.Count)
$offset = 6 + 16 * $tamanos.Count
for ($i = 0; $i -lt $tamanos.Count; $i++) {
    $t = $tamanos[$i]; $b = if ($t -ge 256) { 0 } else { $t }
    $bw.Write([byte]$b); $bw.Write([byte]$b); $bw.Write([byte]0); $bw.Write([byte]0)
    $bw.Write([UInt16]1); $bw.Write([UInt16]32)
    $bw.Write([UInt32]$pngs[$i].Length); $bw.Write([UInt32]$offset)
    $offset += $pngs[$i].Length
}
foreach ($p in $pngs) { $bw.Write($p) }
$bw.Close()
$fs.Dispose()
Write-Host "Iconos generados en $buildDir y $pubDir"
