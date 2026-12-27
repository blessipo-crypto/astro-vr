# Distribution Uranie VR — suite des travaux

État au 16 décembre 2026 (nuit) : APK autonome + APK Quest WebXR signés avec la
nouvelle clé via les secrets GitHub, exe Windows NSIS français, GitHub Pages,
release `latest` republiée à chaque fusion, polices embarquées hors-ligne.

## À faire la prochaine fois, dans l'ordre

1. **Tester le nouvel APK sur le Quest 3** : exporter les profils de l'ancienne
   app, la désinstaller, installer l'APK Quest WebXR (et/ou autonome) depuis la
   release, vérifier VR/passthrough et l'import des profils.
2. **assetlinks.json (TWA)** : publier `public/.well-known/assetlinks.json` avec
   l'empreinte SHA-256 du nouveau certificat de signature (à récupérer sur le PC
   de Philippe avec keytool, sans jamais partager la clé) pour supprimer la
   barre d'adresse du TWA.
3. **Mises à jour automatiques Windows** : passer d'une release unique `latest`
   écrasée à des releases versionnées (tag par version), intégrer
   electron-updater, publier `latest.yml` + blockmap. Nécessite de modifier le
   workflow GitHub Actions (téléversement manuel par Philippe).
4. **Signature de l'exe (SmartScreen)** : certificat de signature de code
   (payant, validation d'identité) ou réputation progressive ; en attendant,
   documenter « Informations complémentaires → Exécuter quand même » pour les
   testeurs.
5. **Découpage du bundle** : chunk principal ~2,46 Mo minifié ; lazy-load des
   vues lourdes (bibliothèque historique, auxiliaires, aide) et de Three.js.
6. **Performance VR Quest** : mesurer pixelRatio/ombres en casque, ajuster.
7. **Honnêteté hors-ligne** : géocodage Nominatim/geo.api.gouv.fr et voix Siwis
   (premier téléchargement) restent des appels réseau assumés ; aligner les
   textes « 100 % local » sur la réalité.
8. **Dépendances** : 13 vulnérabilités npm dans les outils de build Electron
   (Dependabot actif), à traiter par mises à jour.
9. **Interprétation, suite** : aspects aux angles en natal + dispositeur final ;
   intégrer Chiron, Lilith et Part de Fortune.

## Mise a jour 27 decembre 2026 (tranche 3)

Fait : interface sobre v9 (PR #16, #17, #18), interpretation finale (PR #19),
decoupage du bundle (vues secondaires et modales en chargement paresseux,
chunk principal ~2,46 Mo -> ~1,51 Mo), honnetete hors-ligne dans le guide.
Reste, cote Philippe : test APK sur Quest 3 (point 1), empreinte SHA-256 pour
assetlinks.json (point 2, commande keytool sur son PC, ne jamais partager la
cle), televersement du workflow pour les mises a jour automatiques (point 3),
mesure performance VR en casque (point 6). SmartScreen (point 4) : en
attendant un certificat, les testeurs passent par « Informations
complementaires -> Executer quand meme ».
