import { describe, expect, it } from 'vitest';
import { MEDIOS_PAGO, type MedioPagoVenta } from '../../sales/ui/pos/pos-sales-contract';
import {
  addProductToCartItems,
  buildSearchResultViewModel,
  getNextHighlightedIndex,
  getProductMatchLabel,
  getProductSecondaryLabel,
  getProductSelectionIntent,
  getProductSelectionState,
  buildAnularVentaRequest,
  buildCreateVentaRequestFromCart,
  canSubmitCheckout,
  normalizeProductData,
  type CartItemForVentaDto,
} from './use-pos-state.utils';

const BASE_ITEMS: CartItemForVentaDto[] = [
  {
    id: 'prod-1',
    quantity: 2,
    unitPrice: 100,
    requierePrecioManual: false,
    precioManual: undefined,
  },
];

describe('use-pos-state utils', () => {
  it('mapea carrito a CreateVentaRequest canónico de pago simple', () => {
    const medios: MedioPagoVenta[] = [{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 200 }];

    const dto = buildCreateVentaRequestFromCart({
      cajaId: '550e8400-e29b-41d4-a716-446655440000',
      items: BASE_ITEMS,
      totalDiscounts: 0,
      mediosPago: medios,
    });

    expect(dto.caja_id).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(dto.items).toEqual([
      {
        producto_id: 'prod-1',
        cantidad: 2,
        precio_manual: undefined,
      },
    ]);
    expect(dto.medios_pago).toEqual([{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 200 }]);
    expect(dto.observaciones).toContain('Descuento total aplicado: 0');
  });

  it('mapea carrito a CreateVentaRequest canónico de split payment', () => {
    const medios: MedioPagoVenta[] = [
      { medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 120 },
      { medio_pago: MEDIOS_PAGO.DEBITO, monto: 80 },
    ];

    const dto = buildCreateVentaRequestFromCart({
      cajaId: '550e8400-e29b-41d4-a716-446655440000',
      items: BASE_ITEMS,
      totalDiscounts: 0,
      mediosPago: medios,
    });

    expect(dto.medios_pago).toEqual(medios);
  });

  it('genera AnularVentaRequest canónico para comando explícito de anulación', () => {
    const request = buildAnularVentaRequest('Error de precio en ticket');

    expect(request).toEqual({ motivo_anulacion: 'Error de precio en ticket' });
  });

  it('canSubmitCheckout falla si falta precio manual en item requerido', () => {
    const medios: MedioPagoVenta[] = [{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 100 }];

    const result = canSubmitCheckout({
      items: [
        {
          id: 'prod-manual',
          quantity: 1,
          unitPrice: 100,
          requierePrecioManual: true,
          precioManual: undefined,
        },
      ],
      total: 100,
      mediosPago: medios,
    });

    expect(result).toBe(false);
  });

  it('canSubmitCheckout falla cuando split payments no suman total', () => {
    const medios: MedioPagoVenta[] = [
      { medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 60 },
      { medio_pago: MEDIOS_PAGO.DEBITO, monto: 20 },
    ];

    const result = canSubmitCheckout({
      items: BASE_ITEMS,
      total: 200,
      mediosPago: medios,
    });

    expect(result).toBe(false);
  });

  it('canSubmitCheckout falla si un item no manual tiene precio inválido', () => {
    const result = canSubmitCheckout({
      items: [
        {
          id: 'prod-free-invalid',
          quantity: 1,
          unitPrice: 0,
          requierePrecioManual: false,
        },
      ],
      total: 0,
      mediosPago: [{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 0 }],
    });

    expect(result).toBe(false);
  });

  it('canSubmitCheckout pasa cuando total y medios son válidos', () => {
    const medios: MedioPagoVenta[] = [
      { medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 60 },
      { medio_pago: MEDIOS_PAGO.DEBITO, monto: 140 },
    ];

    const result = canSubmitCheckout({
      items: BASE_ITEMS,
      total: 200,
      mediosPago: medios,
    });

    expect(result).toBe(true);
  });

  it('normaliza Producto backend en español', () => {
    const normalized = normalizeProductData({
      id: 'prod-es',
      codigo: 'F123',
      codigo_barras: '779000000001',
      detalle: 'Manzana',
      categoria_id: 'cat-1',
      precio_venta: 150,
      stock: 20,
      stock_minimo: 5,
      activo: true,
    });

    expect(normalized.name).toBe('Manzana');
    expect(normalized.unitPrice).toBe(150);
    expect(normalized.taxRate).toBe(0);
    expect(normalized.requierePrecioManual).toBe(false);
    expect(normalized.activo).toBe(true);
  });

  it('normaliza FIAMBRERÍA F como precio manual aunque categoria sea null', () => {
    const normalized = normalizeProductData({
      id: 'prod-fiambreria',
      codigo: 'F',
      codigo_barras: 'F',
      detalle: 'FIAMBRERÍA (precio manual)',
      categoria_id: null,
      precio_venta: 0,
      stock: 1,
      stock_minimo: 0,
      activo: true,
      es_codigo_especial: true,
      requiere_precio_manual: true,
    });

    expect(normalized).toMatchObject({
      id: 'prod-fiambreria',
      name: 'FIAMBRERÍA (precio manual)',
      barcode: 'F',
      unitPrice: 0,
      categoria: null,
      requierePrecioManual: true,
      esCodigoEspecial: true,
    });
  });

  it('usa categoria como fallback de precio manual si backend no envía flags', () => {
    const normalized = normalizeProductData({
      id: 'prod-verduleria',
      codigo: 'V',
      codigo_barras: null,
      detalle: 'VERDULERÍA',
      categoria_id: 'V',
      precio_venta: 0,
      stock: 1,
      stock_minimo: 0,
      activo: true,
    });

    expect(normalized.requierePrecioManual).toBe(true);
    expect(normalized.categoria).toBe('V');
  });

  it('construye view model selectable para resultado manual con precio cero', () => {
    const viewModel = buildSearchResultViewModel(
      {
        id: 'prod-fiambreria',
        codigo: 'F',
        codigo_barras: 'F',
        detalle: 'FIAMBRERÍA (precio manual)',
        categoria_id: null,
        precio_venta: 0,
        stock: 1,
        stock_minimo: 0,
        activo: true,
        es_codigo_especial: true,
        requiere_precio_manual: true,
      },
      'F'
    );

    expect(viewModel).toEqual({
      id: 'prod-fiambreria',
      name: 'FIAMBRERÍA (precio manual)',
      secondaryLabel: 'F',
      matchLabel: 'Código',
      priceLabel: 'Precio manual',
      requiresManualPrice: true,
      selectable: true,
    });
  });

  it('construye view model selectable para producto manual sin stock explícito', () => {
    const viewModel = buildSearchResultViewModel(
      {
        id: 'prod-fiambreria',
        codigo: 'F',
        codigo_barras: 'F',
        detalle: 'FIAMBRERÍA (precio manual)',
        categoria_id: null,
        precio_venta: 0,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
        es_codigo_especial: true,
        requiere_precio_manual: true,
      },
      'F'
    );

    expect(viewModel).toEqual({
      id: 'prod-fiambreria',
      name: 'FIAMBRERÍA (precio manual)',
      secondaryLabel: 'F',
      matchLabel: 'Código',
      priceLabel: 'Precio manual',
      requiresManualPrice: true,
      selectable: true,
    });
  });

  it('construye view model selectable para producto normal por código de barras sin stock explícito', () => {
    const viewModel = buildSearchResultViewModel(
      {
        id: 'prod-gaseosa',
        codigo: '779123',
        codigo_barras: '779123',
        detalle: 'Gaseosa Cola 2L',
        categoria_id: null,
        precio_venta: 2500,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
      },
      '779123'
    );

    expect(viewModel).toEqual({
      id: 'prod-gaseosa',
      name: 'Gaseosa Cola 2L',
      secondaryLabel: '779123',
      matchLabel: 'Código',
      priceLabel: '$ 2.500,00',
      requiresManualPrice: false,
      selectable: true,
    });
  });

  it('bloquea stock cero solo cuando el producto maneja stock', () => {
    expect(
      buildSearchResultViewModel(
        {
          id: 'prod-managed-empty',
          codigo: 'M0',
          codigo_barras: null,
          detalle: 'Producto sin stock',
          categoria_id: null,
          precio_venta: 100,
          stock: 0,
          stock_minimo: 0,
          maneja_stock: true,
          activo: true,
        },
        'M0'
      ).selectable
    ).toBe(false);

    expect(
      buildSearchResultViewModel(
        {
          id: 'prod-unmanaged-empty',
          codigo: 'U0',
          codigo_barras: null,
          detalle: 'Servicio sin stock',
          categoria_id: null,
          precio_venta: 100,
          stock: 0,
          stock_minimo: 0,
          maneja_stock: false,
          activo: true,
        },
        'U0'
      ).selectable
    ).toBe(true);
  });

  it('centraliza selección para bloquear stock cero gestionado antes de agregar al carrito', () => {
    expect(
      getProductSelectionState({
        id: 'prod-managed-empty',
        codigo: 'M0',
        codigo_barras: null,
        detalle: 'Producto sin stock',
        categoria_id: null,
        precio_venta: 100,
        stock: 0,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
      })
    ).toEqual({ selectable: false, intent: 'add-directly' });

    expect(
      getProductSelectionState({
        id: 'prod-unmanaged-empty',
        codigo: 'U0',
        codigo_barras: null,
        detalle: 'Servicio sin stock',
        categoria_id: null,
        precio_venta: 100,
        stock: 0,
        stock_minimo: 0,
        maneja_stock: false,
        activo: true,
      })
    ).toEqual({ selectable: true, intent: 'add-directly' });

    expect(
      getProductSelectionState({
        id: 'prod-missing-stock',
        codigo: 'MS',
        codigo_barras: null,
        detalle: 'Producto sin stock informado',
        categoria_id: null,
        precio_venta: 100,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
      })
    ).toEqual({ selectable: true, intent: 'add-directly' });
  });

  it('mantiene apertura de precio manual cuando el backend no informa stock', () => {
    expect(
      getProductSelectionState({
        id: 'prod-manual-missing-stock',
        codigo: 'F',
        codigo_barras: 'F',
        detalle: 'FIAMBRERÍA (precio manual)',
        categoria_id: null,
        precio_venta: 0,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
        es_codigo_especial: true,
        requiere_precio_manual: true,
      })
    ).toEqual({ selectable: true, intent: 'request-manual-price' });
  });

  it('resuelve selección manual para FIAMBRERÍA y selección directa para precio fijo', () => {
    expect(
      getProductSelectionIntent({
        id: 'prod-fiambreria',
        codigo: 'F',
        codigo_barras: 'F',
        detalle: 'FIAMBRERÍA (precio manual)',
        categoria_id: null,
        precio_venta: 0,
        stock: 1,
        stock_minimo: 0,
        activo: true,
        es_codigo_especial: true,
        requiere_precio_manual: true,
      })
    ).toBe('request-manual-price');

    expect(
      getProductSelectionIntent({
        id: 'prod-yerba',
        codigo: 'Y1',
        codigo_barras: null,
        detalle: 'Yerba',
        categoria_id: null,
        precio_venta: 1200,
        stock: 5,
        stock_minimo: 1,
        activo: true,
      })
    ).toBe('add-directly');
  });

  it('recorre FIAMBRERÍA F desde selección manual hasta inserción en carrito con precio válido', () => {
    const fiambreria = {
      id: 'prod-fiambreria',
      codigo: 'F',
      codigo_barras: 'F',
      detalle: 'FIAMBRERÍA (precio manual)',
      categoria_id: null,
      precio_venta: 0,
      stock: 1,
      stock_minimo: 0,
      activo: true,
      es_codigo_especial: true,
      requiere_precio_manual: true,
    };

    expect(buildSearchResultViewModel(fiambreria, 'F')).toMatchObject({
      id: 'prod-fiambreria',
      name: 'FIAMBRERÍA (precio manual)',
      requiresManualPrice: true,
      selectable: true,
    });
    expect(getProductSelectionIntent(fiambreria)).toBe('request-manual-price');

    const cart = addProductToCartItems({
      cart: [],
      activeTicketId: 'ticket-1',
      product: fiambreria,
      precioManual: 2500,
    });

    expect(cart).toEqual([
      {
        id: 'prod-fiambreria',
        name: 'FIAMBRERÍA (precio manual)',
        barcode: 'F',
        unitPrice: 2500,
        taxRate: 0,
        quantity: 1,
        ticketId: 'ticket-1',
        discount: 0,
        precioManual: 2500,
        requierePrecioManual: true,
        categoria: null,
      },
    ]);
  });

  it('incrementa cantidad cuando el producto seleccionado ya existe en el ticket activo', () => {
    const cart = addProductToCartItems({
      cart: [
        {
          id: 'prod-yerba',
          name: 'Yerba',
          barcode: 'Y1',
          unitPrice: 1200,
          taxRate: 0,
          quantity: 1,
          ticketId: 'ticket-1',
          discount: 0,
          requierePrecioManual: false,
          categoria: null,
        },
      ],
      activeTicketId: 'ticket-1',
      product: {
        id: 'prod-yerba',
        codigo: 'Y1',
        codigo_barras: null,
        detalle: 'Yerba',
        categoria_id: null,
        precio_venta: 1200,
        stock: 5,
        stock_minimo: 1,
        activo: true,
      },
    });

    expect(cart).toHaveLength(1);
    expect(cart[0]).toMatchObject({
      id: 'prod-yerba',
      quantity: 2,
      unitPrice: 1200,
      requierePrecioManual: false,
    });
  });

  it('resuelve navegación de índice con wrap en ArrowDown/ArrowUp', () => {
    expect(getNextHighlightedIndex({ currentIndex: -1, key: 'ArrowDown', resultCount: 3 })).toBe(0);
    expect(getNextHighlightedIndex({ currentIndex: 2, key: 'ArrowDown', resultCount: 3 })).toBe(0);
    expect(getNextHighlightedIndex({ currentIndex: 0, key: 'ArrowUp', resultCount: 3 })).toBe(2);
  });

  it('devuelve label secundario con fallback Sin código', () => {
    expect(getProductSecondaryLabel({ codigo: 'F-12', codigo_barras: null })).toBe('F-12');
    expect(getProductSecondaryLabel({ codigo: null, codigo_barras: '779123' })).toBe('779123');
    expect(getProductSecondaryLabel({ codigo: null, codigo_barras: null })).toBe('Sin código');
  });

  it('detecta badge de match por código o por nombre', () => {
    expect(getProductMatchLabel({ codigo: 'F123', codigo_barras: null, detalle: 'Harina' }, 'f1')).toBe('Código');
    expect(getProductMatchLabel({ codigo: null, codigo_barras: null, detalle: 'Fiambreria premium' }, 'fiam')).toBe('Nombre');
  });
});
