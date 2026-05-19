import type {
  Return,
  ReturnLineBreakdown,
  ReturnResult,
  ReturnableSaleLine,
  SelectedReturnLine,
} from '../domain/entities/return';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildSelectedLineMap(mode: Return['mode'], selectedLines: SelectedReturnLine[] | undefined) {
  if (mode === 'full') {
    return null;
  }

  if (!selectedLines || selectedLines.length === 0) {
    throw new Error('La devolución parcial requiere líneas seleccionadas');
  }

  return new Map(selectedLines.map((line) => [line.lineId, line.quantity]));
}

function toBreakdown(line: ReturnableSaleLine, quantityReturned: number): ReturnLineBreakdown {
  if (quantityReturned <= 0 || quantityReturned > line.quantity) {
    throw new Error(`Cantidad inválida para la línea ${line.lineId}`);
  }

  const ratio = quantityReturned / line.quantity;
  const subtotal = roundMoney(line.unitPrice * quantityReturned);
  const proratedDiscount = roundMoney(line.discountTotal * ratio);
  const proratedTax = roundMoney(line.taxTotal * ratio);
  const lineTotal = roundMoney(subtotal - proratedDiscount + proratedTax);

  return {
    lineId: line.lineId,
    quantityReturned,
    subtotal,
    proratedDiscount,
    proratedTax,
    lineTotal,
  };
}

export function createReturn(payload: Return): ReturnResult {
  if (!payload.sale.id || payload.sale.lines.length === 0) {
    throw new Error('La venta origen es inválida para procesar devolución');
  }

  const selectedLineMap = buildSelectedLineMap(payload.mode, payload.selectedLines);
  const lines = payload.sale.lines
    .map((line) => {
      const quantityReturned = payload.mode === 'full' ? line.quantity : selectedLineMap?.get(line.lineId) ?? 0;
      if (quantityReturned === 0) {
        return null;
      }
      return toBreakdown(line, quantityReturned);
    })
    .filter((line): line is ReturnLineBreakdown => line !== null);

  if (lines.length === 0) {
    throw new Error('No hay líneas válidas para devolver');
  }

  const refundTotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const refundedByMethods = roundMoney(payload.refundMethods.reduce((sum, method) => sum + method.amount, 0));

  if (refundTotal !== refundedByMethods) {
    throw new Error('La suma de medios de reintegro debe coincidir con el total a devolver');
  }

  return {
    saleId: payload.sale.id,
    type: payload.mode,
    lines,
    refundTotal,
    cashImpact: roundMoney(refundTotal * -1),
  };
}
