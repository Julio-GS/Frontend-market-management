import type { AnularVentaDto, Venta } from '@/lib/api/ventas-api';
import { calculateSettlement, createSale } from '../../use-cases';
import type { SalesRepository } from '../../infrastructure/sales-repository';

interface CheckoutLineInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  requiresManualPrice: boolean;
  manualPrice?: number;
}

interface PaymentAllocationInput {
  method: string;
  amount: number;
}

interface ConfirmCheckoutInput {
  lines: CheckoutLineInput[];
  tickets?: Array<{ id: string; label: string }>;
  totalToCharge: number;
  paymentAllocations: PaymentAllocationInput[];
}

interface SettlementPreviewInput {
  totalToCharge: number;
  paymentAllocations: PaymentAllocationInput[];
}

export function createPosController({
  salesRepository,
  cajaId,
}: {
  salesRepository: SalesRepository;
  cajaId: string;
}) {
  return {
    confirmCheckout(input: ConfirmCheckoutInput): Promise<Venta> {
      const payload = createSale({
        cajaId,
        saleDraft: { lines: input.lines, tickets: input.tickets },
        checkoutDraft: {
          totalToCharge: input.totalToCharge,
          paymentAllocations: input.paymentAllocations,
        },
      });

      return salesRepository.createSale(payload);
    },

    cancelSale(saleId: string, payload: AnularVentaDto): Promise<Venta> {
      return salesRepository.cancelSale(saleId, payload);
    },

    getSettlementPreview({ totalToCharge, paymentAllocations }: SettlementPreviewInput) {
      const prefersCarryOverCredit = paymentAllocations.some((payment) => payment.method === 'saldo-favor');
      return calculateSettlement({
        cartTotal: totalToCharge,
        paymentAllocations,
        overpaymentDestination: prefersCarryOverCredit ? 'carry-over-credit' : 'refund',
      });
    },
  };
}
