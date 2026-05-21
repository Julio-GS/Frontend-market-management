import { describe, expect, it } from 'vitest';
import { MEDIOS_PAGO, type MedioPagoVenta } from '../../sales/ui/pos/pos-sales-contract';
import {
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
        precio_unitario: 100,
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
});
