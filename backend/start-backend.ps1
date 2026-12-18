# start-backend.ps1
# Starts the lab guide backend on http://127.0.0.1:8000.
# Run it from anywhere:  .\backend\start-backend.ps1   (or .\start-backend.ps1 inside backend)
# First-time setup (venv, packages, .env, index) is in backend/README.md.

$ErrorActionPreference = 'Stop'

$activate = Join-Path $PSScriptRoot '.venv\Scripts\Activate.ps1'
if (-not (Test-Path $activate)) {
    Write-Host 'No .venv found. Set it up first (see backend/README.md):'
    Write-Host '  py -m venv .venv'
    Write-Host '  .venv\Scripts\Activate.ps1'
    Write-Host '  pip install -r requirements.txt'
    exit 1
}

# Use the project's own Python and packages.
. $activate

# Work in the folder this script is in, so uvicorn finds main.py. Go back to your folder after.
Push-Location -Path $PSScriptRoot
try {
    Write-Host 'Backend on http://127.0.0.1:8000  (check http://127.0.0.1:8000/health, Ctrl+C to stop)'
    uvicorn main:app --host 127.0.0.1 --port 8000
}
finally {
    Pop-Location
}
