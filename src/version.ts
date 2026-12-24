// Source unique de la version affichee dans l'app (badge v... dans l'en-tete).
//
// En CI, le workflow (.github/workflows/build-apk.yml) estampille deja les
// APK (versionName), le TWA et l'exe Windows en "1.0.<numero de run>".
// Le bundle web construit dans le meme run recoit donc exactement la meme
// version via GITHUB_RUN_NUMBER, variable fournie par GitHub Actions :
// aucun changement de workflow n'est necessaire et le badge correspond
// toujours aux metadonnees de l'APK / de l'exe du meme build.
// En local (dev ou build manuel), la version vient de package.json.
// Si le schema "1.0.<run>" change un jour dans le workflow, changer
// resolveAppVersion en meme temps (tests/version.test.ts garde le lien).

declare const __APP_VERSION__: string | undefined;

export function resolveAppVersion(
  packageVersion: string,
  env: Record<string, string | undefined>
): string {
  const runNumber =
    env.GITHUB_ACTIONS === 'true' ? env.GITHUB_RUN_NUMBER : undefined;
  return runNumber && /^\d+$/.test(runNumber)
    ? `1.0.${runNumber}`
    : packageVersion;
}

// Injectee au build par vite.config.ts (define __APP_VERSION__).
export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__
    ? __APP_VERSION__
    : 'dev';
