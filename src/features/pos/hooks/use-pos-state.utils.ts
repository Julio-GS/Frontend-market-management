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
  esCodigoEspecial: boolean;
  categoria: string | null;
  stock?: number;
  manejaStock: boolean;
  activo: boolean;
}

export interface CartItemForVentaDto {
  id: string;
  quantity: number;
  unitPrice: number;
  requierePrecioManual: boolean;
  precioManual?: number;
}

export interface PosCartItemDraft {
  id: string;
  name: string;
  barcode: string | null;
  unitPrice: number;
  taxRate: number;
  quantity: number;
  ticketId: string;
  discount?: number;
  precioManual?: number;
  requierePrecioManual: boolean;
  categoria: string | null;
}

interface AddProductToCartItemsInput<TCartItem extends PosCartItemDraft> {
  cart: TCartItem[];
  activeTicketId: string;
  product: PosProductLike;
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

export const POS_TEMPORARY_DEFAULT_CAJA_ID = '798db609-ef72-482a-9fa7-ca7c5693cb87';

interface CanSubmitCheckoutInput {
  items: CartItemForVentaDto[];
  total: number;
  mediosPago: MedioPagoVenta[];
}

interface GetNextHighlightedIndexInput {
  currentIndex: number;
  key: 'ArrowDown' | 'ArrowUp';
  resultCount: number;
}

export type ProductSelectionIntent = 'add-directly' | 'request-manual-price';

export interface ProductSelectionState {
  selectable: boolean;
  intent: ProductSelectionIntent;
}

export interface SearchResultViewModel {
  id: string;
  name: string;
  secondaryLabel: string;
  matchLabel: 'Código' | 'Nombre';
  priceLabel: string;
  requiresManualPrice: boolean;
  selectable: boolean;
}

function resolveProductCategory(product: PosProductLike): string | null {
  if (typeof product.categoria === 'string') return product.categoria;
  if (product.categoria && typeof product.categoria === 'object') {
    return product.categoria.codigo ?? product.categoria.nombre ?? null;
  }

  return product.categoria_id ?? null;
}

export function normalizeProductData(product: PosProductLike): NormalizedProductData {
  const categoria = resolveProductCategory(product);
  const esCodigoEspecial = product.es_codigo_especial === true;
  const requierePrecioManual =
    product.requiere_precio_manual === true ||
    esCodigoEspecial ||
    requiresPrecioManual(categoria);

  return {
    id: product.id,
    name: product.detalle,
    barcode: product.codigo_barras ?? product.codigo ?? null,
    unitPrice: product.precio_venta,
    taxRate: 0,
    requierePrecioManual,
    esCodigoEspecial,
    categoria,
    stock: product.stock,
    manejaStock: product.maneja_stock !== false,
    activo: product.activo,
  };
}

export function isProductSelectable(product: NormalizedProductData): boolean {
  if (!product.activo) return false;
  if (!product.manejaStock) return true;
  if (product.stock === undefined) return true;

  return product.stock > 0;
}

export function getProductSelectionIntent(product: PosProductLike): ProductSelectionIntent {
  return normalizeProductData(product).requierePrecioManual
    ? 'request-manual-price'
    : 'add-directly';
}

export function getProductSelectionState(product: PosProductLike): ProductSelectionState {
  const normalized = normalizeProductData(product);

  return {
    selectable: isProductSelectable(normalized),
    intent: normalized.requierePrecioManual ? 'request-manual-price' : 'add-directly',
  };
}

export function addProductToCartItems<TCartItem extends PosCartItemDraft>({
  cart,
  activeTicketId,
  product,
  precioManual,
}: AddProductToCartItemsInput<TCartItem>): TCartItem[] {
  const normalized = normalizeProductData(product);
  const existing = cart.find(
    (item) => item.id === normalized.id && item.ticketId === activeTicketId
  );

  if (existing) {
    return cart.map((item) =>
      item.id === normalized.id && item.ticketId === activeTicketId
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
  }

  return [
    ...cart,
    {
      id: normalized.id,
      name: normalized.name,
      barcode: normalized.barcode,
      unitPrice: precioManual ?? normalized.unitPrice,
      taxRate: normalized.taxRate,
      quantity: 1,
      ticketId: activeTicketId,
      discount: 0,
      precioManual,
      requierePrecioManual: normalized.requierePrecioManual,
      categoria: normalized.categoria,
    } as TCartItem,
  ];
}

export function buildSearchResultViewModel(
  product: PosProductLike,
  query: string
): SearchResultViewModel {
  const normalized = normalizeProductData(product);
  const selection = getProductSelectionState(product);

  return {
    id: normalized.id,
    name: normalized.name,
    secondaryLabel: getProductSecondaryLabel(product),
    matchLabel: getProductMatchLabel(product, query),
    priceLabel: normalized.requierePrecioManual ? 'Precio manual' : new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(normalized.unitPrice),
    requiresManualPrice: selection.intent === 'request-manual-price',
    selectable: selection.selectable,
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

  const hasInvalidItemPrice = items.some((item) => {
    const effectivePrice = item.precioManual ?? item.unitPrice;
    return !Number.isFinite(effectivePrice) || effectivePrice <= 0;
  });

  if (hasInvalidItemPrice) return false;

  const hasMissingManualPrice = items.some(
    (item) => item.requierePrecioManual && !item.precioManual
  );

  if (hasMissingManualPrice) return false;

  const totalPagado = mediosPago.reduce((sum, medio) => sum + medio.monto, 0);
  return Math.abs(totalPagado - total) < 0.01;
}

export function getNextHighlightedIndex({ currentIndex, key, resultCount }: GetNextHighlightedIndexInput): number {
  if (resultCount <= 0) {
    return -1;
  }

  if (key === 'ArrowDown') {
    return (currentIndex + 1 + resultCount) % resultCount;
  }

  if (currentIndex < 0) {
    return resultCount - 1;
  }

  return (currentIndex - 1 + resultCount) % resultCount;
}

export function getProductSecondaryLabel(product: Pick<Producto, 'codigo' | 'codigo_barras'>): string {
  return product.codigo_barras ?? product.codigo ?? 'Sin código';
}

export function getProductMatchLabel(
  product: Pick<Producto, 'codigo' | 'codigo_barras' | 'detalle'>,
  query: string
): 'Código' | 'Nombre' {
  const normalizedQuery = query.trim().toLowerCase();
  const byCode = [product.codigo, product.codigo_barras]
    .filter((value): value is string => typeof value === 'string')
    .some((value) => value.toLowerCase().includes(normalizedQuery));

  if (byCode) {
    return 'Código';
  }

  return 'Nombre';
}
