interface PricedLine {
  unitPrice: number;
  quantity: number;
  discount?: number;
}

export function calculateLineSubtotal(line: Pick<PricedLine, 'unitPrice' | 'quantity'>): number {
  return line.unitPrice * line.quantity;
}

export function calculateLineDiscount(line: Pick<PricedLine, 'discount' | 'quantity'>): number {
  if (!line.discount) {
    return 0;
  }

  return line.discount * line.quantity;
}

export function calculateDraftTotals(lines: PricedLine[]) {
  const subtotal = lines.reduce((acc, line) => acc + calculateLineSubtotal(line), 0);
  const discounts = lines.reduce((acc, line) => acc + calculateLineDiscount(line), 0);
  const taxable = subtotal - discounts;
  const taxes = taxable * 0.21;

  return {
    subtotal,
    discounts,
    taxable,
    taxes,
    total: taxable + taxes,
  };
}
