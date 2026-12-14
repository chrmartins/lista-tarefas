import { afterEach, describe, expect, it, vi } from 'vitest';
import { readThemeChoice, resolveTheme, THEME_SCRIPT, THEME_STORAGE_KEY, type ThemeChoice } from './theme';

function stubSystem(prefersLight: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: prefersLight && query.includes('light'), addEventListener() {}, removeEventListener() {} }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('resolveTheme', () => {
  it('Claro e Escuro valem sempre; Sistema segue o sistema', () => {
    expect(resolveTheme('claro', false)).toBe('light');
    expect(resolveTheme('escuro', true)).toBe('dark');
    expect(resolveTheme('sistema', true)).toBe('light');
    expect(resolveTheme('sistema', false)).toBe('dark');
  });
});

describe('readThemeChoice', () => {
  it('sem nada salvo ou com valor estranho vale Sistema', () => {
    expect(readThemeChoice()).toBe('sistema');
    localStorage.setItem(THEME_STORAGE_KEY, 'roxo');
    expect(readThemeChoice()).toBe('sistema');
    localStorage.setItem(THEME_STORAGE_KEY, 'claro');
    expect(readThemeChoice()).toBe('claro');
  });
});

describe('THEME_SCRIPT', () => {
  const casos: Array<[string | null, boolean]> = [];
  for (const salvo of [null, 'claro', 'escuro', 'sistema', 'roxo']) for (const claro of [true, false]) casos.push([salvo, claro]);

  it.each(casos)('com %s salvo e sistema claro=%s, dá o mesmo tema que resolveTheme', (salvo, claro) => {
    stubSystem(claro);
    if (salvo) localStorage.setItem(THEME_STORAGE_KEY, salvo);
    new Function(THEME_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe(resolveTheme(readThemeChoice() as ThemeChoice, claro));
  });
});
