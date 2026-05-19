'use client';

import { useCallback } from 'react';
import { pricingApi } from '@/lib/api/client-foundation';
import type { PrecioCalculado } from '@/lib/api/pricing-api';

// Export the type alias for components
export type PriceCalculation = PrecioCalculado;

/**
 * Pricing API Hook
 * 
 * Unified hook for both web and Electron environments.
 * Uses the centralized API client which automatically handles environment detection.
 */
export function usePricingAPI() {
  const calculatePrice = useCallback(
    async (
      cost: number, 
      productId?: string, 
      categoryId?: string
    ): Promise<PriceCalculation> => {
      return await pricingApi.calculatePrice({ 
        cost, 
        productId, 
        categoryId 
      });
    },
    []
  );

  const updateGlobalMarkup = useCallback(
    async (markup: number): Promise<void> => {
      await pricingApi.updateGlobalMarkup({ markup });
    }, 
    []
  );

  const getPriceHistory = useCallback(
    async (productId: string, limit?: number) => {
      return await pricingApi.getPriceHistory(productId, limit);
    },
    []
  );

  return { 
    calculatePrice, 
    updateGlobalMarkup, 
    getPriceHistory,
  };
}
