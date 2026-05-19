const MIN_MANUAL_PRICE = 0.01;
const MAX_MANUAL_PRICE = 999999.99;

export interface ManualPrice {
  value: number;
}

export function createManualPrice(value: number): ManualPrice {
  if (!Number.isFinite(value) || value < MIN_MANUAL_PRICE || value > MAX_MANUAL_PRICE) {
    throw new Error('El precio manual debe estar entre 0.01 y 999999.99');
  }

  return { value };
}
