export interface PaymentAllocation {
  method: string;
  amount: number;
}

export interface CheckoutDraft {
  totalToCharge: number;
  paymentAllocations: PaymentAllocation[];
}
