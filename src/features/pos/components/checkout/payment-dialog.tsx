"use client"

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog"
import { Button } from "@/shared/components/ui/button"
import { Check, Loader2 } from "lucide-react"
import { formatARS } from "@/features/pos/utils/format-currency"
import type { CheckoutStatus } from "@/features/pos/hooks/use-pos-state"
import { PaymentMethodSelector } from "./payment-method-selector"
import type { MedioPagoVenta } from "../../../sales/ui/pos/pos-sales-contract"
import {
  buildPaymentConfirmationCopy,
  buildSettlementStatusCopy,
} from "@/features/sales/ui/pos/pos-copy-semantics"

interface PosPaymentDialogProps {
  open: boolean
  onClose: () => void
  checkoutStatus: CheckoutStatus
  onConfirm: () => void
  total: number
  creditApplied?: number
  error?: string | null
  canSubmit: boolean
  mediosPago: MedioPagoVenta[]
  onMediosPagoChange: (medios: MedioPagoVenta[]) => void
  settlementState: {
    amountDue: number
    refundDue: number
    carryOverCredit: number
  }
}

export function PosPaymentDialog({
  open,
  onClose,
  checkoutStatus,
  onConfirm,
  total,
  creditApplied = 0,
  error,
  canSubmit,
  mediosPago,
  onMediosPagoChange,
  settlementState,
}: PosPaymentDialogProps) {
  const totalWithCredit = total - creditApplied
  const paymentCopy = buildPaymentConfirmationCopy()
  const settlementCopy = buildSettlementStatusCopy(settlementState)


  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{paymentCopy.title}</DialogTitle>
          <DialogDescription>
            {paymentCopy.description}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 flex flex-col gap-4">
          <div className="rounded-lg bg-primary px-5 py-4 text-center">
            <p className="text-xs uppercase tracking-widest text-primary-foreground/70">Total a cobrar</p>
            <p className="font-mono text-3xl font-bold text-primary-foreground mt-1">
              {formatARS(totalWithCredit)}
            </p>
          </div>

          <PaymentMethodSelector total={totalWithCredit} onChange={onMediosPagoChange} />

          <div className={`flex items-center justify-between rounded-lg px-4 py-3 ${
              settlementState.amountDue <= 0
              ? "bg-success/10 border border-success/20"
              : "bg-warning/10 border border-warning/20"
          }`}>
            <span className={`text-sm font-medium ${
              settlementState.amountDue <= 0 ? "text-success-foreground" : "text-warning-foreground"
            }`}>
              {settlementCopy.label}
            </span>
            <span className={`font-mono text-lg font-bold ${
              settlementState.amountDue <= 0 ? "text-success-foreground" : "text-warning-foreground"
            }`}>
              {formatARS(settlementCopy.amount)}
            </span>
          </div>

          {error ? (
            <p className="text-sm font-medium text-destructive">{error}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!canSubmit || checkoutStatus === 'confirming'}
            className="gap-2"
            onClick={onConfirm}
          >
            {checkoutStatus === 'confirming' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {checkoutStatus === 'confirming' ? 'Procesando...' : paymentCopy.actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
