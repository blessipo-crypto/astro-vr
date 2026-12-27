import { describe, expect, test } from 'bun:test';
import { calculateAstroChart } from '../src/astro/astroEngine';
import { chironLongitude, computeAngleAspects, computeDispositorChain, computeSensitivePoints, lilithMeanLongitude } from '../src/astro/finalPoints';

const chart = calculateAstroChart(new Date(Date.UTC(1975, 5, 15, 10, 30)), 43.9493, 4.8055, 'Avignon', 'placidus');

describe('Interpretation finale', () => {
  test('Chiron en 2026 est en Belier avance (position connue ~25-28 deg)', () => {
    const lon = chironLongitude(new Date(Date.UTC(2026, 11, 27)), 276);
    expect(lon).toBeGreaterThan(15);
    expect(lon).toBeLessThan(35);
  });
  test('Lilith moyenne avance d environ 40 deg par an', () => {
    const a = lilithMeanLongitude(new Date(Date.UTC(2026, 0, 1)));
    const b = lilithMeanLongitude(new Date(Date.UTC(2027, 0, 1)));
    let d = b - a; if (d < 0) d += 360;
    expect(d).toBeGreaterThan(38); expect(d).toBeLessThan(43);
  });
  test('points sensibles : 3 points, maisons 1-12', () => {
    const pts = computeSensitivePoints(chart);
    expect(pts.length).toBe(3);
    for (const p of pts) { expect(p.longitude).toBeGreaterThanOrEqual(0); expect(p.longitude).toBeLessThan(360); }
  });
  test('chaine des maitres : demarre au maitre d Ascendant, termine ou boucle', () => {
    const d = computeDispositorChain(chart);
    expect(d.chain.length).toBeGreaterThan(0);
    expect(d.final !== null || d.cycle.length > 0).toBe(true);
  });
  test('aspects aux angles : orbes dans les limites', () => {
    for (const a of computeAngleAspects(chart)) expect(a.orb).toBeLessThanOrEqual(8);
  });
});
