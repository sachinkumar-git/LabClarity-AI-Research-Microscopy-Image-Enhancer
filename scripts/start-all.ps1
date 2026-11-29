<#
.SYNOPSIS  Opens one PowerShell window per service (AI service, gateway, frontend) and waits until they answer.
.PARAMETER InMemory  Run the gateway against a throwaway in-memory MongoDB.
.PARAMETER Open      Open the app in the default browser once it is up.
.EXAMPLE   powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1 -Open
#>
param([switch]$InMemory, [switch]$Open)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$root = Get-RepoRoot

function Start-ServiceWindow([string]$Name, [string]$Script, [int]$Port, [switch]$WithInMemory) {
    if (Test-TcpPort '127.0.0.1' $Port) {
        Write-Host "    $Name already listening on port ${Port}: not starting another copy" -ForegroundColor Yellow
        return
    }
    $arguments = New-Object System.Collections.Generic.List[string]
    foreach ($a in @('-NoExit', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $PSScriptRoot $Script))) { $arguments.Add($a) }
    if ($WithInMemory) { $arguments.Add('-InMemory') }
    Start-Process -FilePath 'powershell.exe' -ArgumentList $arguments.ToArray() -WorkingDirectory $root | Out-Null
}

function Wait-Http([string]$Name, [string]$Url, [int]$Seconds = 90) {
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
            if ($response.StatusCode -lt 500) { Write-Host "    $Name is up ($Url)" -ForegroundColor Green; return $true }
        } catch { Start-Sleep -Milliseconds 700 }
    }
    Write-Warning "$Name did not answer within $Seconds s: check its window for errors."
    return $false
}

$aiPort = (Read-DotEnv (Join-Path $root 'backend\ai-service\.env')).AI_PORT
$gatewayPort = (Read-DotEnv (Join-Path $root 'backend\api-gateway\.env')).PORT
$webPort = (Read-DotEnv (Join-Path $root 'frontend\.env.local')).VITE_DEV_PORT
if (-not $aiPort -or -not $gatewayPort -or -not $webPort) { throw 'Local configuration missing: run scripts\setup-local.ps1 first.' }

Write-Step 'Starting AI service, gateway and frontend in separate windows'
Start-ServiceWindow 'AI service' 'start-ai.ps1' $aiPort
$null = Wait-Http 'AI service' "http://127.0.0.1:$aiPort/health"
Start-ServiceWindow 'Gateway' 'start-gateway.ps1' $gatewayPort -WithInMemory:$InMemory
$null = Wait-Http 'Gateway' "http://127.0.0.1:$gatewayPort/api/v1/health/live" 120
Start-ServiceWindow 'Frontend' 'start-frontend.ps1' $webPort
$ready = Wait-Http 'Frontend' "http://127.0.0.1:$webPort/"

$url = "http://localhost:$webPort"
Write-Host ''
Write-Host "LabClarity is running: $url" -ForegroundColor Green
Write-Host 'Close a service window (or press Ctrl+C in it) to stop that service.'
if ($Open -and $ready) { Start-Process $url }
