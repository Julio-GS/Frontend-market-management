'use client';

import { useCallback } from 'react';
import {
  inventarioApi,
} from '@/lib/api/client-foundation';
import type {
  BulkMovementDto,
  CreateMovementDto,
  InventoryMovement,
} from '@/lib/api/inventario-api';

// Export the types for use in components
export type CreateInventoryMovementRequest = CreateMovementDto;
export type { InventoryMovement };

/**
 * Inventory API Hook
 * 
 * Unified hook for both web and Electron environments.
 * Uses the centralized API client which automatically handles environment detection.
 */
export function useInventoryAPI() {
  const createMovement = useCallback(async (
    params: CreateInventoryMovementRequest
  ): Promise<void> => {
    await inventarioApi.createMovement(params);
  }, []);

  const getMovements = useCallback(
    async (
      productId: string, 
      type?: 'ENTRY' | 'EXIT' | 'ADJUSTMENT', 
      limit = 50
    ): Promise<InventoryMovement[]> => {
      return await inventarioApi.getMovements(productId, type, limit);
    },
    []
  );

  const getLowStockProducts = useCallback(
    async (threshold?: number) => {
      return await inventarioApi.getLowStock(threshold);
    },
    []
  );

  const bulkMovement = useCallback(async (params: BulkMovementDto) => {
    return await inventarioApi.bulkMovement(params);
  }, []);

  return { 
    createMovement, 
    getMovements,
    getLowStockProducts,
    bulkMovement,
  };
}
