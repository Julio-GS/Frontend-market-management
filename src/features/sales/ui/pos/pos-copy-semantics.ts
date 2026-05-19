interface DraftStatusInput {
  activeTicketLabel: string;
  ticketCount: number;
}

interface SettlementStatusInput {
  amountDue: number;
  refundDue: number;
  carryOverCredit: number;
}

export function buildDraftStatusCopy({ activeTicketLabel, ticketCount }: DraftStatusInput) {
  if (ticketCount > 1) {
    return {
      heading: `${activeTicketLabel} (borrador)`,
      hint: `Borrador con ${ticketCount} tickets abiertos. No impacta caja hasta confirmar la venta.`,
      splitCtaLabel: 'Gestionar tickets en borrador',
    };
  }

  return {
    heading: `${activeTicketLabel} (borrador)`,
    hint: 'Borrador listo para cobro. La venta se confirma recién al registrar el pago final.',
    splitCtaLabel: 'Gestionar tickets en borrador',
  };
}

export function buildSettlementStatusCopy({ amountDue, refundDue, carryOverCredit }: SettlementStatusInput) {
  if (amountDue > 0) {
    return {
      label: 'Saldo pendiente del borrador',
      amount: amountDue,
    };
  }

  if (carryOverCredit > 0) {
    return {
      label: 'Saldo a favor para próxima venta',
      amount: carryOverCredit,
    };
  }

  return {
    label: refundDue > 0 ? 'Reintegro a devolver' : 'Borrador listo para confirmar',
    amount: refundDue,
  };
}

export function buildPaymentConfirmationCopy() {
  return {
    title: 'Confirmar venta',
    description: 'Este paso cierra el borrador y recién ahí registra la venta definitiva.',
    actionLabel: 'Confirmar venta y registrar cobro',
  };
}

export function buildReturnExchangeSettlementCopy({
  amountDue,
  refundDue,
  carryOverCredit,
}: SettlementStatusInput) {
  if (amountDue > 0) {
    return {
      title: 'Cambio con diferencia a cobrar',
      message: 'La devolución parcial no cubre el nuevo producto. Cobrá la diferencia para cerrar la operación.',
      amount: amountDue,
    };
  }

  if (carryOverCredit > 0) {
    return {
      title: 'Saldo a favor generado',
      message: 'La operación genera crédito para la próxima venta.',
      amount: carryOverCredit,
    };
  }

  return {
    title: 'Reintegro pendiente',
    message: refundDue > 0
      ? 'La operación deja saldo a devolver al cliente.'
      : 'No hay diferencias de cobro ni reintegro en la operación.',
    amount: refundDue,
  };
}
