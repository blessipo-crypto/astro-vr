# Uranie VR — generation d'une NOUVELLE cle de signature APK (Windows)
# La cle est creee HORS du depot, dans Documents\UranieVR\.
# Prerequis : JDK 17 ou 21 (keytool dans le PATH, ou JAVA_HOME defini).
$ErrorActionPreference = 'Stop'

$keytool = $null
$cmd = Get-Command keytool -ErrorAction SilentlyContinue
if ($cmd) { $keytool = $cmd.Source }
elseif ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\keytool.exe")) { $keytool = "$env:JAVA_HOME\bin\keytool.exe" }
if (-not $keytool) {
  Write-Host "keytool introuvable. Installe un JDK 17 ou 21 (Temurin) puis relance ce script." -ForegroundColor Red
  exit 1
}

$dir = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'UranieVR'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$ks = Join-Path $dir 'uranie-release.p12'
$b64File = Join-Path $dir 'uranie-keystore-base64.txt'

if (Test-Path $ks) {
  Write-Host "Une cle existe deja : $ks" -ForegroundColor Yellow
  Write-Host "Je ne l'ecrase pas. Renomme-la d'abord si tu veux vraiment en generer une autre."
  exit 1
}

Write-Host "Generation de la cle (keytool va te demander un mot de passe : choisis-en un long et unique, note-le dans ton coffre)."
& $keytool -genkeypair -v -keystore $ks -storetype PKCS12 -alias uranie-vr `
  -keyalg RSA -keysize 4096 -validity 10000 `
  -dname "CN=Uranie VR, O=Philippe Lavagna, C=FR"
if ($LASTEXITCODE -ne 0) { Write-Host "Echec de keytool." -ForegroundColor Red; exit 1 }

# Fichier base64 sur une seule ligne, a coller dans le secret GitHub URANIE_KEYSTORE_BASE64
[Convert]::ToBase64String([IO.File]::ReadAllBytes($ks)) | Set-Content -NoNewline -Encoding ascii $b64File

Write-Host ""
Write-Host "Cle creee : $ks" -ForegroundColor Green
Write-Host "Base64 pour GitHub : $b64File"
Write-Host ""
Write-Host "Etapes suivantes :"
Write-Host " 1. GitHub > depot astro-vr > Settings > Secrets and variables > Actions"
Write-Host " 2. Secret URANIE_KEYSTORE_BASE64 = contenu de uranie-keystore-base64.txt"
Write-Host " 3. Secret URANIE_KEYSTORE_PASSWORD = le mot de passe que tu viens de choisir"
Write-Host " 4. Sauvegarde uranie-release.p12 + mot de passe dans ton coffre. Sans eux, plus de mises a jour signees."
Write-Host " 5. Ne mets JAMAIS ces fichiers dans le depot Git."
Write-Host ""
Write-Host "Empreinte SHA-256 du certificat (keytool va redemander le mot de passe) :"
& $keytool -list -v -keystore $ks -alias uranie-vr | Select-String 'SHA256'
