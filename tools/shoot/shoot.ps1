# Shoot a screen of the running dev server at two sizes (side by side) into one PNG, with headless Edge.
# Dev-only tool. ASCII only on purpose (Windows PowerShell 5.1 reads BOM-less files as ANSI).
# Usage (PowerShell, with "npm run dev" running):
#   & '.\tools\shoot\shoot.ps1' -Path '/?gallery=game-you&still' -Out 'C:\path\out.png'
#   -Path   : path on the dev server (default '/'). Gallery pages (src/dev/Gallery.jsx): board, board-mid,
#             game-you, game-cpu, game-setup, title, tutorial, over-solo, over-vs, rules, feedback, audio.
#             Add '&still' to a gallery path: framer-motion animations do not progress under headless
#             virtual time, so '&still' skips them and shows the settled screen.
#   -Port   : dev server port (default 5173)
#   -W1/-H1 : first frame size (default 375x812)   -W2/-H2 : second frame size (default 375x560)
#   -Scale  : device scale factor (default 2)
#   -Budget : virtual time to let the page settle, in ms (default 9000)
param(
  [string]$Path = '/',
  [Parameter(Mandatory = $true)][string]$Out,
  [int]$Port = 5173,
  [int]$W1 = 375, [int]$H1 = 812,
  [int]$W2 = 375, [int]$H2 = 560,
  [int]$Scale = 2,
  [int]$Budget = 9000,
  [string]$Profile = 'default'
)
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
if (-not (Test-Path -LiteralPath $edge)) { $edge = 'C:\Program Files\Microsoft\Edge\Application\msedge.exe' }
$url = "http://localhost:$Port/tools/shoot/shoot.html?w1=$W1&h1=$H1&w2=$W2&h2=$H2&src=" + [uri]::EscapeDataString($Path)
$winW = $W1 + $W2 + 16 + 24 + 16
$winH = [Math]::Max($H1, $H2) + 16 + 20 + 16
$userDir = Join-Path $env:TEMP "trypas-shoot-$Profile"
$before = Get-Date
$argList = @(
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  "--force-device-scale-factor=$Scale", "--window-size=$winW,$winH",
  "--virtual-time-budget=$Budget",
  "--user-data-dir=$userDir",
  "--screenshot=$Out",
  $url
)
$p = Start-Process -FilePath $edge -ArgumentList $argList -PassThru -Wait
if ((Test-Path -LiteralPath $Out) -and ((Get-Item -LiteralPath $Out).LastWriteTime -ge $before.AddSeconds(-2))) {
  "OK exit=$($p.ExitCode) out=$Out size=$((Get-Item -LiteralPath $Out).Length)"
} else {
  "NG exit=$($p.ExitCode) screenshot was not written"
}
