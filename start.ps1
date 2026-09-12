$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
  throw 'Node.js 24 is required. Install Node.js or launch from the Codex terminal where Node is available.'
}
& $nodeCommand.Source --env-file-if-exists=.env server.mjs

