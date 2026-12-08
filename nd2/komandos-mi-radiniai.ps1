# Paleisti is JobSeeker aplanko: .\nd2\komandos-mi-radiniai.ps1
# measure.cjs kiekviena karta is naujo paleidzia Plato varikli ir ESLint/SonarJS.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path = 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin;' + $env:Path
$env:NODE_PATH = Join-Path (Get-Location) 'node_modules'

function Assert-Nd2Version($folder, $expected) {
    $actual = git -C $folder rev-parse HEAD
    if ($LASTEXITCODE -ne 0 -or $actual -ne $expected) { throw "Netinkama Git versija: $folder" }
    $changes = git -C $folder status --porcelain -- backend frontend nd2/measure.cjs
    if ($LASTEXITCODE -ne 0 -or $changes) { throw "Yra neissaugotu matuojamo kodo pakeitimu: $folder" }
}
Assert-Nd2Version '..\JobSeeker-ND2-before' 'c9d328a08c4bdb3d41038ea140d777074767a981'
Assert-Nd2Version '..\JobSeeker-ND2-after' 'fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c'

Write-Output 'PRIES: MI ir statines analizes radiniai'
# PRIES
Push-Location ..\JobSeeker-ND2-before
try {
    $m = node nd2/measure.cjs --out nd2/runs/mi-radiniai-gyvai | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0) { throw 'Nepavyko ismatuoti PRIES versijos' }
    $m.files | Format-Table file, mi171, findings -AutoSize
} finally { Pop-Location }

Write-Output 'PO: MI ir statines analizes radiniai'
# PO
Push-Location ..\JobSeeker-ND2-after
try {
    $m = node nd2/measure.cjs --out nd2/runs/mi-radiniai-gyvai | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0) { throw 'Nepavyko ismatuoti PO versijos' }
    $m.files | Format-Table file, mi171, findings -AutoSize
} finally { Pop-Location }
