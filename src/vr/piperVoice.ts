// Voix neuronale locale Piper (Siwis, francaise feminine douce).
// Le modele (~63 Mo) est telecharge une seule fois depuis Hugging Face puis
// conserve dans l'OPFS du navigateur/Electron : ensuite, synthese 100 % locale,
// aucun texte ne quitte l'appareil.
import { getFrenchVoicePreferences, splitIntoSpeechChunks } from './audio';

export const SIWIS_VOICE_ID = 'fr_FR-siwis-medium';
const SIWIS_READY_KEY = 'uranie_vr_siwis_ready_v1';

type PiperModule = typeof import('@realtimex/piper-tts-web');
type PiperSession = InstanceType<PiperModule['TtsSession']>;

let piperModule: PiperModule | null = null;
let sessionPromise: Promise<PiperSession> | null = null;
let currentAudio: HTMLAudioElement | null = null;
let speakToken = 0;

async function loadPiper(): Promise<PiperModule> {
  if (!piperModule) {
    piperModule = await import('@realtimex/piper-tts-web');
  }
  return piperModule;
}

export function isSiwisMarkedReady(): boolean {
  try {
    return localStorage.getItem(SIWIS_READY_KEY) === '1';
  } catch {
    return false;
  }
}

function markSiwisReady(ready: boolean): void {
  try {
    if (ready) localStorage.setItem(SIWIS_READY_KEY, '1');
    else localStorage.removeItem(SIWIS_READY_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export async function isSiwisStored(): Promise<boolean> {
  try {
    const tts = await loadPiper();
    const stored = await tts.stored();
    const ready = stored.includes(SIWIS_VOICE_ID);
    markSiwisReady(ready);
    return ready;
  } catch {
    return isSiwisMarkedReady();
  }
}

export async function downloadSiwis(
  onProgress?: (percent: number) => void
): Promise<void> {
  const tts = await loadPiper();
  await tts.download(SIWIS_VOICE_ID, (progress) => {
    if (onProgress && progress.total > 0) {
      onProgress(Math.min(100, Math.round((progress.loaded / progress.total) * 100)));
    }
  });
  markSiwisReady(true);
}

export async function removeSiwis(): Promise<void> {
  stopPiperSpeech();
  const tts = await loadPiper();
  await tts.remove(SIWIS_VOICE_ID);
  markSiwisReady(false);
  sessionPromise = null;
}

async function getSession(): Promise<PiperSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const tts = await loadPiper();
      return tts.TtsSession.create({ voiceId: SIWIS_VOICE_ID });
    })();
    sessionPromise.catch(() => {
      sessionPromise = null;
    });
  }
  return sessionPromise;
}

export function stopPiperSpeech(): void {
  speakToken += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio = null;
  }
}

export async function speakWithPiper(
  text: string,
  options?: {
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): Promise<boolean> {
  const token = ++speakToken;
  try {
    const session = await getSession();
    const prefs = getFrenchVoicePreferences();
    // Le debit prefere (0,92 par defaut) est rapporte a la vitesse naturelle Piper.
    const playbackRate = Math.min(
      1.25,
      Math.max(0.75, (options?.rate ?? prefs.rate) / 0.92)
    );
    const chunks = splitIntoSpeechChunks(text);
    let started = false;
    for (const chunk of chunks) {
      if (token !== speakToken) return false;
      const wav = await session.predict(chunk);
      if (token !== speakToken) return false;
      const url = URL.createObjectURL(wav);
      try {
        await new Promise<void>((resolve, reject) => {
          const audio = new Audio(url);
          audio.playbackRate = playbackRate;
          audio.preservesPitch = true;
          currentAudio = audio;
          audio.onplay = () => {
            if (!started) {
              started = true;
              options?.onStart?.();
            }
          };
          audio.onended = () => resolve();
          audio.onerror = () => reject(new Error('Lecture audio Piper impossible'));
          audio.play().catch(reject);
        });
      } finally {
        URL.revokeObjectURL(url);
        if (currentAudio) currentAudio = null;
      }
      if (token !== speakToken) return false;
    }
    options?.onEnd?.();
    return true;
  } catch {
    if (token === speakToken) options?.onError?.();
    return false;
  }
}
