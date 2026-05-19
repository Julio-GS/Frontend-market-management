export interface PosLegacyRuleAuditEntry {
  source: string;
  currentRule: string;
  extractionTarget: string;
}

export const POS_LEGACY_RULES_AUDIT: Record<string, PosLegacyRuleAuditEntry[]> = {
  pricing: [
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'precio manual permitido solo entre 0.01 y 999999.99',
      extractionTarget: 'sales/domain/value-objects/ManualPrice.ts',
    },
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'total = subtotal - descuentos + impuestos por ticket activo',
      extractionTarget: 'sales/domain/services/calculateSettlement.ts',
    },
  ],
  checkout: [
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'canSubmitCheckout valida items, precio manual y total contra medios de pago',
      extractionTarget: 'sales/use-cases/createSale.ts',
    },
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'confirmCheckout construye CreateVentaDto y resetea draft en success',
      extractionTarget: 'sales/use-cases/createSale.ts + sales/ui/pos/controller',
    },
  ],
  payments: [
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'totalToCharge puede diferir del total de carrito al abrir pago',
      extractionTarget: 'sales/domain/entities/CheckoutDraft.ts',
    },
    {
      source: 'src/features/pos/hooks/use-pos-state.utils.ts',
      currentRule: 'normalización de medio de pago para contrato API',
      extractionTarget: 'sales/domain/value-objects/PaymentMethod.ts',
    },
  ],
  tickets: [
    {
      source: 'src/features/pos/hooks/use-pos-state.ts',
      currentRule: 'open/split tickets son estado transitorio editable (addTicket, moveItemToTicket)',
      extractionTarget: 'sales/domain/entities/SaleDraft.ts',
    },
  ],
  apiBoundaries: [
    {
      source: 'hooks/use-pos-api.ts',
      currentRule: 'searchProducts devuelve [] en error para no romper UX de búsqueda',
      extractionTarget: 'sales/infrastructure/product-catalog-repository.ts',
    },
    {
      source: 'hooks/use-pos-api.ts',
      currentRule: 'createVenta/cancelVenta propagan error para decisiones de checkout/anulación',
      extractionTarget: 'sales/infrastructure/sales-repository.ts',
    },
  ],
};
