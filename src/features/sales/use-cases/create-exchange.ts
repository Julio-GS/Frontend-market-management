import type { Exchange, ExchangeResult } from '../domain/entities/exchange';
import { calculateSettlement } from './calculate-settlement';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createExchange(payload: Exchange): ExchangeResult {
  if (!payload.saleId) {
    throw new Error('La venta origen es inválida para procesar cambio');
  }

  if (payload.returnAmount < 0 || payload.newItemsTotal < 0) {
    throw new Error('Los montos del cambio deben ser mayores o iguales a cero');
  }

  const settlement = calculateSettlement({
    cartTotal: roundMoney(payload.newItemsTotal),
    paymentAllocations: [{ method: 'devolucion', amount: roundMoney(payload.returnAmount) }],
    overpaymentDestination:
      payload.settlementPreference === 'store-credit' ? 'carry-over-credit' : 'refund',
  });

  return {
    ...payload,
    settlement,
    receiptAction: settlement.carryOverCredit > 0 ? 'credit-note' : 'equivalent-receipt',
  };
}
