#!/usr/bin/env bash
# Uranie VR — generation d'une NOUVELLE cle de signature APK (macOS / Linux)
# La cle est creee HORS du depot, dans ~/Documents/UranieVR/.
# Prerequis : JDK 17 ou 21 (keytool dans le PATH).
set -euo pipefail

if ! command -v keytool >/dev/null 2>&1; then
  echo "keytool introuvable. Installe un JDK 17 ou 21 (Temurin) puis relance ce script." >&2
  exit 1
fi

DIR="$HOME/Documents/UranieVR"
mkdir -p "$DIR"
KS="$DIR/uranie-release.p12"
B64="$DIR/uranie-keystore-base64.txt"

if [ -f "$KS" ]; then
  echo "Une cle existe deja : $KS" >&2
  echo "Je ne l'ecrase pas. Renomme-la d'abord si tu veux vraiment en generer une autre." >&2
  exit 1
fi

echo "Generation de la cle (keytool va te demander un mot de passe : choisis-en un long et unique, note-le dans ton coffre)."
keytool -genkeypair -v -keystore "$KS" -storetype PKCS12 -alias uranie-vr \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Uranie VR, O=Philippe Lavagna, C=FR"
chmod 600 "$KS"

# Fichier base64 sur une seule ligne, a coller dans le secret GitHub URANIE_KEYSTORE_BASE64
base64 < "$KS" | tr -d '\n' > "$B64"
chmod 600 "$B64"

echo ""
echo "Cle creee : $KS"
echo "Base64 pour GitHub : $B64"
echo ""
echo "Etapes suivantes :"
echo " 1. GitHub > depot astro-vr > Settings > Secrets and variables > Actions"
echo " 2. Secret URANIE_KEYSTORE_BASE64 = contenu de uranie-keystore-base64.txt"
echo " 3. Secret URANIE_KEYSTORE_PASSWORD = le mot de passe que tu viens de choisir"
echo " 4. Sauvegarde uranie-release.p12 + mot de passe dans ton coffre. Sans eux, plus de mises a jour signees."
echo " 5. Ne mets JAMAIS ces fichiers dans le depot Git."
echo ""
echo "Empreinte SHA-256 du certificat (keytool va redemander le mot de passe) :"
keytool -list -v -keystore "$KS" -alias uranie-vr | grep -i 'SHA256' || true
