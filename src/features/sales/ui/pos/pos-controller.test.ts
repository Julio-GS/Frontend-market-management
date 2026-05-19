import { describe, expect, it, vi } from 'vitest';
import type { Venta } from '@/lib/api/ventas-api';
import { createPosController } from './pos-controller';

describe('createPosController', () => {
  it('delegates checkout validation and payload build to createSale use-case before repository', async () => {
    const sale: Venta = {
      id: 'v-1',
      numero_ticket: 'A-0001-00000099',
      updated_at: '2026-05-08T03:00:00Z',
    };

    const createSaleRepository = vi.fn(async () => sale);
    const repository = {
      createSale: createSaleRepository,
      cancelSale: vi.fn(),
    };

    const controller = createPosController({ salesRepository: repository, cajaId: 'caja-1' });

    await expect(
      controller.confirmCheckout({
        lines: [{ productId: 'p1', quantity: 1, unitPrice: 100, requiresManualPrice: false }],
        totalToCharge: 100,
        paymentAllocations: [{ method: 'efectivo', amount: 100 }],
      })
    ).resolves.toEqual(sale);

    expect(createSaleRepository).toHaveBeenCalledTimes(1);
    expect(createSaleRepository).toHaveBeenCalledWith(
      expect.objectContaining({ caja_id: 'caja-1' })
    );
  });

  it('returns settlement preview using calculateSettlement use-case contract', () => {
    const controller = createPosController({
      salesRepository: {
        createSale: vi.fn(),
        cancelSale: vi.fn(),
      },
      cajaId: 'caja-1',
    });

    const result = controller.getSettlementPreview({
      totalToCharge: 100,
      paymentAllocations: [{ method: 'efectivo', amount: 80 }],
    });

    expect(result).toEqual({ amountDue: 20, refundDue: 0, carryOverCredit: 0 });
  });

  it('expone settlement state con crédito arrastrado para frontera UI POS', () => {
    const controller = createPosController({
      salesRepository: {
        createSale: vi.fn(),
        cancelSale: vi.fn(),
      },
      cajaId: 'caja-1',
    });

    const result = controller.getSettlementPreview({
      totalToCharge: 100,
      paymentAllocations: [{ method: 'saldo-favor', amount: 130 }],
    });

    expect(result).toEqual({ amountDue: 0, refundDue: 0, carryOverCredit: 30 });
  });

  it('propaga draft de tickets para bloquear confirmación si hay split/open tickets', () => {
    const repository = {
      createSale: vi.fn(),
      cancelSale: vi.fn(),
    };

    const controller = createPosController({ salesRepository: repository, cajaId: 'caja-1' });

    expect(() =>
      controller.confirmCheckout({
        lines: [{ productId: 'p1', quantity: 1, unitPrice: 100, requiresManualPrice: false }],
        tickets: [
          { id: 'ticket-1', label: 'Ticket 1' },
          { id: 'ticket-2', label: 'Ticket 2' },
        ],
        totalToCharge: 100,
        paymentAllocations: [{ method: 'efectivo', amount: 100 }],
      })
    ).toThrowError('No se puede persistir una venta con tickets abiertos o divididos');

    expect(repository.createSale).not.toHaveBeenCalled();
  });

  it('confirma venta cuando el borrador tiene un solo ticket abierto y pago final completo', async () => {
    const sale: Venta = {
      id: 'v-2',
      numero_ticket: 'A-0001-00000100',
      updated_at: '2026-05-10T12:00:00Z',
    };

    const repository = {
      createSale: vi.fn(async () => sale),
      cancelSale: vi.fn(),
    };

    const controller = createPosController({ salesRepository: repository, cajaId: 'caja-1' });

    await expect(
      controller.confirmCheckout({
        lines: [{ productId: 'p1', quantity: 1, unitPrice: 250, requiresManualPrice: false }],
        tickets: [{ id: 'ticket-1', label: 'Ticket 1' }],
        totalToCharge: 250,
        paymentAllocations: [{ method: 'efectivo', amount: 250 }],
      })
    ).resolves.toEqual(sale);

    expect(repository.createSale).toHaveBeenCalledTimes(1);
  });
});
