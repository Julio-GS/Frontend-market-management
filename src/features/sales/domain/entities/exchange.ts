import type { Settlement } from './settlement';

export interface Exchange {
  saleId: string;
  returnAmount: number;
  newItemsTotal: number;
  settlementPreference?: 'cash-refund' | 'store-credit';
}

export interface ExchangeResult extends Exchange {
  settlement: Settlement;
  receiptAction: 'equivalent-receipt' | 'credit-note';
}
