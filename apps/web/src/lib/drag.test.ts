import { afterEach, describe, expect, it, vi } from 'vitest';
import { clampChipPosition, DRAG_THRESHOLD_PX, prefersReducedMotion } from './drag';

afterEach(() => vi.unstubAllGlobals());

describe('lib/drag', () => {
  it('o limiar é de 6 px', () => {
    expect(DRAG_THRESHOLD_PX).toBe(6);
  });

  it('a ficha fica ao lado do ponteiro e nunca sai da janela', () => {
    expect(clampChipPosition(100, 100, null)).toEqual({ x: 114, y: 82 });
    const canto = clampChipPosition(0, 0, null);
    expect(canto).toEqual({ x: 14, y: 8 });
    const fim = clampChipPosition(window.innerWidth, window.innerHeight, null);
    expect(fim.x).toBeLessThanOrEqual(window.innerWidth - 8);
    expect(fim.y).toBeLessThanOrEqual(window.innerHeight - 8);
  });

  it('prefersReducedMotion segue a preferência e é falso sem matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(prefersReducedMotion()).toBe(false);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(prefersReducedMotion()).toBe(true);
  });
});
