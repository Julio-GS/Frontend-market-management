export interface CreditNoteDraft {
  saleId: string;
  amount: number;
  reason: string;
}

export function issueCreditNote(payload: CreditNoteDraft): CreditNoteDraft {
  return payload;
}
