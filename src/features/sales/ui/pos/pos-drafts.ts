interface PosCartItem {
  id: string;
  quantity: number;
  unitPrice: number;
  requierePrecioManual: boolean;
  precioManual?: number;
}

interface PosTicket {
  id: string;
  label: string;
}

export interface PosSaleDraft {
  lines: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    requiresManualPrice: boolean;
    manualPrice?: number;
  }>;
  tickets: PosTicket[];
}

export function buildSaleDraftFromPosState({
  cart,
  tickets,
}: {
  cart: PosCartItem[];
  tickets: PosTicket[];
}): PosSaleDraft {
  return {
    lines: cart.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      requiresManualPrice: item.requierePrecioManual,
      manualPrice: item.precioManual,
    })),
    tickets,
  };
}
