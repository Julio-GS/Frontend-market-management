import { describe, expect, it, vi } from 'vitest';

import { createPricingApi } from './pricing-api';

describe('createPricingApi', () => {
  it('calcula precio usando contrato backend /pricing/calculate', async () => {
    const payload = {
      calculatedPrice: 130,
      suggestedPrice: 130,
      markupPercentage: 30,
      markupSource: 'global',
    } as const;

    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => payload,
    });

    const api = createPricingApi({ request });
    const result = await api.calculatePrice({ cost: 100 });

    expect(request).toHaveBeenCalledWith('/pricing/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cost: 100 }),
    });
    expect(result).toEqual(payload);
  });

  it('actualiza markup global con endpoint /pricing/global-markup', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: 'Global markup updated to 30%', percentage: 30 }),
    });

    const api = createPricingApi({ request });
    const result = await api.updateGlobalMarkup({ markup: 30 });

    expect(request).toHaveBeenCalledWith('/pricing/global-markup', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markup: 30 }),
    });
    expect(result.percentage).toBe(30);
  });

  it('consulta historial de precios por producto con limit opcional', async () => {
    const history = [{ id: 'h1' }, { id: 'h2' }];
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => history,
    });

    const api = createPricingApi({ request });
    const result = await api.getPriceHistory('prod-1', 25);

    expect(request).toHaveBeenCalledWith('/pricing/historia/producto/prod-1?limit=25', {
      method: 'GET',
    });
    expect(result).toEqual(history);
  });
});
