import type { PaymentAllocation } from '../domain/entities/checkout-draft';
import type { Settlement } from '../domain/entities/settlement';

interface CalculateSettlementInput {
  cartTotal: number;
  paymentAllocations: PaymentAllocation[];
  overpaymentDestination?: 'refund' | 'carry-over-credit';
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateSettlement({
  cartTotal,
  paymentAllocations,
  overpaymentDestination = 'refund',
}: CalculateSettlementInput): Settlement {
  const paidAmount = paymentAllocations.reduce((sum, payment) => sum + payment.amount, 0);
  const delta = roundMoney(cartTotal - paidAmount);

  if (delta > 0) {
    return { amountDue: delta, refundDue: 0, carryOverCredit: 0 };
  }

  if (delta < 0) {
    const overpayment = Math.abs(delta);
    if (overpaymentDestination === 'carry-over-credit') {
      return { amountDue: 0, refundDue: 0, carryOverCredit: overpayment };
    }

    return { amountDue: 0, refundDue: overpayment, carryOverCredit: 0 };
  }

  return { amountDue: 0, refundDue: 0, carryOverCredit: 0 };
}
