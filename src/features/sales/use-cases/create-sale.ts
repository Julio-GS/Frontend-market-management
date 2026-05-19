import type { CreateVentaDto, MedioPago } from '@/lib/api/ventas-api';
import { calculateSettlement } from './calculate-settlement';

const MEDIOS_PAGO_VALIDOS: MedioPago[] = ['efectivo', 'debito', 'credito', 'transferencia', 'qr'];

function isMedioPago(value: string): value is MedioPago {
  return MEDIOS_PAGO_VALIDOS.includes(value as MedioPago);
}

interface SaleLineInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  requiresManualPrice: boolean;
  manualPrice?: number;
}

interface CreateSaleInput {
  cajaId: string;
  saleDraft: {
    lines: SaleLineInput[];
    tickets?: Array<{ id: string; label: string }>;
  };
  checkoutDraft: {
    totalToCharge: number;
    paymentAllocations: Array<{ method: string; amount: number }>;
  };
}

export function createSale({ cajaId, saleDraft, checkoutDraft }: CreateSaleInput): CreateVentaDto {
  if (saleDraft.lines.length === 0) {
    throw new Error('No se puede crear una venta sin items');
  }

  if ((saleDraft.tickets?.length ?? 0) > 1) {
    throw new Error('No se puede persistir una venta con tickets abiertos o divididos');
  }

  if (saleDraft.lines.some((line) => line.quantity <= 0)) {
    throw new Error('Todos los items deben tener cantidad mayor a cero');
  }

  if (checkoutDraft.paymentAllocations.some((payment) => payment.amount <= 0)) {
    throw new Error('Todos los medios de pago deben tener montos mayores a cero');
  }

  if (checkoutDraft.paymentAllocations.some((payment) => !isMedioPago(payment.method))) {
    throw new Error('Se recibió un medio de pago inválido');
  }

  const hasMissingManualPrice = saleDraft.lines.some(
    (line) => line.requiresManualPrice && !line.manualPrice
  );
  if (hasMissingManualPrice) {
    throw new Error('Falta precio manual para uno o más productos');
  }

  const settlement = calculateSettlement({
    cartTotal: checkoutDraft.totalToCharge,
    paymentAllocations: checkoutDraft.paymentAllocations,
  });

  if (settlement.amountDue !== 0 || settlement.refundDue !== 0) {
    throw new Error('La suma de medios de pago debe coincidir con el total a cobrar');
  }

  return {
    caja_id: cajaId,
    items: saleDraft.lines.map((line) => ({
      producto_id: line.productId,
      cantidad: line.quantity,
      precio_unitario: line.manualPrice ?? line.unitPrice,
      precio_manual: line.manualPrice,
    })),
    medios_pago: checkoutDraft.paymentAllocations.map((payment) => ({
      medio_pago: payment.method as MedioPago,
      monto: payment.amount,
    })),
  };
}
