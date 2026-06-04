import type { Producto } from '@/lib/api/productos-api';

export interface InventoryItemViewModel {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
  status: 'ok' | 'low' | 'critical';
}

export interface LowStockProductViewModel {
  id: string;
  name: string;
  currentStock: number;
  minStock: number;
  unit: string;
}

export function getInventoryStatus(stock: number, minStock: number): 'ok' | 'low' | 'critical' {
  if (stock <= minStock * 0.3) return 'critical';
  if (stock <= minStock) return 'low';
  return 'ok';
}

export function mapProductToInventoryItem(product: Producto): InventoryItemViewModel {
  const stock = product.stock ?? 0;

  return {
    id: product.id,
    name: product.detalle,
    sku: product.codigo || 'N/A',
    category: product.categoria_id || 'Sin Categoría',
    stock,
    minStock: product.stock_minimo,
    price: product.precio_venta,
    status: getInventoryStatus(stock, product.stock_minimo),
  };
}

export function mapLowStockProduct(product: Producto, unit = 'unidades'): LowStockProductViewModel {
  const stock = product.stock ?? 0;

  return {
    id: product.id,
    name: product.detalle,
    currentStock: stock,
    minStock: product.stock_minimo,
    unit,
  };
}

export function normalizeProductListResponse(response: { items: Producto[] }): Producto[] {
  return Array.isArray(response.items) ? response.items : [];
}
