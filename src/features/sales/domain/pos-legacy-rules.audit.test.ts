import { describe, expect, it } from 'vitest';
import { POS_LEGACY_RULES_AUDIT } from './pos-legacy-rules.audit';

describe('POS legacy rules audit map', () => {
  it('expone categorías fundacionales para extracción a Sales domain', () => {
    expect(POS_LEGACY_RULES_AUDIT.pricing.length).toBeGreaterThan(0);
    expect(POS_LEGACY_RULES_AUDIT.checkout.length).toBeGreaterThan(0);
    expect(POS_LEGACY_RULES_AUDIT.payments.length).toBeGreaterThan(0);
    expect(POS_LEGACY_RULES_AUDIT.tickets.length).toBeGreaterThan(0);
    expect(POS_LEGACY_RULES_AUDIT.apiBoundaries.length).toBeGreaterThan(0);
  });

  it('mapea reglas críticas ya detectadas en hooks legacy', () => {
    const serialized = JSON.stringify(POS_LEGACY_RULES_AUDIT);

    expect(serialized).toContain('0.01 y 999999.99');
    expect(serialized).toContain('canSubmitCheckout');
    expect(serialized).toContain('searchProducts devuelve [] en error');
    expect(serialized).toContain('createVenta/cancelVenta propagan error');
  });
});
