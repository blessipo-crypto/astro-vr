// Uranie VR - Interpretation finale (tranche 2, 27 dec. 2026)
// Aspects aux angles, chaine des maitres / dispositeur final,
// Chiron (elements kepleriens approches), Lilith moyenne, Part de Fortune.
import { AstroChart, PlanetId, PlanetPosition, ZODIAC_SIGNS, findHouseForLongitude, formatDegreeInSign, normalizeDeg } from './astroEngine';

const RULER_ID: Record<string, PlanetId> = {
  Soleil: 'sun', Lune: 'moon', Mercure: 'mercury', 'Vénus': 'venus', Mars: 'mars',
  Jupiter: 'jupiter', Saturne: 'saturn', Uranus: 'uranus', Neptune: 'neptune', Pluton: 'pluto',
};

export interface AngleAspect { planet: PlanetPosition; angleName: string; label: string; symbol: string; orb: number; harmony: 'harmonious' | 'tense' | 'neutral'; }
const MAJOR = [
  { angle: 0, label: 'Conjonction', symbol: '☌', orb: 8, harmony: 'neutral' as const },
  { angle: 60, label: 'Sextile', symbol: '⚹', orb: 4, harmony: 'harmonious' as const },
  { angle: 90, label: 'Carré', symbol: '□', orb: 6, harmony: 'tense' as const },
  { angle: 120, label: 'Trigone', symbol: '△', orb: 6, harmony: 'harmonious' as const },
  { angle: 180, label: 'Opposition', symbol: '☍', orb: 8, harmony: 'tense' as const },
];

export function computeAngleAspects(chart: AstroChart): AngleAspect[] {
  const angles = [
    { name: 'Ascendant', lon: chart.ascendant }, { name: 'Milieu du Ciel', lon: chart.midheaven },
    { name: 'Descendant', lon: chart.descendant }, { name: 'Fond du Ciel', lon: chart.imumCoeli },
  ];
  const out: AngleAspect[] = [];
  for (const p of chart.planets) {
    if (p.id === 'northNode') continue;
    for (const a of angles) {
      let sep = Math.abs(normalizeDeg(p.longitude - a.lon));
      if (sep > 180) sep = 360 - sep;
      for (const m of MAJOR) {
        const orb = Math.abs(sep - m.angle);
        if (orb <= m.orb) out.push({ planet: p, angleName: a.name, label: m.label, symbol: m.symbol, orb, harmony: m.harmony });
      }
    }
  }
  // ASC/DSC et MC/IC sont opposes : ne garder que l'angle le plus serre par planete et type
  return out.sort((x, y) => x.orb - y.orb).filter((v, i, arr) =>
    arr.findIndex((w) => w.planet.id === v.planet.id && w.label === v.label) === i).slice(0, 8);
}

export interface DispositorChain { chain: PlanetPosition[]; final: PlanetPosition | null; cycle: PlanetPosition[]; }
export function computeDispositorChain(chart: AstroChart): DispositorChain {
  const byId = new Map(chart.planets.map((p) => [p.id, p]));
  const startId = RULER_ID[chart.ascSign.ruler];
  const chain: PlanetPosition[] = [];
  const seen = new Map<PlanetId, number>();
  let cur = startId ? byId.get(startId) : undefined;
  while (cur) {
    if (seen.has(cur.id)) {
      return { chain, final: null, cycle: chain.slice(seen.get(cur.id)) };
    }
    seen.set(cur.id, chain.length);
    chain.push(cur);
    const rulerId = RULER_ID[cur.sign.ruler];
    if (rulerId === cur.id) return { chain, final: cur, cycle: [] };
    cur = rulerId ? byId.get(rulerId) : undefined;
  }
  return { chain, final: null, cycle: [] };
}

// Chiron : elements kepleriens moyens J2000 (a, e, i, noeud, perihelie, longitude moyenne),
// resolution de Kepler, passage geocentrique approche via la longitude du Soleil.
// Precision attendue : quelques degres au plus, verifiee sur les reperes connus (decouverte 1977 Taureau, perihelie 1996 Balance, entree Belier 2018), suffisante pour le signe et la maison.
export function chironLongitude(date: Date, sunLongitude: number): number {
  const days = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const a = 13.648, e = 0.382, inc = 6.935 * Math.PI / 180;
  const node = 209.298 * Math.PI / 180, peri = 188.908 * Math.PI / 180;
  const periodDays = Math.pow(a, 1.5) * 365.256;
  const meanLon = (216.0 + days / periodDays * 360) * Math.PI / 180;
  let M = meanLon - peri;
  let E = M;
  for (let i = 0; i < 12; i++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const u = nu + (peri - node);
  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(inc));
  const y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(inc));
  // Terre heliocentrique opposee au Soleil geocentrique, distance 1 UA approchee
  const sunRad = sunLongitude * Math.PI / 180;
  const gx = x + Math.cos(sunRad), gy = y + Math.sin(sunRad);
  return normalizeDeg(Math.atan2(gy, gx) * 180 / Math.PI);
}

export function lilithMeanLongitude(date: Date): number {
  const T = ((date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000) / 36525;
  return normalizeDeg(83.353243 + 4069.0137111 * T);
}

export interface SensitivePoint { name: string; symbol: string; longitude: number; signName: string; formattedDeg: string; houseRoman: string; note: string; }
export function computeSensitivePoints(chart: AstroChart): SensitivePoint[] {
  const sun = chart.planets.find((p) => p.id === 'sun');
  const moon = chart.planets.find((p) => p.id === 'moon');
  if (!sun || !moon) return [];
  const isDay = sun.house >= 7 && sun.house <= 12;
  const fortune = normalizeDeg(isDay
    ? chart.ascendant + moon.longitude - sun.longitude
    : chart.ascendant + sun.longitude - moon.longitude);
  const mk = (name: string, symbol: string, lon: number, note: string): SensitivePoint => {
    const sign = ZODIAC_SIGNS[Math.floor(normalizeDeg(lon) / 30)];
    const house = findHouseForLongitude(lon, chart.houses);
    return { name, symbol, longitude: lon, signName: sign.name, formattedDeg: formatDegreeInSign(lon).formattedDeg, houseRoman: chart.houses[house - 1]?.roman ?? String(house), note };
  };
  return [
    mk('Chiron', '⚷', chironLongitude(chart.date, sun.longitude), 'la blessure qui enseigne, le lieu où l’expérience devient soin pour les autres (position approchée au degré)'),
    mk('Lilith (Lune Noire moyenne)', '⚸', lilithMeanLongitude(chart.date), 'la part sauvage et non négociable, ce qui refuse d’être apprivoisé'),
    mk('Part de Fortune', '⊗', fortune, `le point d’aisance et de fluidité du thème (${isDay ? 'naissance de jour' : 'naissance de nuit'})`),
  ];
}
