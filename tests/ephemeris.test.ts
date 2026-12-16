import { describe, expect, test } from 'bun:test';
import {
  calculateAstroChart,
  calculateSolarReturnDate,
} from '../src/astro/astroEngine';
import { zonedLocalToUtc } from '../src/astro/timezone';

const angularDiff = (a: number, b: number) => {
  const raw = Math.abs(a - b) % 360;
  return raw > 180 ? 360 - raw : raw;
};

const planetLon = (dateIso: string, id: string) => {
  const chart = calculateAstroChart(new Date(dateIso), 48.8566, 2.3522, 'Paris');
  return chart.planets.find((p) => p.id === id)!.longitude;
};

describe('Éphémérides : repères astronomiques connus', () => {
  test('équinoxe de mars 2024 : Soleil à 0° Bélier', () => {
    // 20 mars 2024, 03:06 UTC
    expect(angularDiff(planetLon('2024-03-20T03:06:00Z', 'sun'), 0)).toBeLessThan(0.05);
  });

  test('solstice de juin 2024 : Soleil à 0° Cancer', () => {
    // 20 juin 2024, 20:51 UTC
    expect(angularDiff(planetLon('2024-06-20T20:51:00Z', 'sun'), 90)).toBeLessThan(0.05);
  });

  test('solstice de décembre 2024 : Soleil à 0° Capricorne', () => {
    // 21 décembre 2024, 09:21 UTC
    expect(angularDiff(planetLon('2024-12-21T09:21:00Z', 'sun'), 270)).toBeLessThan(0.05);
  });

  test('éclipse solaire du 8 avril 2024 : Soleil conjoint Lune vers 19° Bélier', () => {
    const sun = planetLon('2024-04-08T18:17:00Z', 'sun');
    const moon = planetLon('2024-04-08T18:17:00Z', 'moon');
    expect(angularDiff(sun, moon)).toBeLessThan(0.6);
    expect(angularDiff(sun, 19)).toBeLessThan(1.5);
  });

  test('pleine lune du 25 mars 2024 : Lune opposée au Soleil', () => {
    const sun = planetLon('2024-03-25T07:00:00Z', 'sun');
    const moon = planetLon('2024-03-25T07:00:00Z', 'moon');
    expect(Math.abs(angularDiff(sun, moon) - 180)).toBeLessThan(1.5);
  });
});

describe('Thème de référence : Albert Einstein', () => {
  // 14 mars 1879, 11h30 locale à Ulm (heure locale moyenne ~UTC+0:40)
  const chart = calculateAstroChart(
    zonedLocalToUtc('1879-03-14T11:30', 'Europe/Berlin'),
    48.4011,
    9.9876,
    'Ulm'
  );

  test('Soleil en Poissons vers 23°30', () => {
    const sun = chart.planets.find((p) => p.id === 'sun')!;
    expect(sun.sign.name).toBe('Poissons');
    expect(Math.abs(sun.degInSign - 23.5)).toBeLessThan(0.6);
  });

  test('Ascendant en Cancer', () => {
    expect(chart.ascSign.name).toBe('Cancer');
    expect(chart.ascendant % 30).toBeGreaterThan(8);
    expect(chart.ascendant % 30).toBeLessThan(16);
  });

  test('maisons cohérentes : ASC opposé DSC, planètes en maisons 1-12', () => {
    expect(Math.abs(angularDiff(chart.ascendant, chart.descendant) - 180)).toBeLessThan(0.01);
    for (const p of chart.planets) {
      expect(p.house).toBeGreaterThanOrEqual(1);
      expect(p.house).toBeLessThanOrEqual(12);
    }
    expect(chart.houses).toHaveLength(12);
  });
});

describe('Révolution solaire', () => {
  test('le Soleil de la RS retrouve exactement sa longitude natale', () => {
    const birth = zonedLocalToUtc('1975-06-15T08:30', 'Europe/Paris');
    const natal = calculateAstroChart(birth, 43.95, 4.81, 'Avignon');
    const natalSun = natal.planets.find((p) => p.id === 'sun')!.longitude;
    const srDate = calculateSolarReturnDate(natalSun, birth, 2026);
    const sr = calculateAstroChart(srDate, 43.95, 4.81, 'Avignon');
    const srSun = sr.planets.find((p) => p.id === 'sun')!.longitude;
    expect(angularDiff(srSun, natalSun)).toBeLessThan(0.02);
    expect(srDate.getUTCFullYear()).toBe(2026);
  });
});

describe('Fuseau horaire de naissance', () => {
  test('Paris été 1985 : UTC+2 (heure d’été réintroduite en 1976)', () => {
    expect(zonedLocalToUtc('1985-06-15T08:30', 'Europe/Paris').toISOString()).toBe(
      '1985-06-15T06:30:00.000Z'
    );
  });

  test('Paris été 1975 : encore UTC+1', () => {
    expect(zonedLocalToUtc('1975-06-15T08:30', 'Europe/Paris').toISOString()).toBe(
      '1975-06-15T07:30:00.000Z'
    );
  });

  test('Paris hiver 1975 : UTC+1', () => {
    expect(zonedLocalToUtc('1975-01-15T08:30', 'Europe/Paris').toISOString()).toBe(
      '1975-01-15T07:30:00.000Z'
    );
  });

  test('Paris été 1945 : double heure d’été UTC+2', () => {
    expect(zonedLocalToUtc('1945-07-01T12:00', 'Europe/Paris').toISOString()).toBe(
      '1945-07-01T10:00:00.000Z'
    );
  });

  test('Paris avant 1911 : heure locale moyenne ~UTC+0:09', () => {
    const utc = zonedLocalToUtc('1900-06-01T12:00', 'Europe/Paris');
    const offsetMin = (Date.UTC(1900, 5, 1, 12, 0) - utc.getTime()) / 60000;
    expect(offsetMin).toBeGreaterThan(5);
    expect(offsetMin).toBeLessThan(15);
  });

  test('New York hiver : UTC-5, été : UTC-4', () => {
    expect(zonedLocalToUtc('1990-01-01T12:00', 'America/New_York').toISOString()).toBe(
      '1990-01-01T17:00:00.000Z'
    );
    expect(zonedLocalToUtc('1990-07-01T12:00', 'America/New_York').toISOString()).toBe(
      '1990-07-01T16:00:00.000Z'
    );
  });

  test('Guadeloupe : UTC-4 toute l’année', () => {
    expect(zonedLocalToUtc('2000-06-01T12:00', 'America/Guadeloupe').toISOString()).toBe(
      '2000-06-01T16:00:00.000Z'
    );
    expect(zonedLocalToUtc('2000-01-01T12:00', 'America/Guadeloupe').toISOString()).toBe(
      '2000-01-01T16:00:00.000Z'
    );
  });
});
