export interface RefundMethodAllocation {
  method: string;
  amount: number;
}

export interface ReturnableSaleLine {
  lineId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discountTotal: number;
  taxTotal: number;
}

export interface ReturnableSale {
  id: string;
  lines: ReturnableSaleLine[];
}

export interface SelectedReturnLine {
  lineId: string;
  quantity: number;
}

export interface ReturnLineBreakdown {
  lineId: string;
  quantityReturned: number;
  subtotal: number;
  proratedDiscount: number;
  proratedTax: number;
  lineTotal: number;
}

export interface Return {
  sale: ReturnableSale;
  mode: 'full' | 'partial';
  selectedLines?: SelectedReturnLine[];
  refundMethods: RefundMethodAllocation[];
}

export interface ReturnResult {
  saleId: string;
  type: 'full' | 'partial';
  lines: ReturnLineBreakdown[];
  refundTotal: number;
  cashImpact: number;
}
