'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useBarcodeScanner } from '@/hooks/use-barcode-scanner';
import { useToast } from '@/hooks/use-toast';
import { usePosApi } from '@/hooks/use-pos-api';
import { salesRepository } from '@/features/sales/infrastructure';
import { createPosController } from '@/features/sales/ui/pos/pos-controller';
import { buildSaleDraftFromPosState } from '@/features/sales/ui/pos/pos-drafts';
import type {
  AnularVentaDto,
  MedioPagoVenta,
  Venta,
} from '../../sales/ui/pos/pos-sales-contract';
import {
  buildAnularVentaRequest,
  addProductToCartItems,
  canSubmitCheckout,
  getProductSelectionState,
  isProductSelectable,
  normalizeProductData,
  POS_TEMPORARY_DEFAULT_CAJA_ID,
  type PosProductLike,
} from './use-pos-state.utils';
import { buildSearchErrorMessages, shouldClearSearch } from './use-pos-state.search';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface CartItem {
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

export interface Ticket {
  id: string;
  label: string;
}

export type CheckoutStatus = 'idle' | 'payment' | 'confirming' | 'success' | 'error';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const INITIAL_TICKET: Ticket = { id: 'ticket-1', label: 'Ticket 1' };

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function usePosState() {
  const posApi = usePosApi();
  const posController = createPosController({ salesRepository, cajaId: POS_TEMPORARY_DEFAULT_CAJA_ID });
  const { toast } = useToast();

  /* -------- Cart state -------- */
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([INITIAL_TICKET]);
  const [activeTicketId, setActiveTicketId] = useState<string>(INITIAL_TICKET.id);

  /* -------- Search state -------- */
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PosProductLike[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string[]>([]);

  /* -------- Checkout state -------- */
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatus>('idle');
  const [mediosPago, setMediosPago] = useState<MedioPagoVenta[]>([]);
  const [totalToCharge, setTotalToCharge] = useState(0);
  const [lastSale, setLastSale] = useState<Venta | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  /* -------- Precio manual state -------- */
  const [precioManualDialogOpen, setPrecioManualDialogOpen] = useState(false);
  const [currentProductForPrecioManual, setCurrentProductForPrecioManual] =
    useState<PosProductLike | null>(null);
  const [precioManualValue, setPrecioManualValue] = useState('');
  const [precioManualError, setPrecioManualError] = useState<string | null>(null);

  /* ---------------------------------------------------------------- */
  /*  Derived state (memoized)                                         */
  /* ---------------------------------------------------------------- */

  const ticketItems = useMemo(
    () => cart.filter((item) => item.ticketId === activeTicketId),
    [cart, activeTicketId]
  );

  const subtotal = useMemo(
    () => ticketItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [ticketItems]
  );

  const totalDiscounts = useMemo(
    () => ticketItems.reduce((acc, item) => acc + (item.discount ?? 0) * item.quantity, 0),
    [ticketItems]
  );

  const taxes = useMemo(
    () => ticketItems.reduce(
      (acc, item) => acc + item.unitPrice * item.taxRate * item.quantity,
      0
    ),
    [ticketItems]
  );

  const total = useMemo(
    () => subtotal - totalDiscounts + taxes,
    [subtotal, totalDiscounts, taxes]
  );

  const canSubmit = useMemo(
    () =>
      canSubmitCheckout({
        items: ticketItems.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          requierePrecioManual: item.requierePrecioManual,
          precioManual: item.precioManual,
        })),
        total: totalToCharge,
        mediosPago,
      }),
    [ticketItems, totalToCharge, mediosPago]
  );

  const settlementState = useMemo(
    () =>
      posController.getSettlementPreview({
        totalToCharge,
        paymentAllocations: mediosPago.map((medio) => ({
          method: medio.medio_pago,
          amount: medio.monto,
        })),
      }),
    [mediosPago, posController, totalToCharge]
  );

  /* ---------------------------------------------------------------- */
  /*  Debounced search (300ms)                                        */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (shouldClearSearch(searchQuery)) {
      setSearchResults([]);
      setSearchError([]);
      return;
    }

    const id = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await posApi.searchProducts(searchQuery);
        setSearchResults(results);
        setSearchError(buildSearchErrorMessages(posApi.searchErrorDetails ?? []));
      } catch {
        setSearchResults([]);
        setSearchError([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(id);
    // posApi is stable (useCallback inside), safe to include
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  /* ---------------------------------------------------------------- */
  /*  Barcode scanner integration                                      */
  /* ---------------------------------------------------------------- */

  const handleBarcodeScan = useCallback(
    async (barcode: string) => {
      try {
        const product = await posApi.findByBarcode(barcode);
        if (product) {
          const normalized = normalizeProductData(product);

          if (!normalized.activo) {
            toast({
              title: 'Producto inactivo',
              description: `${normalized.name} no está disponible para la venta.`,
            });
            return;
          }

          if (!isProductSelectable(normalized)) {
            toast({
              title: 'Sin stock',
              description: `${normalized.name} no tiene stock disponible.`,
            });
            return;
          }

          selectProductForCart(product);
        } else {
          toast({
            title: 'Producto no encontrado',
            description: `No se encontró un producto con el código ${barcode}.`,
          });
        }
      } catch {
        toast({
          title: 'Error al escanear',
          description: 'Ocurrió un error al buscar el producto. Intente nuevamente.',
        });
      }
    },
    // addToCart is defined below; stable through useCallback + active ticket dependency
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posApi, toast]
  );

  useBarcodeScanner(handleBarcodeScan);

  /* ---------------------------------------------------------------- */
  /*  Cart actions                                                     */
  /* ---------------------------------------------------------------- */

  const addToCart = useCallback(
    (product: PosProductLike, precioManual?: number) => {
      const normalized = normalizeProductData(product);

      if (normalized.requierePrecioManual && precioManual === undefined) {
        setCurrentProductForPrecioManual(product);
        setPrecioManualValue('');
        setPrecioManualError(null);
        setPrecioManualDialogOpen(true);
        return;
      }

      setCart((prev) => addProductToCartItems({
        cart: prev,
        activeTicketId,
        product,
        precioManual,
      }));
    },
    [activeTicketId]
  );

  const selectProductForCart = useCallback(
    (product: PosProductLike) => {
      const normalized = normalizeProductData(product);
      const selection = getProductSelectionState(product);

      if (!selection.selectable) {
        toast({
          title: normalized.activo ? 'Sin stock' : 'Producto inactivo',
          description: normalized.activo
            ? `${normalized.name} no tiene stock disponible.`
            : `${normalized.name} no está disponible para la venta.`,
        });
        return;
      }

      if (selection.intent === 'request-manual-price') {
        setCurrentProductForPrecioManual(product);
        setPrecioManualValue('');
        setPrecioManualError(null);
        setPrecioManualDialogOpen(true);
        return;
      }

      addToCart(product);
      setSearchQuery('');
      setSearchResults([]);
    },
    [addToCart, toast]
  );

  const updateQuantity = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === cartItemId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  }, []);

  const submitPrecioManual = useCallback(() => {
    if (!currentProductForPrecioManual) return;

    const parsed = Number.parseFloat(precioManualValue);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 999999.99) {
      setPrecioManualError('El precio manual debe estar entre 0.01 y 999999.99');
      return;
    }

    addToCart(currentProductForPrecioManual, parsed);
    setCurrentProductForPrecioManual(null);
    setPrecioManualDialogOpen(false);
    setPrecioManualValue('');
    setPrecioManualError(null);
    setSearchQuery('');
    setSearchResults([]);
  }, [addToCart, currentProductForPrecioManual, precioManualValue]);

  const cancelPrecioManual = useCallback(() => {
    setCurrentProductForPrecioManual(null);
    setPrecioManualDialogOpen(false);
    setPrecioManualValue('');
    setPrecioManualError(null);
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Ticket actions                                                   */
  /* ---------------------------------------------------------------- */

  const addTicket = useCallback(() => {
    const newId = `ticket-${Date.now()}`;
    const newLabel = `Ticket ${tickets.length + 1}`;
    setTickets((prev) => [...prev, { id: newId, label: newLabel }]);
    setActiveTicketId(newId);
  }, [tickets.length]);

  const moveItemToTicket = useCallback((itemId: string, targetTicketId: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, ticketId: targetTicketId } : item
      )
    );
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Checkout actions                                                 */
  /* ---------------------------------------------------------------- */

  const openPaymentDialog = useCallback((amountToCharge?: number) => {
    if (ticketItems.length === 0) return;

    setTotalToCharge(amountToCharge ?? total);
    setCheckoutError(null);
    setCheckoutStatus('payment');
  }, [ticketItems.length, total]);

  const closePaymentDialog = useCallback(() => {
    setCheckoutStatus('idle');
    setCheckoutError(null);
    setTotalToCharge(0);
  }, []);

  const resetCart = useCallback(() => {
    setCart([]);
    setTickets([INITIAL_TICKET]);
    setActiveTicketId(INITIAL_TICKET.id);
    setMediosPago([]);
    setCheckoutStatus('idle');
    setLastSale(null);
    setCheckoutError(null);
    setTotalToCharge(0);
    setSearchQuery('');
    setSearchResults([]);
    setPrecioManualDialogOpen(false);
    setCurrentProductForPrecioManual(null);
    setPrecioManualValue('');
    setPrecioManualError(null);
  }, []);

  const confirmCheckout = useCallback(async () => {
    if (!canSubmit) {
      setCheckoutError('Verificá precio manual y medios de pago antes de confirmar.');
      return;
    }

    setCheckoutStatus('confirming');
    setCheckoutError(null);

    try {
      const saleDraft = buildSaleDraftFromPosState({ cart, tickets });
      const venta = await posController.confirmCheckout({
        lines: saleDraft.lines,
        tickets: saleDraft.tickets,
        totalToCharge,
        paymentAllocations: mediosPago.map((medio) => ({
          method: medio.medio_pago,
          amount: medio.monto,
        })),
      });
      setLastSale(venta);
      setCheckoutStatus('success');
      toast({
        title: 'Venta completada',
        description: `Ticket: ${venta.numero_ticket}`,
      });
      resetCart();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al procesar la venta';
      setCheckoutError(msg);
      setCheckoutStatus('error');
      toast({
        title: 'Error',
        description: msg,
        variant: 'destructive',
      });
    }
  }, [canSubmit, cart, mediosPago, posController, resetCart, tickets, toast, totalToCharge]);

  const cancelLastSale = useCallback(async (motivoAnulacion: string) => {
    if (!lastSale) {
      setCheckoutError('No hay venta previa para anular.');
      return;
    }

    const request: AnularVentaDto = buildAnularVentaRequest(motivoAnulacion);

    try {
      await posController.cancelSale(lastSale.id, request);
      setLastSale(null);
      toast({
        title: 'Venta anulada',
        description: 'La anulación se procesó correctamente.',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al anular la venta';
      setCheckoutError(msg);
      toast({
        title: 'Error',
        description: msg,
        variant: 'destructive',
      });
    }
  }, [lastSale, posController, toast]);

  /* ---------------------------------------------------------------- */
  /*  Return                                                           */
  /* ---------------------------------------------------------------- */

  return {
    // Cart
    cart,
    tickets,
    activeTicketId,

    // Search
    searchQuery,
    searchResults,
    searchError,
    isSearching,

    // Checkout
    checkoutStatus,
    lastSale,
    checkoutError,

    // Derived
    ticketItems,
    subtotal,
    totalDiscounts,
    taxes,
     total,
     canSubmit,
     settlementState,

     // Payments / precio manual
     mediosPago,
     totalToCharge,
     precioManualDialogOpen,
    currentProductForPrecioManual,
    precioManualValue,
    precioManualError,

    // Actions
    setSearchQuery,
    addToCart,
    selectProductForCart,
    updateQuantity,
    removeItem,
    setActiveTicketId,
    addTicket,
    moveItemToTicket,
    setMediosPago,
    setPrecioManualValue,
    submitPrecioManual,
    cancelPrecioManual,
    openPaymentDialog,
    closePaymentDialog,
    confirmCheckout,
    cancelLastSale,
    resetCart,
  };
}
