import type { SaleLine } from './sale-line';

export interface Sale {
  id: string;
  lines: SaleLine[];
  total: number;
}
