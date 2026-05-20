import { describe, expect, it, vi } from 'vitest';
import { createPromotionsRepository, mapPromocionToViewModel } from './promotions.adapters';

describe('promotions.adapters', () => {
  it('maps backend promocion to promotions view model', () => {
    const mapped = mapPromocionToViewModel({
      id: 'promo-1',
      nombre: '10% Lacteos',
      descripcion: 'Promo semanal',
      tipo: 'descuento_porcentaje',
      valor_descuento: 10,
      fecha_inicio: '2026-05-01',
      fecha_fin: '2026-05-31',
      activo: true,
    });

    expect(mapped).toEqual({
      id: 'promo-1',
      name: '10% Lacteos',
      description: 'Promo semanal',
      type: 'percentage',
      value: 10,
      category: 'General',
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      active: true,
      usageCount: 0,
    });
  });

  it('creates promotion and assigns products when productosIds is not empty', async () => {
    const promocionesApi = {
      findAll: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 'promo-2' }),
      addProductos: vi.fn().mockResolvedValue(undefined),
    };

    const repository = createPromotionsRepository(promocionesApi as any);

    await repository.createPromotion({
      name: '2x1 Bebidas',
      type: '2x1',
      value: 0,
      category: 'Bebidas',
      startDate: '2026-06-01',
      endDate: '2026-06-30',
      description: 'Lleva 2 paga 1',
      productosIds: ['p-1', 'p-2'],
    });

    expect(promocionesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: '2x1 Bebidas',
        tipo: '2x1',
        fecha_inicio: '2026-06-01',
        fecha_fin: '2026-06-30',
      }),
    );
    expect(promocionesApi.addProductos).toHaveBeenCalledWith('promo-2', ['p-1', 'p-2']);
  });

  it('does not assign products when productosIds is empty and maps descuento_monto', async () => {
    const promocionesApi = {
      findAll: vi.fn().mockResolvedValue([
        {
          id: 'promo-3',
          nombre: '$500 off',
          descripcion: '',
          tipo: 'descuento_monto',
          valor_descuento: 500,
          fecha_inicio: '2026-07-01',
          fecha_fin: '2026-07-31',
          activo: false,
        },
      ]),
      create: vi.fn().mockResolvedValue({ id: 'promo-4' }),
      addProductos: vi.fn(),
    };

    const repository = createPromotionsRepository(promocionesApi as any);

    const list = await repository.listPromotions();
    expect(list).toHaveLength(1);
    expect(list[0]?.type).toBe('fixed');

    await repository.createPromotion({
      name: '$500 off',
      type: 'fixed',
      value: 500,
      category: 'General',
      startDate: '2026-07-01',
      endDate: '2026-07-31',
      description: '',
      productosIds: [],
    });

    expect(promocionesApi.addProductos).not.toHaveBeenCalled();
  });
});
