# Uranie VR — Observatoire astrologique en réalité virtuelle

Logiciel d'astrologie complet, en français : thème natal, transits, synastrie,
composite, retours solaire / lunaire / planétaires, progressions, relocalisation,
33 systèmes de maisons, 21 aspects, astrologie chinoise, thèmes historiques,
export PDF, commande vocale — en 2D, en 3D, et en **VR / passthrough MR (WebXR)**
sur Meta Quest 3.

Stack : React 19 + TypeScript + Three.js + Vite + Tailwind, éphémérides
[astronomy-engine](https://github.com/cosinekitty/astronomy). Données stockées
uniquement en local (localStorage), aucun tracker.

## Développement

Prérequis : [Bun](https://bun.sh) (le `bun.lock` fait foi) ou Node 22+.

```bash
bun install --frozen-lockfile
bun run dev          # http://localhost:3000
bun run build        # bundle de production dans dist/
bun run typecheck    # tsc --noEmit
bun run verify:security
```

## Les deux APK (et ce qu'ils font vraiment)

| APK | Fabrique | Sur Quest 3 |
|---|---|---|
| `uranie-vr-autonome.apk` | Capacitor (bundle embarqué) | Fenêtre 2D plate, hors-ligne. **Pas de WebXR** : la WebView Android n'expose pas `immersive-vr`. |
| `uranie-vr-quest3-webxr.apk` | Bubblewrap TWA → GitHub Pages | **Vraie VR 360° + passthrough**, mais dépend d'internet et de l'hébergement Pages. |

Le plus simple pour la VR reste d'ouvrir
<https://blessipo-crypto.github.io/astro-vr/> dans le navigateur du Quest.
La CI (`.github/workflows/build-apk.yml`) construit les deux APK, déploie
GitHub Pages et compile aussi l'exécutable Windows (Electron).
Chaque build reçoit un `versionCode` croissant (`1000 + n° de run`).
La version est affichée en permanence dans l'en-tête de l'app (badge
`v…` à côté du titre), sur le WebXR comme dans l'APK autonome et l'exe
Windows qui embarquent le même bundle : en CI elle vaut `1.0.<n° de run>`,
comme le `versionName` des APK et la version de l'exe ; en local elle
vient de `package.json`. Voir `src/version.ts`.

## Signature des APK — à lire avant tout

> ⚠️ **L'ancienne clé de signature a été committée dans ce dépôt avec son mot
> de passe en clair. Elle est considérée comme compromise pour toujours** :
> la retirer d'un nouveau commit ne suffit pas, l'historique Git la contient.
> Ne plus jamais l'utiliser. Les APK signés avec la nouvelle clé ne
> s'installeront pas par-dessus les anciens : **exporter les profils avant**,
> désinstaller l'ancienne app, puis installer la nouvelle.

La clé de signature ne vit **jamais** dans le dépôt. La CI la restaure depuis
deux secrets GitHub (Settings → Secrets and variables → Actions) :

- `URANIE_KEYSTORE_BASE64` : le fichier `.p12` encodé en base64, sur une ligne
- `URANIE_KEYSTORE_PASSWORD` : le mot de passe du keystore (alias `uranie-vr`)

Pour générer une nouvelle clé, **sur ta machine** (JDK 17 ou 21 requis) :

```powershell
# Windows
powershell -ExecutionPolicy Bypass -File scripts\generer-cle-signature.ps1
```

```bash
# macOS / Linux
bash scripts/generer-cle-signature.sh
```

Le script crée la clé **hors du dépôt** (`Documents/UranieVR/`), produit le
fichier base64 à coller dans le secret GitHub, et affiche l'empreinte SHA-256
du certificat. Sauvegarde la clé et son mot de passe dans un endroit sûr
(coffre de mots de passe) : sans eux, plus aucune mise à jour signée possible.

`bun run verify:security` échoue si une clé (`.p12`, `.jks`, `.keystore`)
réapparaît dans le dépôt ou si un mot de passe de signature en clair revient
dans un workflow.

## Licence

Projet personnel — tous droits réservés.
