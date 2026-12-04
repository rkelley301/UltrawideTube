# Creates (or refreshes) a desktop shortcut to the built UltrawideTube.exe.
# Run after `npm run dist`:
#   npm run shortcut
# or directly:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\create-shortcut.ps1

param(
    # Must match BUILD_ROOT in scripts\build.js
    [string]$BuildRoot = $(if ($env:ULTRAWIDE_BUILD_ROOT) { $env:ULTRAWIDE_BUILD_ROOT } else { 'D:\Apps\UltrawideTube' })
)

$ErrorActionPreference = 'Stop'

$appDir      = Join-Path $BuildRoot 'dist\win-unpacked'
$exe         = Join-Path $appDir 'UltrawideTube.exe'
$icon        = Join-Path $appDir 'resources\icon.ico'   # copied there by electron-builder (extraResources)

if (-not (Test-Path $exe)) {
    Write-Error "Built app not found at $exe`nRun 'npm run dist' first."
}
if (-not (Test-Path $icon)) { $icon = $exe }              # fall back to the icon embedded in the .exe

# GetFolderPath handles a Desktop that OneDrive has redirected.
$desktop  = [Environment]::GetFolderPath('Desktop')
$lnkPath  = Join-Path $desktop 'UltrawideTube.lnk'

$shell    = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($lnkPath)
$shortcut.TargetPath       = $exe
$shortcut.WorkingDirectory = $appDir
$shortcut.IconLocation     = "$icon,0"
$shortcut.Description      = 'YouTube on the ultrawide, no pillarboxing'
$shortcut.WindowStyle      = 1
$shortcut.Save()

Write-Host "Shortcut created: $lnkPath"
Write-Host "  -> $exe"
