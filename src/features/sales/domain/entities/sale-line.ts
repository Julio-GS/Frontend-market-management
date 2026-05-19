import type { ManualPrice } from '../value-objects/manual-price';

export interface SaleLine {
  productId: string;
  quantity: number;
  unitPrice: number;
  requiresManualPrice: boolean;
  manualPrice?: ManualPrice;
}
