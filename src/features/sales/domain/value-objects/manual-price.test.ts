import { describe, expect, it } from 'vitest';
import { createManualPrice } from './manual-price';

describe('ManualPrice VO', () => {
  it('acepta precio manual en rango permitido legacy POS', () => {
    const value = createManualPrice(1250.5);

    expect(value.value).toBe(1250.5);
  });

  it('rechaza precio manual fuera de rango', () => {
    expect(() => createManualPrice(0)).toThrowError(
      'El precio manual debe estar entre 0.01 y 999999.99'
    );
  });

  it('acepta valores de borde del rango permitido', () => {
    expect(createManualPrice(0.01).value).toBe(0.01);
    expect(createManualPrice(999999.99).value).toBe(999999.99);
  });

  it('rechaza valores no finitos', () => {
    expect(() => createManualPrice(Number.NaN)).toThrowError(
      'El precio manual debe estar entre 0.01 y 999999.99'
    );
  });
});
