<#
.SYNOPSIS  Starts the FastAPI AI service on 127.0.0.1 (port AI_PORT from backend\ai-service\.env).
.EXAMPLE   powershell -ExecutionPolicy Bypass -File scripts\start-ai.ps1
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$service = Join-Path (Get-RepoRoot) 'backend\ai-service'
$python = Join-Path $service '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) { throw 'Python environment missing: run scripts\setup-local.ps1 first.' }
if (-not (Test-Path (Join-Path $service '.env'))) { throw 'backend\ai-service\.env missing: run scripts\setup-local.ps1 first.' }

$config = Read-DotEnv (Join-Path $service '.env')
$port = if ($config.AI_PORT) { [int]$config.AI_PORT } else { 8000 }
if (Test-TcpPort '127.0.0.1' $port) { throw "Port $port is already in use. Set AI_PORT in backend\ai-service\.env (and AI_SERVICE_URL in the gateway .env)." }

$Host.UI.RawUI.WindowTitle = "LabClarity AI service :$port"
Write-Step "AI service on http://127.0.0.1:$port (Ctrl+C to stop)"
Set-Location $service
# Bound to loopback only: the AI service is reached exclusively through the gateway.
& $python -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port $port --no-server-header
