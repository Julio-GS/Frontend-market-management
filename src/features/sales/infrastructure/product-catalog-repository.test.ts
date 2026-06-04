import { describe, expect, it, vi } from 'vitest';
import type { Producto } from '@/lib/api/productos-api';
import { createProductCatalogRepository } from './product-catalog-repository';

describe('createProductCatalogRepository', () => {
  it('searches active products with POS defaults', async () => {
    const items: Producto[] = [
      {
        id: 'p-1',
        codigo: 'SKU-1',
        codigo_barras: '7791',
        detalle: 'Producto 1',
        precio_venta: 1000,
        stock: 10,
        stock_minimo: 1,
        activo: true,
      },
    ];
    const findAll = vi.fn(async () => ({ items }));
    const findByBarcode = vi.fn();
    const repository = createProductCatalogRepository({ productosApi: { findAll, findByBarcode } });

    await expect(repository.searchProducts('mate')).resolves.toEqual(items);
    expect(findAll).toHaveBeenCalledWith({
      search: 'mate',
      isActive: true,
      page: 1,
      limit: 10,
    });
  });

  it('delegates barcode lookup to productosApi.findByBarcode', async () => {
    const product: Producto = {
      id: 'p-2',
      codigo: 'SKU-2',
      codigo_barras: '7792',
      detalle: 'Producto 2',
      precio_venta: 1200,
      stock: 8,
      stock_minimo: 1,
      activo: true,
    };
    const findAll = vi.fn();
    const findByBarcode = vi.fn(async () => product);
    const repository = createProductCatalogRepository({ productosApi: { findAll, findByBarcode } });

    await expect(repository.findByBarcode('7792')).resolves.toEqual(product);
    expect(findByBarcode).toHaveBeenCalledWith('7792');
  });
});
