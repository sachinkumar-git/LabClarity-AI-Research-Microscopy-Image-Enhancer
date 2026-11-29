<#
.SYNOPSIS
  One-time native setup for local development on Windows (no Docker).
.DESCRIPTION
  - Checks Node.js (>= 22.9) and Python (>= 3.12).
  - Creates backend\ai-service\.venv and installs the hash-locked Python requirements.
  - Installs the gateway and frontend npm dependencies from their lockfiles.
  - Creates backend\api-gateway\.env, backend\ai-service\.env and frontend\.env.local from the examples,
    with a freshly generated shared AI token. Existing .env files are never overwritten.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1
  powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -GatewayPort 5050 -AiPort 8010 -WebPort 5180
#>
param(
    [int]$GatewayPort = 5000,
    [int]$AiPort = 8000,
    [int]$WebPort = 5173,
    [string]$MongoUri = 'mongodb://127.0.0.1:27017/labclarity',
    [switch]$InstallTorch,
    [string]$TorchIndex = 'https://download.pytorch.org/whl/cpu',
    [switch]$SkipDependencies
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$root = Get-RepoRoot
$gateway = Join-Path $root 'backend\api-gateway'
$ai = Join-Path $root 'backend\ai-service'
$web = Join-Path $root 'frontend'

Write-Step 'Checking prerequisites'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js >= 22.9 is required: https://nodejs.org' }
$nodeVersion = [version]((node -v).TrimStart('v'))
if ($nodeVersion -lt [version]'22.9.0') { throw "Node.js >= 22.9 is required (found $nodeVersion)" }
$python = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $python) { throw 'Python >= 3.12 is required: https://www.python.org/downloads/' }
$pyVersion = [version]((& $python -c 'import platform; print(platform.python_version())').Trim())
if ($pyVersion -lt [version]'3.12') { throw "Python >= 3.12 is required (found $pyVersion)" }
Write-Host "    Node $nodeVersion, Python $pyVersion"

if (-not $SkipDependencies) {
    $venvPython = Join-Path $ai '.venv\Scripts\python.exe'
    if (-not (Test-Path $venvPython)) {
        Write-Step 'Creating Python virtual environment (backend\ai-service\.venv)'
        & $python -m venv (Join-Path $ai '.venv')
    }
    Write-Step 'Installing AI service dependencies (hash-verified)'
    & $venvPython -m pip install --disable-pip-version-check --require-hashes -r (Join-Path $ai 'requirements-dev.txt')
    if ($LASTEXITCODE -ne 0) { throw 'pip install failed' }
    if ($InstallTorch) {
        Write-Step "Installing PyTorch from $TorchIndex (optional AI models)"
        & $venvPython -m pip install --disable-pip-version-check torch==2.14.1 torchvision==0.29.2 --index-url $TorchIndex
        & $venvPython -m pip install --disable-pip-version-check --require-hashes --no-deps -r (Join-Path $ai 'requirements-ml.txt')
        if ($LASTEXITCODE -ne 0) { throw 'PyTorch / spandrel install failed' }
    }
    foreach ($dir in @($gateway, $web)) {
        Write-Step "Installing npm dependencies in $(Split-Path $dir -Leaf) (from package-lock.json)"
        Push-Location $dir
        try { npm ci --ignore-scripts --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw "npm ci failed in $dir" } }
        finally { Pop-Location }
    }
}

Write-Step 'Creating local configuration'
$token = New-Secret 32
$files = @(
    @{ Path = Join-Path $gateway '.env'; Example = Join-Path $gateway '.env.example'; Values = [ordered]@{
        NODE_ENV = 'development'; HOST = '127.0.0.1'; PORT = "$GatewayPort"; MONGODB_URI = $MongoUri
        CORS_ORIGINS = "http://localhost:$WebPort,http://127.0.0.1:$WebPort"; AI_SERVICE_URL = "http://127.0.0.1:$AiPort"
        AI_SERVICE_TOKEN = $token; REGISTRATION_MODE = 'open' } },
    @{ Path = Join-Path $ai '.env'; Example = Join-Path $ai '.env.example'; Values = [ordered]@{
        ENVIRONMENT = 'development'; AI_PORT = "$AiPort"; AI_SERVICE_TOKEN = $token } },
    @{ Path = Join-Path $web '.env.local'; Example = Join-Path $web '.env.example'; Values = [ordered]@{
        VITE_DEV_PORT = "$WebPort"; VITE_DEV_API_TARGET = "http://127.0.0.1:$GatewayPort" } }
)
$existing = @($files | Where-Object { Test-Path $_.Path })
if ($existing.Count -gt 0 -and $existing.Count -lt $files.Count) {
    Write-Warning 'Some .env files already exist and others do not. Existing files are kept; check that AI_SERVICE_TOKEN matches in both backend .env files.'
}
foreach ($file in $files) {
    if (Test-Path $file.Path) { Write-Host "    kept existing $($file.Path)"; continue }
    $lines = New-Object System.Collections.Generic.List[string]
    Get-Content -Path $file.Example | ForEach-Object { $lines.Add($_) }
    foreach ($key in $file.Values.Keys) { Set-DotEnvValue $lines $key $file.Values[$key] }
    Write-TextFile $file.Path $lines
    Write-Host "    created $($file.Path)"
}

Write-Host ''
Write-Host 'Setup complete. Start everything with:' -ForegroundColor Green
Write-Host '    powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1'
Write-Host "Then open http://localhost:$WebPort and create an account."
