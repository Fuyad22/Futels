# Weekly Futels database backup into Google Drive, run by Windows Task Scheduler.
#
# Settings live outside the repo, in %USERPROFILE%\.futels\backup.env (see scripts/backup.env.example):
#   FUTELS_BACKUP_URI=<connection string of a read-only Atlas user>
#   BACKUP_DIR=G:\My Drive\backups\futels-mongodb
#   KEEP=12
# Each run appends to %USERPROFILE%\.futels\backup.log.

$ErrorActionPreference = "Stop"
$configDir = Join-Path $env:USERPROFILE ".futels"
$envFile = Join-Path $configDir "backup.env"
$log = Join-Path $configDir "backup.log"
$repo = Split-Path -Parent $PSScriptRoot

function Write-Log([string]$message) {
  New-Item -ItemType Directory -Force -Path $configDir | Out-Null
  Add-Content -Path $log -Value $message -Encoding utf8
}

try {
  if (-not (Test-Path $envFile)) { throw "Settings file not found: $envFile" }
  foreach ($line in Get-Content $envFile) {
    $trimmed = $line.Trim()
    if ($trimmed -eq "" -or $trimmed.StartsWith("#")) { continue }
    $key, $value = $trimmed -split "=", 2
    [Environment]::SetEnvironmentVariable($key.Trim(), $value.Trim(), "Process")
  }
  if (-not $env:FUTELS_BACKUP_URI) { throw "FUTELS_BACKUP_URI is missing from $envFile" }
  if (-not $env:BACKUP_DIR) { throw "BACKUP_DIR is missing from $envFile" }
  $keep = if ($env:KEEP) { $env:KEEP } else { "12" }

  # Drive for desktop must be running and signed in, or the Drive letter doesn't exist.
  $driveRoot = [System.IO.Path]::GetPathRoot($env:BACKUP_DIR)
  if (-not (Test-Path $driveRoot)) { throw "$driveRoot isn't available. Is Google Drive for desktop running and signed in?" }

  $node = (Get-Command node -ErrorAction Stop).Source
  # Windows PowerShell turns a native program's stderr into errors; with "Stop" the script's own
  # failure message would replace node's, so let node report and use its exit code instead.
  $ErrorActionPreference = "Continue"
  $output = & $node (Join-Path $repo "scripts\db-backup.mjs") --out $env:BACKUP_DIR --keep $keep 2>&1
  $code = $LASTEXITCODE
  Write-Log (($output | ForEach-Object { "$_" }) -join "`n")
  exit $code
} catch {
  Write-Log "[$((Get-Date).ToString('s'))] Backup FAILED: $($_.Exception.Message)"
  exit 1
}
