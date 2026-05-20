import type { Promocion, PromocionTipo } from '@/lib/api/promociones-api';
import type { CreatePromocionDto } from '@/lib/api/promociones-api';

type PromotionsApi = {
  findAll: () => Promise<Promocion[]>;
  create: (payload: CreatePromocionDto) => Promise<{ id: string }>;
  addProductos: (id: string, productos_ids: string[]) => Promise<void>;
};

export interface PromotionViewModel {
  id: string;
  name: string;
  type: '2x1' | 'percentage' | 'fixed' | 'combo';
  value: number;
  category: string;
  startDate: string;
  endDate: string;
  active: boolean;
  usageCount: number;
  description: string;
}

export interface CreatePromotionInput extends Omit<PromotionViewModel, 'id' | 'active' | 'usageCount'> {
  productosIds: string[];
}

function mapPromotionTypeToApi(type: PromotionViewModel['type']): PromocionTipo {
  switch (type) {
    case 'percentage':
      return 'descuento_porcentaje';
    case 'fixed':
      return 'descuento_monto';
    case 'combo':
      return 'precio_especial';
    case '2x1':
      return '2x1';
  }
}

function mapPromotionTypeFromApi(type: PromocionTipo): PromotionViewModel['type'] {
  switch (type) {
    case 'descuento_porcentaje':
      return 'percentage';
    case 'descuento_monto':
      return 'fixed';
    case 'precio_especial':
      return 'combo';
    case '2x1':
      return '2x1';
  }
}

export function mapPromocionToViewModel(promocion: Promocion): PromotionViewModel {
  return {
    id: promocion.id,
    name: promocion.nombre,
    type: mapPromotionTypeFromApi(promocion.tipo),
    value: promocion.valor_descuento ?? 0,
    category: 'General',
    startDate: promocion.fecha_inicio,
    endDate: promocion.fecha_fin,
    active: promocion.activo,
    usageCount: 0,
    description: promocion.descripcion ?? '',
  };
}

export function createPromotionsRepository(promocionesApi: PromotionsApi) {
  return {
    async listPromotions(): Promise<PromotionViewModel[]> {
      const promociones = await promocionesApi.findAll();
      return promociones.map(mapPromocionToViewModel);
    },

    async createPromotion(input: CreatePromotionInput): Promise<void> {
      const payload: CreatePromocionDto = {
        nombre: input.name,
        descripcion: input.description,
        tipo: mapPromotionTypeToApi(input.type),
        valor_descuento: input.type === '2x1' ? undefined : input.value,
        fecha_inicio: input.startDate,
        fecha_fin: input.endDate,
      };

      const created = await promocionesApi.create(payload);
      if (input.productosIds.length > 0) {
        await promocionesApi.addProductos(created.id, input.productosIds);
      }
    },
  };
}
