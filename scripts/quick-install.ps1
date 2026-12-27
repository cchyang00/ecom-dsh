$ErrorActionPreference = 'Stop'

$repoUrl = 'https://github.com/cchyang00/ecom-dsh.git'
$installDir = if ($env:ECOM_DSH_DIR) { $env:ECOM_DSH_DIR } else { Join-Path $env:USERPROFILE 'ecom-dsh' }

function Refresh-SessionPath {
  $machinePath = [System.Environment]::GetEnvironmentVariable('Path', 'Machine')
  $userPath = [System.Environment]::GetEnvironmentVariable('Path', 'User')
  $parts = @()
  if ($machinePath) { $parts += $machinePath }
  if ($userPath) { $parts += $userPath }
  if ($parts.Count -gt 0) {
    $env:Path = ($parts -join ';')
  }
}

function Has-Cmd($name) {
  return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

Write-Host '==============================================================' -ForegroundColor Cyan
Write-Host '  Ecom Harness - Windows Quick Installer' -ForegroundColor Cyan
Write-Host '==============================================================' -ForegroundColor Cyan
Write-Host ''

$hasWinget = Has-Cmd 'winget'

if (-not (Has-Cmd 'git')) {
  if ($hasWinget) {
    Write-Host 'Installing Git via winget...'
    & winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-SessionPath
  }
  if (-not (Has-Cmd 'git')) {
    Write-Host ''
    Write-Host '[!] Git is required. Please install it from: https://git-scm.com/download/win' -ForegroundColor Yellow
    Write-Host '    Then run this command again.' -ForegroundColor Yellow
    throw 'Git is not installed.'
  }
}
Write-Host ('  Git:  ' + (& git --version))

if (-not (Has-Cmd 'node')) {
  if ($hasWinget) {
    Write-Host 'Installing Node.js LTS via winget...'
    & winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-SessionPath
  }
  if (-not (Has-Cmd 'node')) {
    Write-Host ''
    Write-Host '[!] Node.js is required. Please install Node.js LTS from: https://nodejs.org' -ForegroundColor Yellow
    Write-Host '    Then run this command again.' -ForegroundColor Yellow
    throw 'Node.js is not installed.'
  }
}
Write-Host ('  Node: ' + (& node -v))

if (-not (Has-Cmd 'pnpm')) {
  Write-Host 'Installing pnpm...'
  try {
    & corepack enable 2>$null
  } catch {
    # fall back to npm
  }
  Refresh-SessionPath
  if (-not (Has-Cmd 'pnpm')) {
    & npm install -g pnpm
    if ($LASTEXITCODE -ne 0) {
      throw 'Could not install pnpm automatically. Please check your internet connection.'
    }
    Refresh-SessionPath
  }
  if (-not (Has-Cmd 'pnpm')) {
    throw 'pnpm was installed but is not on PATH yet. Open a new PowerShell window and run this command again.'
  }
}
Write-Host ('  pnpm: ' + (& pnpm -v))

Write-Host ''
$pushed = $false
try {
  if (Test-Path (Join-Path $installDir '.git')) {
    Write-Host ('Updating existing install at ' + $installDir + '...')
    Push-Location $installDir
    $pushed = $true
    & node '.\scripts\update.mjs'
    if ($LASTEXITCODE -ne 0) {
      throw 'Update script failed. Check the messages above.'
    }
  } else {
    if ((Test-Path $installDir) -and ((Get-ChildItem -Force $installDir | Measure-Object).Count -gt 0)) {
      Write-Host ('[!] Folder already exists and is not empty: ' + $installDir) -ForegroundColor Yellow
      Write-Host '    Set $env:ECOM_DSH_DIR to a different folder, or remove that folder and retry.' -ForegroundColor Yellow
      throw 'Target install directory is not empty.'
    }
    Write-Host ('Cloning Ecom Harness into ' + $installDir + '...')
    & git clone $repoUrl $installDir
    if ($LASTEXITCODE -ne 0) {
      throw 'git clone failed. Check your internet connection and retry.'
    }
    Push-Location $installDir
    $pushed = $true
    Write-Host ''
    Write-Host 'Running setup...'
    & node '.\scripts\setup.mjs'
    if ($LASTEXITCODE -ne 0) {
      throw 'Setup failed. Check the messages above.'
    }
  }

  Write-Host ''
  Write-Host 'Creating Desktop and Start Menu shortcuts...'
  & node '.\scripts\install-shortcuts.mjs'
  if ($LASTEXITCODE -ne 0) {
    throw 'Shortcut creation failed.'
  }

  Write-Host ''
  Write-Host '==============================================================' -ForegroundColor Green
  Write-Host '  Ecom Harness is installed!' -ForegroundColor Green
  Write-Host '  Double-click "Ecom Harness" on your Desktop anytime.' -ForegroundColor Green
  Write-Host ('  Folder: ' + $installDir) -ForegroundColor Green
  Write-Host '==============================================================' -ForegroundColor Green

  if ($env:ECOM_DSH_NO_LAUNCH -ne '1') {
    Write-Host ''
    Write-Host 'Launching Ecom Harness...'
    $vbs = Join-Path $installDir 'scripts\launch-app.vbs'
    if (Test-Path $vbs) {
      Start-Process -FilePath 'wscript.exe' -ArgumentList ('"' + $vbs + '"') -WorkingDirectory $installDir
    } else {
      Start-Process -FilePath 'node' -ArgumentList '.\scripts\app.mjs' -WorkingDirectory $installDir
    }
  }
} finally {
  if ($pushed) {
    Pop-Location
  }
}
