import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolveAppVersion } from '../src/version';

const readJson = (relative: string) =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));

describe('Version affichee', () => {
  test('en CI : 1.0.<numero de run>, comme les APK et l exe du workflow', () => {
    expect(
      resolveAppVersion('1.0.2', { GITHUB_ACTIONS: 'true', GITHUB_RUN_NUMBER: '42' })
    ).toBe('1.0.42');
  });

  test('en local : version de package.json', () => {
    expect(resolveAppVersion('1.0.2', {})).toBe('1.0.2');
    expect(
      resolveAppVersion('1.0.2', { GITHUB_RUN_NUMBER: '42' })
    ).toBe('1.0.2');
  });

  test('numero de run invalide : repli sur package.json', () => {
    expect(
      resolveAppVersion('1.0.2', { GITHUB_ACTIONS: 'true', GITHUB_RUN_NUMBER: 'x' })
    ).toBe('1.0.2');
  });

  test('package.json, electron et twa-manifest declarent la meme version', () => {
    const pkg = readJson('../package.json');
    const electron = readJson('../electron/package.json');
    const twa = readJson('../twa-manifest.json');
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(electron.version).toBe(pkg.version);
    expect(twa.appVersionName).toBe(pkg.version);
  });
});
