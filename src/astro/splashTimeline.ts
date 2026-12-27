export type SplashMovementId =
  | 'awakening'
  | 'sacred_geometry'
  | 'identity_core'
  | 'call_to_journey';

export interface SplashMovementSpec {
  id: SplashMovementId;
  roman: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  kenBurnsScale: [number, number];
  nebulaOpacity: [number, number];
}

export const COSMIC_SPLASH_DURATION_SEC = 25;

export const SPLASH_TIMELINE: SplashMovementSpec[] = [
  {
    id: 'awakening',
    roman: 'I',
    title: "L'Éveil du Cosmos",
    shortTitle: 'Éveil',
    subtitle: 'Nuit étoilée, nébuleuse profonde & premier cercle d’or',
    startSec: 0,
    endSec: 5,
    kenBurnsScale: [1.0, 1.05],
    nebulaOpacity: [0.0, 0.65],
  },
  {
    id: 'sacred_geometry',
    roman: 'II',
    title: 'La Géométrie Sacrée et l’Astrologie',
    shortTitle: 'Géométrie',
    subtitle: 'Zodiaque stylisé, hexagramme d’aspects, shimmer & constellations',
    startSec: 5,
    endSec: 12.5,
    kenBurnsScale: [1.05, 1.11],
    nebulaOpacity: [0.65, 0.72],
  },
  {
    id: 'identity_core',
    roman: 'III',
    title: "Le Cœur de l'Expérience",
    shortTitle: 'Identité',
    subtitle: 'Sceau lunaire & œil céleste, signature serif & ondes dorées',
    startSec: 12.5,
    endSec: 20,
    kenBurnsScale: [1.11, 1.16],
    nebulaOpacity: [0.72, 0.6],
  },
  {
    id: 'call_to_journey',
    roman: 'IV',
    title: "L'Appel au Voyage",
    shortTitle: 'Voyage',
    subtitle: 'Apaisement lumineux & seuil d’entrée vers votre univers',
    startSec: 20,
    endSec: 25,
    kenBurnsScale: [1.16, 1.18],
    nebulaOpacity: [0.6, 0.42],
  },
];

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * clamp01(t);

export const easeOutExpo = (t: number): number => {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

export const easeInOutSine = (t: number): number => {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
};

export const phaseProgress = (tSec: number, startSec: number, endSec: number): number =>
  clamp01((tSec - startSec) / Math.max(0.001, endSec - startSec));

export function formatTimecode(sec: number): string {
  const clamped = Math.max(0, Math.min(COSMIC_SPLASH_DURATION_SEC, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function getMovementAtTime(tSec: number): SplashMovementSpec {
  for (const m of SPLASH_TIMELINE) {
    if (tSec < m.endSec) return m;
  }
  return SPLASH_TIMELINE[SPLASH_TIMELINE.length - 1];
}

export interface SplashFrameState {
  tSec: number;
  movement: SplashMovementSpec;
  kenBurnsScale: number;
  nebulaOpacity: number;
  starfieldOpacity: number;
  particleSpeedMult: number;
  outerCircleDraw: number;
  outerRingDraw: number;
  zodiacTicksDraw: number;
  sacredGeoDraw: number;
  constellationDraw: number;
  geometryOpacity: number;
  breathFactor: number;
  shimmerPhase: number;
  sealDraw: number;
  sealAuraOpacity: number;
  titleReveal: number;
  titleLetterSpacingEm: number;
  wave1Progress: number;
  wave2Progress: number;
  dimOverlayOpacity: number;
  ctaReveal: number;
}

export function computeSplashFrame(tSec: number): SplashFrameState {
  const t = Math.max(0, Math.min(COSMIC_SPLASH_DURATION_SEC, tSec));
  const movement = getMovementAtTime(t);
  const movProg = phaseProgress(t, movement.startSec, movement.endSec);

  const kenBurnsScale = lerp(movement.kenBurnsScale[0], movement.kenBurnsScale[1], movProg);
  const nebulaOpacity = lerp(
    movement.nebulaOpacity[0],
    movement.nebulaOpacity[1],
    easeInOutSine(movProg)
  );
  const starfieldOpacity = lerp(0.15, 1.0, easeInOutSine(phaseProgress(t, 0, 2.5)));

  const particleSpeedMult =
    t >= 20 ? lerp(1.0, 0.35, easeInOutSine(phaseProgress(t, 20, 23))) : 1.0;

  // Movement I: minimalist golden circle 0:02 -> 0:05
  const outerCircleDraw = easeInOutSine(phaseProgress(t, 2, 5));

  // Movement II: dual ring + 12 zodiac divisions + sacred geometry + constellations
  const outerRingDraw = easeInOutSine(phaseProgress(t, 5, 7.25));
  const zodiacTicksDraw = easeOutExpo(phaseProgress(t, 5.25, 7.75));
  const sacredGeoDraw = easeInOutSine(phaseProgress(t, 7, 10.5));
  const constellationDraw = easeInOutSine(phaseProgress(t, 10, 12.5));

  let geometryOpacity = 1.0;
  if (t < 2) {
    geometryOpacity = 0;
  } else if (t < 5) {
    geometryOpacity = lerp(0.4, 0.9, phaseProgress(t, 2, 5));
  } else if (t >= 12.5 && t < 16) {
    geometryOpacity = lerp(0.95, 0.3, easeInOutSine(phaseProgress(t, 12.5, 16)));
  } else if (t >= 16 && t < 20) {
    geometryOpacity = 0.3;
  } else if (t >= 20) {
    geometryOpacity = lerp(0.3, 0.2, easeInOutSine(phaseProgress(t, 20, 22.5)));
  }

  // 8-second gentle breathing glow (0.125 Hz)
  const breathFactor = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 8 - Math.PI / 2);
  const shimmerPhase = phaseProgress(t, 7.5, 13.5);

  // Movement III: Central mystic seal + serif identity + dissipative waves
  const sealDraw = easeInOutSine(phaseProgress(t, 12.5, 15.75));
  const sealAuraOpacity =
    t < 13
      ? 0
      : t < 20
        ? lerp(0, 1, easeInOutSine(phaseProgress(t, 13, 16.5)))
        : lerp(1, 0.55, easeInOutSine(phaseProgress(t, 20, 23)));

  const titleReveal = easeOutExpo(phaseProgress(t, 14.5, 17.5));
  const titleLetterSpacingEm = lerp(0.18, 0.36, easeOutExpo(phaseProgress(t, 14.5, 18.5)));

  const wave1Progress = phaseProgress(t, 17, 19.25);
  const wave2Progress = phaseProgress(t, 18.125, 20.375);

  // Movement IV: subtle darkening & "Entrer dans votre univers"
  const dimOverlayOpacity = lerp(0, 0.34, easeInOutSine(phaseProgress(t, 20, 22.25)));
  const ctaReveal = easeOutExpo(phaseProgress(t, 21, 23.5));

  return {
    tSec: t,
    movement,
    kenBurnsScale,
    nebulaOpacity,
    starfieldOpacity,
    particleSpeedMult,
    outerCircleDraw,
    outerRingDraw,
    zodiacTicksDraw,
    sacredGeoDraw,
    constellationDraw,
    geometryOpacity,
    breathFactor,
    shimmerPhase,
    sealDraw,
    sealAuraOpacity,
    titleReveal,
    titleLetterSpacingEm,
    wave1Progress,
    wave2Progress,
    dimOverlayOpacity,
    ctaReveal,
  };
}
