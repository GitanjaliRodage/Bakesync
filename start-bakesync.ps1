param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Import-DotEnv {
    param([string]$Path)
    $values = @{}
    foreach ($line in [IO.File]::ReadAllLines($Path)) {
        $trimmed = $line.Trim()
        if ($trimmed.Length -eq 0 -or $trimmed.StartsWith('#')) {
            continue
        }
        if ($trimmed.StartsWith('export ')) {
            $trimmed = $trimmed.Substring(7).Trim()
        }
        $separator = $trimmed.IndexOf('=')
        if ($separator -le 0) {
            continue
        }
        $key = $trimmed.Substring(0, $separator).Trim()
        $value = $trimmed.Substring($separator + 1).Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $values[$key] = $value
        [Environment]::SetEnvironmentVariable($key, $value, 'Process')
    }
    return $values
}

function Test-PortListening {
    param([int]$Port)
    return @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue).Count -gt 0
}

function Wait-ForPort {
    param([int]$Port, [int]$TimeoutSeconds)
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-PortListening -Port $Port) {
            return $true
        }
        Start-Sleep -Seconds 2
    }
    return $false
}

function Wait-ForBackendApi {
    param([int]$TimeoutSeconds)
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            return Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/public/settings' -TimeoutSec 5
        } catch {
            Start-Sleep -Seconds 2
        }
    }
    return $null
}

$envPath = Join-Path $root 'backend\.env'
if (-not (Test-Path -LiteralPath $envPath)) {
    throw "Missing $envPath"
}
$envValues = Import-DotEnv -Path $envPath

$dbUrl = [string]$envValues['SPRING_DATASOURCE_URL']
$dbPort = 5432
$dbPortMatch = [regex]::Match($dbUrl, ':(\d+)/')
if ($dbPortMatch.Success) {
    $dbPort = [int]$dbPortMatch.Groups[1].Value
}

if (-not (Test-PortListening -Port $dbPort)) {
    $pgData = [string]$envValues['BAKESYNC_PG_DATA_DIR']
    $pgCtl = [string]$envValues['BAKESYNC_PG_CTL']
    if (-not (Test-Path -LiteralPath $pgData)) {
        throw "Missing PostgreSQL data directory: $pgData"
    }
    if (-not (Test-Path -LiteralPath $pgCtl)) {
        throw "Missing pg_ctl executable: $pgCtl"
    }
    $pgLog = Join-Path $root 'backend\bakesync-postgres.log'
    $pgArgs = "-D `"$pgData`" -l `"$pgLog`" -o `"-h 127.0.0.1 -p $dbPort`" start"
    Start-Process -FilePath $pgCtl -ArgumentList $pgArgs -WindowStyle Hidden -Wait | Out-Null
    if (-not (Wait-ForPort -Port $dbPort -TimeoutSeconds 30)) {
        throw "PostgreSQL did not start on port $dbPort. See $pgLog"
    }
}

if (-not (Test-PortListening -Port 8080)) {
    $backendLog = Join-Path $root 'backend\bakesync-backend.log'
    $backendErrorLog = Join-Path $root 'backend\bakesync-backend.err.log'
    Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', '.\mvnw.cmd -B spring-boot:run' -WorkingDirectory (Join-Path $root 'backend') -RedirectStandardOutput $backendLog -RedirectStandardError $backendErrorLog -WindowStyle Hidden | Out-Null
    if (-not (Wait-ForPort -Port 8080 -TimeoutSeconds 180)) {
        throw "Backend did not start on port 8080. See $backendLog and $backendErrorLog"
    }
}

$settings = Wait-ForBackendApi -TimeoutSeconds 60
if ($null -eq $settings) {
    throw 'Backend port opened but /api/public/settings did not respond. See backend logs.'
}

if (-not (Test-PortListening -Port 5173)) {
    $frontendLog = Join-Path $root 'frontend\bakesync-frontend.log'
    $frontendErrorLog = Join-Path $root 'frontend\bakesync-frontend.err.log'
    Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run dev' -WorkingDirectory (Join-Path $root 'frontend') -RedirectStandardOutput $frontendLog -RedirectStandardError $frontendErrorLog -WindowStyle Hidden | Out-Null
    if (-not (Wait-ForPort -Port 5173 -TimeoutSeconds 60)) {
        throw "Frontend did not start on port 5173. See $frontendLog and $frontendErrorLog"
    }
}

[Console]::WriteLine('BakeSync is running.')
[Console]::WriteLine('Backend:  http://127.0.0.1:8080')
[Console]::WriteLine('Frontend: http://localhost:5173')
[Console]::WriteLine("Business: $($settings.businessName)")
