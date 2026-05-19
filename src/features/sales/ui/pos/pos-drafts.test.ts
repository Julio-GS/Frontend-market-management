import { describe, expect, it } from 'vitest';
import { buildSaleDraftFromPosState } from './pos-drafts';

describe('buildSaleDraftFromPosState', () => {
  it('mapea carrito y tickets del POS legacy a SaleDraft transitorio', () => {
    const draft = buildSaleDraftFromPosState({
      cart: [
        {
          id: 'prod-1',
          unitPrice: 10,
          quantity: 2,
          requierePrecioManual: false,
        },
      ],
      tickets: [{ id: 'ticket-1', label: 'Ticket 1' }],
    });

    expect(draft.tickets).toEqual([{ id: 'ticket-1', label: 'Ticket 1' }]);
    expect(draft.lines).toEqual([
      {
        productId: 'prod-1',
        quantity: 2,
        unitPrice: 10,
        requiresManualPrice: false,
        manualPrice: undefined,
      },
    ]);
  });

  it('detecta split/open tickets como draft no persistible hasta confirmación final', () => {
    const draft = buildSaleDraftFromPosState({
      cart: [],
      tickets: [
        { id: 'ticket-1', label: 'Ticket 1' },
        { id: 'ticket-2', label: 'Ticket 2' },
      ],
    });

    expect(draft.tickets).toHaveLength(2);
  });
});
