import type {
  AnularVentaDto,
  CreateVentaDto,
  MedioPagoVenta,
} from '../../sales/ui/pos/pos-sales-contract';
import type { Producto } from '../../../lib/api/productos-api';
import { requiresPrecioManual } from '../components/checkout/precio-manual-input.utils';

export type PosProductLike = Producto;

export interface NormalizedProductData {
  id: string;
  name: string;
  barcode: string | null;
  unitPrice: number;
  taxRate: number;
  requierePrecioManual: boolean;
  categoria: string | null;
  stock: number;
  activo: boolean;
}

export interface CartItemForVentaDto {
  id: string;
  quantity: number;
  unitPrice: number;
  requierePrecioManual: boolean;
  precioManual?: number;
}

interface BuildCreateVentaDtoInput {
  cajaId: string;
  items: CartItemForVentaDto[];
  totalDiscounts: number;
  mediosPago: MedioPagoVenta[];
  transaccionId?: string;
}

export type CreateVentaRequest = CreateVentaDto;
export type AnularVentaRequest = AnularVentaDto;

interface CanSubmitCheckoutInput {
  items: CartItemForVentaDto[];
  total: number;
  mediosPago: MedioPagoVenta[];
}

export function normalizeProductData(product: PosProductLike): NormalizedProductData {
  const categoria = null;

  return {
    id: product.id,
    name: product.detalle,
    barcode: product.codigo_barras ?? product.codigo ?? null,
    unitPrice: product.precio_venta,
    taxRate: 0,
    requierePrecioManual: requiresPrecioManual(categoria),
    categoria,
    stock: product.stock,
    activo: product.activo,
  };
}

export function buildCreateVentaRequestFromCart({
  cajaId,
  items,
  totalDiscounts,
  mediosPago,
  transaccionId,
}: BuildCreateVentaDtoInput): CreateVentaRequest {
  const mappedItems = items.map((item) => ({
    producto_id: item.id,
    cantidad: item.quantity,
    precio_unitario: item.precioManual ?? item.unitPrice,
    precio_manual: item.precioManual,
  }));

  const dto: CreateVentaRequest = {
    caja_id: cajaId,
    transaccion_id: transaccionId,
    items: mappedItems,
    medios_pago: mediosPago,
    observaciones: `Descuento total aplicado: ${totalDiscounts}`,
  };

  return dto;
}

/** @deprecated Use buildCreateVentaRequestFromCart */
export const buildCreateVentaDtoFromCart = buildCreateVentaRequestFromCart;

export function buildAnularVentaRequest(motivo: string): AnularVentaRequest {
  return { motivo_anulacion: motivo };
}

export function canSubmitCheckout({
  items,
  total,
  mediosPago,
}: CanSubmitCheckoutInput): boolean {
  if (items.length === 0 || mediosPago.length === 0) return false;

  const hasMissingManualPrice = items.some(
    (item) => item.requierePrecioManual && !item.precioManual
  );

  if (hasMissingManualPrice) return false;

  const totalPagado = mediosPago.reduce((sum, medio) => sum + medio.monto, 0);
  return Math.abs(totalPagado - total) < 0.01;
}
