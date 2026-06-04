'use client';

import { useState, useCallback } from 'react';
import { productosApi, ventasApi } from '../src/lib/api/client-foundation';
import { ApiError } from '../src/lib/api/api-error';
import type { Producto } from '../src/lib/api/productos-api';
import type {
  AnularVentaDto,
  CreateVentaDto,
  Venta,
} from '../src/lib/api/ventas-api';

/**
 * POS API Hook
 *
 * Provides all API calls needed for the Point of Sale screen:
 * - Product search by name/SKU/barcode
 * - Barcode lookup
 * - Sale creation
 * - Sale cancellation
 *
 * isLoading and error are shared across all methods.
 * Methods that are "safe" (search, barcode) return empty/null on error.
 * Methods that mutate state (createSale, cancelSale) throw so the caller can handle.
 */
export function usePosApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchErrorDetails, setSearchErrorDetails] = useState<string[]>([]);

  /**
   * Search products by query string (name, SKU or barcode).
   * Returns an empty array on error — does NOT throw.
   */
  const searchProducts = useCallback(async (query: string): Promise<Producto[]> => {
    setIsLoading(true);
    setError(null);
    setSearchErrorDetails([]);
    try {
      const response = await productosApi.findAll({ search: query, isActive: true, page: 1, limit: 10 });
      return response.items;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al buscar productos';
      if (err instanceof ApiError) {
        setSearchErrorDetails(err.messages);
      }
      setError(msg);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Find a product by its barcode.
   * Returns null on 404 — throws on other errors.
   */
  const findByBarcode = useCallback(async (barcode: string): Promise<Producto | null> => {
    setIsLoading(true);
    setError(null);
    try {
      // ProductsService.getByBarcode already handles 404 → null
      return await productosApi.findByBarcode(barcode);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al buscar por codigo de barras';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Create a venta using refactored spanish DTO.
   * THROWS on error — caller handles UX feedback.
   */
  const createVenta = useCallback(async (dto: CreateVentaDto): Promise<Venta> => {
    setIsLoading(true);
    setError(null);
    try {
       return await ventasApi.create(dto);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al procesar la venta';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const cancelVenta = useCallback(async (saleId: string, dto: AnularVentaDto): Promise<Venta> => {
    setIsLoading(true);
    setError(null);
    try {
      return await ventasApi.anular(saleId as string, dto);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cancelar la venta';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    searchErrorDetails,
    searchProducts,
    findByBarcode,
    createVenta,
    cancelVenta,
  };
}
