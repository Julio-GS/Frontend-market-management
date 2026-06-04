import type { Producto } from '@/lib/api/productos-api';

export interface ProductPickerItem {
  id: string;
  codigo: string;
  codigo_barras: string | null;
  detalle: string;
  precio_venta: number;
  stock: number;
  stock_minimo: number;
  activo: boolean;
}

const isCanonicalProducto = (product: unknown): product is Producto & { stock: number } => {
  if (!product || typeof product !== 'object') {
    return false;
  }

  const candidate = product as Partial<Producto>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.codigo === 'string' &&
    (typeof candidate.codigo_barras === 'string' || candidate.codigo_barras === null) &&
    typeof candidate.detalle === 'string' &&
    typeof candidate.precio_venta === 'number' &&
    typeof candidate.stock === 'number' &&
    typeof candidate.stock_minimo === 'number' &&
    typeof candidate.activo === 'boolean'
  );
};

export const mapPickerProductsFromCanonical = (products: unknown[]): ProductPickerItem[] => {
  return products.flatMap((product) => {
    if (!isCanonicalProducto(product)) {
      return [];
    }

    return {
      id: product.id,
      codigo: product.codigo ?? '',
      codigo_barras: product.codigo_barras,
      detalle: product.detalle,
      precio_venta: product.precio_venta,
      stock: product.stock,
      stock_minimo: product.stock_minimo,
      activo: product.activo,
    };
  });
};
