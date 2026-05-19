import { MEDIOS_PAGO, type MedioPago, type MedioPagoVenta } from '../../../../lib/api/ventas-api';

export function buildSinglePaymentSelection(medio_pago: MedioPago, total: number): MedioPagoVenta[] {
  return [{ medio_pago, monto: total }];
}

export function calculateSplitTotals(total: number, splitPayments: MedioPagoVenta[]) {
  const totalPaid = splitPayments.reduce((sum, p) => sum + p.monto, 0);
  return {
    totalPaid,
    remaining: total - totalPaid,
  };
}

export function canAppendSplitPayment(
  splitPayments: MedioPagoVenta[],
  amount: number,
  total: number
): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (splitPayments.length >= 3) return false;

  const { remaining } = calculateSplitTotals(total, splitPayments);
  return amount <= remaining;
}

export { MEDIOS_PAGO, type MedioPago };
export type { MedioPagoVenta };
