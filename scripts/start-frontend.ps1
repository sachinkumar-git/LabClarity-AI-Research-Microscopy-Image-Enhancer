<#
.SYNOPSIS  Starts the React (Vite) dev server on 127.0.0.1 (port VITE_DEV_PORT from frontend\.env.local).
.EXAMPLE   powershell -ExecutionPolicy Bypass -File scripts\start-frontend.ps1
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$web = Join-Path (Get-RepoRoot) 'frontend'
if (-not (Test-Path (Join-Path $web 'node_modules'))) { throw 'Dependencies missing: run scripts\setup-local.ps1 first.' }

$config = Read-DotEnv (Join-Path $web '.env.local')
$port = if ($config.VITE_DEV_PORT) { [int]$config.VITE_DEV_PORT } else { 5173 }
if (Test-TcpPort '127.0.0.1' $port) { throw "Port $port is already in use. Change VITE_DEV_PORT in frontend\.env.local (and CORS_ORIGINS in the gateway .env)." }

$Host.UI.RawUI.WindowTitle = "LabClarity frontend :$port"
Write-Step "Frontend on http://localhost:$port (proxying /api to $($config.VITE_DEV_API_TARGET))"
Set-Location $web
npm run dev
