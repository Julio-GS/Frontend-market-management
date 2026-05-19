export interface CancelSaleInput {
  saleId: string;
  reason: string;
}

export function cancelSale(input: CancelSaleInput): CancelSaleInput {
  return input;
}
