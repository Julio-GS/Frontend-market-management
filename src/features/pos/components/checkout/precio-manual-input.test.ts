import { describe, expect, it } from 'vitest';
import { requiresPrecioManual } from './precio-manual-input.utils';

describe('requiresPrecioManual', () => {
  it('requiere precio manual para categorías F/V/P/C', () => {
    expect(requiresPrecioManual('F')).toBe(true);
    expect(requiresPrecioManual('V')).toBe(true);
    expect(requiresPrecioManual('P')).toBe(true);
    expect(requiresPrecioManual('C')).toBe(true);
  });

  it('no requiere para otras categorías o nulos', () => {
    expect(requiresPrecioManual('A')).toBe(false);
    expect(requiresPrecioManual('')).toBe(false);
    expect(requiresPrecioManual(null)).toBe(false);
  });

  it('acepta categoría en minúscula', () => {
    expect(requiresPrecioManual('f')).toBe(true);
  });
});
