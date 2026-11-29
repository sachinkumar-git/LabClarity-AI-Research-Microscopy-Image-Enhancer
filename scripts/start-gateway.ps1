<#
.SYNOPSIS  Starts the Express API gateway (settings from backend\api-gateway\.env).
.PARAMETER InMemory  Use a throwaway in-memory MongoDB instead of MONGODB_URI (data is lost on exit).
.EXAMPLE   powershell -ExecutionPolicy Bypass -File scripts\start-gateway.ps1
.EXAMPLE   powershell -ExecutionPolicy Bypass -File scripts\start-gateway.ps1 -InMemory
#>
param([switch]$InMemory)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$service = Join-Path (Get-RepoRoot) 'backend\api-gateway'
if (-not (Test-Path (Join-Path $service 'node_modules'))) { throw 'Dependencies missing: run scripts\setup-local.ps1 first.' }
if (-not (Test-Path (Join-Path $service '.env'))) { throw 'backend\api-gateway\.env missing: run scripts\setup-local.ps1 first.' }

$config = Read-DotEnv (Join-Path $service '.env')
$port = if ($config.PORT) { [int]$config.PORT } else { 5000 }
if (Test-TcpPort '127.0.0.1' $port) { throw "Port $port is already in use. Change PORT in backend\api-gateway\.env and VITE_DEV_API_TARGET in frontend\.env.local." }

if (-not $InMemory) {
    if (-not $config.MONGODB_URI) { throw 'MONGODB_URI is empty in backend\api-gateway\.env (or start with -InMemory).' }
    $match = [regex]::Match($config.MONGODB_URI, '^mongodb://(?:[^@/]+@)?(localhost|127\.0\.0\.1)(?::(\d+))?')
    if ($match.Success) {
        $mongoPort = if ($match.Groups[2].Success) { [int]$match.Groups[2].Value } else { 27017 }
        if (-not (Test-TcpPort '127.0.0.1' $mongoPort)) {
            throw "MongoDB is not reachable on 127.0.0.1:$mongoPort. Start it (Start-Service MongoDB) or use -InMemory."
        }
    }
}

$Host.UI.RawUI.WindowTitle = "LabClarity gateway :$port"
Set-Location $service
if ($InMemory) {
    Write-Step "Gateway on http://127.0.0.1:$port with an IN-MEMORY database (data is lost when this window closes)"
    node --env-file-if-exists=.env scripts/dev-memory-db.js
} else {
    Write-Step "Gateway on http://127.0.0.1:$port (MongoDB: $($config.MONGODB_URI -replace '//[^@/]+@', '//***@')) - restarts on code changes"
    node --watch --env-file-if-exists=.env src/server.js
}
