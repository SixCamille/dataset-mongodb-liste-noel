$mongoUri = "mongodb://localhost:27017"

$mongoimport = (Get-Command mongoimport -ErrorAction SilentlyContinue).Source

if (-not $mongoimport) {
  $mongoimport = "C:\Program Files\MongoDB\Tools\100\bin\mongoimport.exe"
}

if (-not (Test-Path -LiteralPath $mongoimport)) {
  throw "mongoimport.exe introuvable : vérifiez son emplacement dans MongoDB Database Tools."
}

$files = @(
  Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot "lettres") -Recurse -File -Filter "*.json" |
    Sort-Object FullName
)

if ($files.Count -ne 407) {
  throw "Import annulé : 407 fichiers JSON attendus, $($files.Count) trouvés."
}

Write-Host "Validation des fichiers JSON..."

foreach ($file in $files) {
  try {
    Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8 |
      ConvertFrom-Json |
      Out-Null
  }
  catch {
    throw "JSON invalide : $($file.FullName)"
  }
}

Write-Host "407 fichiers JSON valides."

$importedFiles = 0

foreach ($file in $files) {
  $arguments = @(
    "--uri=$mongoUri"
    "--db=noel_solidaire"
    "--collection=lettres"
    "--type=json"
    "--file=$($file.FullName)"
    "--quiet"
  )

  & $mongoimport @arguments

  if ($LASTEXITCODE -ne 0) {
    throw "Import interrompu sur le fichier : $($file.FullName)"
  }

  $importedFiles++
}

Write-Host "$importedFiles fichiers importés avec succès."