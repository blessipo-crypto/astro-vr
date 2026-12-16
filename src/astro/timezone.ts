// Fuseau horaire de naissance : conversion heure locale -> UTC avec les
// regles historiques (heure d'ete ancienne, changements de fuseau) via Intl.
// Sans cela, une naissance a l'etranger ou avant un changement d'heure
// decale l'Ascendant et les maisons.

import type { CityPreset, NatalProfile } from './astroEngine';

const CITY_TIMEZONES: Record<string, string> = {
  // Outre-mer francais
  'pointe-a-pitre': 'America/Guadeloupe',
  'fort-de-france': 'America/Martinique',
  cayenne: 'America/Cayenne',
  'saint-denis-reunion': 'Indian/Reunion',
  'saint-pierre-reunion': 'Indian/Reunion',
  mamoudzou: 'Indian/Mayotte',
  noumea: 'Pacific/Noumea',
  papeete: 'Pacific/Tahiti',
  // Etranger
  bruxelles: 'Europe/Brussels',
  liege: 'Europe/Brussels',
  geneve: 'Europe/Zurich',
  lausanne: 'Europe/Zurich',
  zurich: 'Europe/Zurich',
  luxembourg: 'Europe/Luxembourg',
  monaco: 'Europe/Monaco',
  montreal: 'America/Toronto',
  quebec: 'America/Toronto',
  londres: 'Europe/London',
  madrid: 'Europe/Madrid',
  barcelone: 'Europe/Madrid',
  rome: 'Europe/Rome',
  milan: 'Europe/Rome',
  lisbonne: 'Europe/Lisbon',
  berlin: 'Europe/Berlin',
  casablanca: 'Africa/Casablanca',
  rabat: 'Africa/Casablanca',
  marrakech: 'Africa/Casablanca',
  alger: 'Africa/Algiers',
  tunis: 'Africa/Tunis',
  dakar: 'Africa/Dakar',
  antananarivo: 'Indian/Antananarivo',
  newyork: 'America/New_York',
  losangeles: 'America/Los_Angeles',
  rio: 'America/Sao_Paulo',
  tokyo: 'Asia/Tokyo',
  pekin: 'Asia/Shanghai',
  sydney: 'Australia/Sydney',
};

const COUNTRY_TIMEZONES: Record<string, string> = {
  France: 'Europe/Paris',
  Belgique: 'Europe/Brussels',
  Suisse: 'Europe/Zurich',
  Luxembourg: 'Europe/Luxembourg',
  Monaco: 'Europe/Monaco',
  Canada: 'America/Toronto',
  'Royaume-Uni': 'Europe/London',
  Espagne: 'Europe/Madrid',
  Italie: 'Europe/Rome',
  Portugal: 'Europe/Lisbon',
  Allemagne: 'Europe/Berlin',
  Maroc: 'Africa/Casablanca',
  Algérie: 'Africa/Algiers',
  Tunisie: 'Africa/Tunis',
  Sénégal: 'Africa/Dakar',
  Madagascar: 'Indian/Antananarivo',
  'États-Unis': 'America/New_York',
  Brésil: 'America/Sao_Paulo',
  Japon: 'Asia/Tokyo',
  Chine: 'Asia/Shanghai',
  Australie: 'Australia/Sydney',
  'Côte d’Ivoire': 'Africa/Abidjan',
};

export const COMMON_TIMEZONES: Array<{ id: string; label: string }> = [
  { id: 'Europe/Paris', label: 'Paris (France métropolitaine)' },
  { id: 'Europe/Brussels', label: 'Bruxelles' },
  { id: 'Europe/Zurich', label: 'Zurich / Genève' },
  { id: 'Europe/London', label: 'Londres' },
  { id: 'Europe/Madrid', label: 'Madrid' },
  { id: 'Europe/Rome', label: 'Rome' },
  { id: 'Europe/Berlin', label: 'Berlin' },
  { id: 'Europe/Lisbon', label: 'Lisbonne' },
  { id: 'Africa/Casablanca', label: 'Casablanca (Maroc)' },
  { id: 'Africa/Algiers', label: 'Alger' },
  { id: 'Africa/Tunis', label: 'Tunis' },
  { id: 'Africa/Dakar', label: 'Dakar' },
  { id: 'America/Guadeloupe', label: 'Guadeloupe' },
  { id: 'America/Martinique', label: 'Martinique' },
  { id: 'America/Cayenne', label: 'Guyane' },
  { id: 'Indian/Reunion', label: 'La Réunion' },
  { id: 'Indian/Mayotte', label: 'Mayotte' },
  { id: 'Pacific/Noumea', label: 'Nouvelle-Calédonie' },
  { id: 'Pacific/Tahiti', label: 'Tahiti' },
  { id: 'America/Toronto', label: 'Montréal / Toronto' },
  { id: 'America/New_York', label: 'New York' },
  { id: 'America/Chicago', label: 'Chicago' },
  { id: 'America/Denver', label: 'Denver' },
  { id: 'America/Los_Angeles', label: 'Los Angeles' },
  { id: 'America/Sao_Paulo', label: 'São Paulo / Rio' },
  { id: 'Asia/Tokyo', label: 'Tokyo' },
  { id: 'Asia/Shanghai', label: 'Pékin / Shanghai' },
  { id: 'Australia/Sydney', label: 'Sydney' },
  { id: 'UTC', label: 'UTC (temps universel)' },
];

export function guessTimeZoneForCity(city: CityPreset | undefined): string {
  if (!city) return 'Europe/Paris';
  return CITY_TIMEZONES[city.id] ?? COUNTRY_TIMEZONES[city.country] ?? 'Europe/Paris';
}

export function isValidTimeZone(tz: string | undefined): tz is string {
  if (!tz) return false;
  try {
    Intl.DateTimeFormat('fr-FR', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// Decalage (ms) du fuseau par rapport a UTC a l'instant donne.
function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second')
  );
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

// Convertit une heure murale locale (YYYY-MM-DDTHH:mm) dans le fuseau donne
// vers l'instant UTC correspondant, regles historiques incluses.
export function zonedLocalToUtc(localIso: string, timeZone: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(localIso);
  if (!m) {
    const fallback = new Date(localIso);
    return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
  }
  const [, y, mo, d, h, mi, sec] = m;
  const wallAsUtc = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(sec ?? 0));
  if (!isValidTimeZone(timeZone) || timeZone === 'UTC') return new Date(wallAsUtc);
  // Iteration : le decalage depend de l'instant, on converge en 2 passes.
  let utc = wallAsUtc - timeZoneOffsetMs(new Date(wallAsUtc), timeZone);
  utc = wallAsUtc - timeZoneOffsetMs(new Date(utc), timeZone);
  return new Date(utc);
}

export function utcOffsetLabel(date: Date, timeZone: string): string {
  if (!isValidTimeZone(timeZone)) return '';
  const offsetMin = Math.round(timeZoneOffsetMs(date, timeZone) / 60000);
  const sign = offsetMin >= 0 ? '+' : '−';
  const abs = Math.abs(offsetMin);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`;
}

// Instant UTC de naissance d'un profil : fuseau explicite si present,
// sinon fuseau deduit de la ville de naissance (migration douce).
export function profileBirthUtc(profile: NatalProfile, city: CityPreset | undefined): Date {
  const tz = isValidTimeZone(profile.birthTimeZone)
    ? profile.birthTimeZone
    : guessTimeZoneForCity(city);
  return zonedLocalToUtc(profile.birthDateIso, tz);
}

export function profileTimeZone(profile: NatalProfile, city: CityPreset | undefined): string {
  return isValidTimeZone(profile.birthTimeZone)
    ? profile.birthTimeZone
    : guessTimeZoneForCity(city);
}
