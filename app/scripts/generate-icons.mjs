import { execFileSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir, tmpdir } from "node:os";

const iconFileName = "ChatGPT Image 2026年6月7日 20_55_27.png";
const sourceIcon = resolve(homedir(), "Downloads", iconFileName);
const resRoot = resolve("android", "app", "src", "main", "res");

if (!existsSync(sourceIcon)) {
  throw new Error(`Icon source not found: ${sourceIcon}`);
}

const script = String.raw`
param($sourceIcon, $resRoot)
Add-Type -AssemblyName System.Drawing

function Get-ContentBounds($Image) {
  $left = $Image.Width
  $top = $Image.Height
  $right = -1
  $bottom = -1

  $bitmap = New-Object System.Drawing.Bitmap $Image
  try {
    for ($y = 0; $y -lt $bitmap.Height; $y++) {
      for ($x = 0; $x -lt $bitmap.Width; $x++) {
        $pixel = $bitmap.GetPixel($x, $y)
        if (-not ($pixel.R -gt 246 -and $pixel.G -gt 246 -and $pixel.B -gt 246)) {
          if ($x -lt $left) { $left = $x }
          if ($x -gt $right) { $right = $x }
          if ($y -lt $top) { $top = $y }
          if ($y -gt $bottom) { $bottom = $y }
        }
      }
    }

    if ($right -lt $left -or $bottom -lt $top) {
      return New-Object System.Drawing.Rectangle 0, 0, $Image.Width, $Image.Height
    }

    return New-Object System.Drawing.Rectangle $left, $top, ($right - $left + 1), ($bottom - $top + 1)
  } finally {
    $bitmap.Dispose()
  }
}

function Replace-LightPixels($Bitmap) {
  $replacement = [System.Drawing.Color]::FromArgb(18, 17, 14)
  for ($y = 0; $y -lt $Bitmap.Height; $y++) {
    for ($x = 0; $x -lt $Bitmap.Width; $x++) {
      $pixel = $Bitmap.GetPixel($x, $y)
      if ($pixel.R -gt 170 -and $pixel.G -gt 170 -and $pixel.B -gt 170) {
        $Bitmap.SetPixel($x, $y, $replacement)
      }
    }
  }
}

function Save-ResizedPng($Source, $Destination, $Size) {
  $image = [System.Drawing.Image]::FromFile($Source)
  try {
    $sourceRect = Get-ContentBounds $image
    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
      $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $graphics.Clear([System.Drawing.Color]::FromArgb(18, 17, 14))
      $padding = [Math]::Round($Size * 0.08)
      $contentSize = $Size - ($padding * 2)
      $destRect = New-Object System.Drawing.Rectangle $padding, $padding, $contentSize, $contentSize
      $graphics.DrawImage($image, $destRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
      Replace-LightPixels $bitmap
      New-Item -ItemType Directory -Force -Path (Split-Path $Destination) | Out-Null
      $bitmap.Save($Destination, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $graphics.Dispose()
      $bitmap.Dispose()
    }
  } finally {
    $image.Dispose()
  }
}

function Save-PaddedForegroundPng($Source, $Destination, $Size, $ContentScale = 0.6) {
  $image = [System.Drawing.Image]::FromFile($Source)
  try {
    $sourceRect = Get-ContentBounds $image
    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
      $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $graphics.Clear([System.Drawing.Color]::FromArgb(18, 17, 14))
      $contentSize = [Math]::Round($Size * $ContentScale)
      $offset = [Math]::Round(($Size - $contentSize) / 2)
      $destRect = New-Object System.Drawing.Rectangle $offset, $offset, $contentSize, $contentSize
      $graphics.DrawImage($image, $destRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
      Replace-LightPixels $bitmap
      New-Item -ItemType Directory -Force -Path (Split-Path $Destination) | Out-Null
      $bitmap.Save($Destination, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $graphics.Dispose()
      $bitmap.Dispose()
    }
  } finally {
    $image.Dispose()
  }
}

$launcherSizes = @{
  "mipmap-mdpi" = 48
  "mipmap-hdpi" = 72
  "mipmap-xhdpi" = 96
  "mipmap-xxhdpi" = 144
  "mipmap-xxxhdpi" = 192
}

$foregroundSizes = @{
  "mipmap-mdpi" = 108
  "mipmap-hdpi" = 162
  "mipmap-xhdpi" = 216
  "mipmap-xxhdpi" = 324
  "mipmap-xxxhdpi" = 432
}

foreach ($density in $launcherSizes.Keys) {
  $dir = Join-Path $resRoot $density
  Save-ResizedPng $sourceIcon (Join-Path $dir "ic_launcher.png") $launcherSizes[$density]
  Save-ResizedPng $sourceIcon (Join-Path $dir "ic_launcher_round.png") $launcherSizes[$density]
  Save-PaddedForegroundPng $sourceIcon (Join-Path $dir "ic_launcher_foreground.png") $foregroundSizes[$density]
}
`;

const tempScript = join(tmpdir(), "jiyibi-generate-icons.ps1");
writeFileSync(tempScript, script, "utf8");

try {
  execFileSync("powershell.exe", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    tempScript,
    sourceIcon,
    resRoot,
  ], {
    cwd: resolve(join(".")),
    stdio: "inherit",
  });
} finally {
  rmSync(tempScript, { force: true });
}

console.log(`Launcher icons generated from ${sourceIcon}`);
