import { productosApi } from '../../../lib/api/client-foundation';
import type { FindAllProductosResponse, Producto } from '../../../lib/api/productos-api';

interface ProductosApiContract {
  findAll(params: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<FindAllProductosResponse>;
  findByBarcode(barcode: string): Promise<Producto | null>;
}

export interface ProductCatalogRepository {
  searchProducts(query: string): Promise<Producto[]>;
  findByBarcode(barcode: string): Promise<Producto | null>;
}

export function createProductCatalogRepository({
  productosApi: sourceProductosApi,
}: {
  productosApi: ProductosApiContract;
}): ProductCatalogRepository {
  return {
    async searchProducts(query) {
      const trimmedQuery = query.trim();
      const result = await sourceProductosApi.findAll({
        search: trimmedQuery,
        isActive: true,
        page: 1,
        limit: 10,
      });
      return result.items;
    },
    findByBarcode(barcode) {
      return sourceProductosApi.findByBarcode(barcode);
    },
  };
}

export const productCatalogRepository = createProductCatalogRepository({
  productosApi,
});
