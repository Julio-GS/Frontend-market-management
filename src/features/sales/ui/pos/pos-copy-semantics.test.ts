import { describe, expect, it } from 'vitest';
import {
  buildDraftStatusCopy,
  buildPaymentConfirmationCopy,
  buildReturnExchangeSettlementCopy,
  buildSettlementStatusCopy,
} from './pos-copy-semantics';

describe('POS draft/confirmed sale semantics copy', () => {
  it('describe que el ticket activo sigue siendo borrador antes de confirmar venta', () => {
    expect(buildDraftStatusCopy({ activeTicketLabel: 'Ticket 2', ticketCount: 2 })).toEqual({
      heading: 'Ticket 2 (borrador)',
      hint: 'Borrador con 2 tickets abiertos. No impacta caja hasta confirmar la venta.',
      splitCtaLabel: 'Gestionar tickets en borrador',
    });
  });

  it('expone copy de liquidación para saldo pendiente y saldo a favor', () => {
    expect(
      buildSettlementStatusCopy({ amountDue: 1250, refundDue: 0, carryOverCredit: 0 })
    ).toEqual({
      label: 'Saldo pendiente del borrador',
      amount: 1250,
    });

    expect(
      buildSettlementStatusCopy({ amountDue: 0, refundDue: 0, carryOverCredit: 340 })
    ).toEqual({
      label: 'Saldo a favor para próxima venta',
      amount: 340,
    });
  });

  it('usa confirmación explícita de venta para cerrar borrador', () => {
    expect(buildPaymentConfirmationCopy()).toEqual({
      title: 'Confirmar venta',
      description: 'Este paso cierra el borrador y recién ahí registra la venta definitiva.',
      actionLabel: 'Confirmar venta y registrar cobro',
    });
  });

  it('comunica liquidación de devolución parcial con cambio para cobrar diferencia', () => {
    expect(
      buildReturnExchangeSettlementCopy({ amountDue: 450, refundDue: 0, carryOverCredit: 0 })
    ).toEqual({
      title: 'Cambio con diferencia a cobrar',
      message: 'La devolución parcial no cubre el nuevo producto. Cobrá la diferencia para cerrar la operación.',
      amount: 450,
    });
  });

  it('comunica reintegro o saldo a favor en devolución con cambio', () => {
    expect(
      buildReturnExchangeSettlementCopy({ amountDue: 0, refundDue: 800, carryOverCredit: 0 })
    ).toEqual({
      title: 'Reintegro pendiente',
      message: 'La operación deja saldo a devolver al cliente.',
      amount: 800,
    });

    expect(
      buildReturnExchangeSettlementCopy({ amountDue: 0, refundDue: 0, carryOverCredit: 300 })
    ).toEqual({
      title: 'Saldo a favor generado',
      message: 'La operación genera crédito para la próxima venta.',
      amount: 300,
    });
  });
});
