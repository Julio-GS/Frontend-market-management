"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  Search,
  Barcode,
  SplitSquareVertical,
  ReceiptText,
  Loader2,
} from "lucide-react";

import { usePosState } from "@/features/pos/hooks/use-pos-state";
import type { Producto } from "../../../lib/api/productos-api";

import { PosCartTable, PosCartEmpty } from "./cart/cart-table";
import { PosSummaryPanel } from "./checkout/summary-panel";
import { PosPaymentDialog } from "./checkout/payment-dialog";
import { PosCreditNoteDialog, type CreditNote } from "./credit-note/credit-note-dialog";
import { PosSplitTicketDialog } from "./cart/split-ticket-dialog";
import { PrecioManualInput } from "./checkout/precio-manual-input";
import {
  getNextHighlightedIndex,
  normalizeProductData,
} from "../hooks/use-pos-state.utils";
import { PosSearchResultsList } from "./pos-search-results-list";
import {
  getSearchStateAfterEscape,
  getSelectedProductFromKeyboard,
  shouldHandleGlobalSearchShortcut,
} from "./pos-view.keyboard";
import { buildDraftStatusCopy } from "@/features/sales/ui/pos/pos-copy-semantics";

export function PosView() {
  const {
    cart,
    tickets,
    activeTicketId,
    searchQuery,
    searchResults,
    searchError,
    isSearching,
    checkoutStatus,
    ticketItems,
    subtotal,
    totalDiscounts,
    taxes,
    total,
    canSubmit,
    settlementState,
    mediosPago,
    totalToCharge,
    checkoutError,
    precioManualDialogOpen,
    currentProductForPrecioManual,
    precioManualValue,
    precioManualError,
    setSearchQuery,
    selectProductForCart,
    updateQuantity,
    removeItem,
    setActiveTicketId,
    addTicket,
    moveItemToTicket,
    setMediosPago,
    setPrecioManualValue,
    submitPrecioManual,
    cancelPrecioManual,
    openPaymentDialog,
    closePaymentDialog,
    confirmCheckout,
  } = usePosState();

  const [creditNoteOpen, setCreditNoteOpen] = useState(false);
  const [appliedCredit, setAppliedCredit] = useState<CreditNote | null>(null);
  const [splitOpen, setSplitOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  const creditApplied = appliedCredit ? appliedCredit.remaining : 0;
  const totalBeforeCredit = subtotal - totalDiscounts + taxes;
  const totalWithCredit = Math.max(0, totalBeforeCredit - creditApplied);
  const activeTicketLabel = tickets.find((t) => t.id === activeTicketId)?.label ?? "Ticket 1";
  const draftCopy = buildDraftStatusCopy({
    activeTicketLabel,
    ticketCount: tickets.length,
  });

  function handleProductSelect(product: Producto) {
    selectProductForCart(product);
    setSearchQuery("");
    setIsSearchOpen(false);
    setHighlightedIndex(-1);
  }

  useEffect(() => {
    setHighlightedIndex(-1);
    setIsSearchOpen(searchResults.length > 0 && searchQuery.trim().length > 0);
  }, [searchQuery, searchResults]);

  useEffect(() => {
    const onGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        !shouldHandleGlobalSearchShortcut({
          key: event.key,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          target,
        })
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!isSearchOpen || searchResults.length === 0) {
      const escapeState = getSearchStateAfterEscape(event.key);
      if (escapeState.shouldCloseSearch) {
        setIsSearchOpen(false);
        setHighlightedIndex(escapeState.nextHighlightedIndex);
      }
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const navigationKey = event.key;
      setHighlightedIndex((prev) =>
        getNextHighlightedIndex({
          currentIndex: prev,
          key: navigationKey,
          resultCount: searchResults.length,
        })
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const selected = getSelectedProductFromKeyboard(searchResults, highlightedIndex);
      if (selected) {
        handleProductSelect(selected);
      }
      return;
    }

    const escapeState = getSearchStateAfterEscape(event.key);
    if (escapeState.shouldCloseSearch) {
      event.preventDefault();
      setIsSearchOpen(false);
      setHighlightedIndex(escapeState.nextHighlightedIndex);
    }
  }

  return (
    <div className="flex h-full gap-6">
      <div className="flex flex-1 flex-col gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-row items-center gap-4 relative">
              <Barcode className="mt-4 h-5 w-5 -translate-y-1/2 text-muted-foreground align-middle" />
              <Input
                ref={inputRef}
                placeholder="Escanear codigo de barras o buscar producto..."
                className="h-12 pl-12 align-middle text-base bg-background border-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                role="combobox"
                aria-expanded={isSearchOpen}
                aria-controls={listboxId}
                aria-activedescendant={highlightedIndex >= 0 ? `pos-search-option-${highlightedIndex}` : undefined}
              />
              {isSearching ? (
                <Loader2 className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : (
                <Search className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              )}
            </div>
            {searchQuery.trim().length > 0 && !isSearching && searchResults.length === 0 && searchError.length === 0 && (
              <p className="mt-2 rounded-md border border-border bg-muted/40 p-2 text-sm text-muted-foreground">
                No se encontraron productos para la búsqueda.
              </p>
            )}
            {isSearchOpen && (
              <PosSearchResultsList
                listboxId={listboxId}
                query={searchQuery}
                highlightedIndex={highlightedIndex}
                products={searchResults}
                onSelect={handleProductSelect}
              />
            )}
            {searchError.length > 0 && (
              <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                {searchError.map((message) => (
                  <p key={message}>{message}</p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-3">
          <Tabs
            value={activeTicketId}
            onValueChange={setActiveTicketId}
            className="flex-1"
          >
            <TabsList className="h-9">
              {tickets.map((t) => (
                <TabsTrigger key={t.id} value={t.id} className="text-xs">
                  {t.label}
                  <Badge
                    variant="secondary"
                    className="ml-1.5 h-4 min-w-4 rounded-full px-1.5 text-[10px] font-mono"
                  >
                    {cart.filter((i) => i.ticketId === t.id).length}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 border-border text-xs"
              onClick={() => setSplitOpen(true)}
              disabled
            >
              <SplitSquareVertical className="h-3.5 w-3.5" />
              {draftCopy.splitCtaLabel}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 border-border text-xs"
              onClick={() => setCreditNoteOpen(true)}
              disabled
            >
              <ReceiptText className="h-3.5 w-3.5" />
              Nota de Credito
            </Button>
          </div>
        </div>

        <Card className="flex flex-1 flex-col border-border bg-card shadow-sm overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-card-foreground">
                {draftCopy.heading}
              </CardTitle>
              <Badge variant="secondary" className="font-mono text-xs">
                {ticketItems.length}{" "}
                {ticketItems.length === 1 ? "producto" : "productos"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto p-0">
            {ticketItems.length === 0 ? (
              <PosCartEmpty />
            ) : (
              <PosCartTable
                items={ticketItems}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            )}
            <p className="px-6 pb-4 text-xs text-muted-foreground">{draftCopy.hint}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4 w-full lg:w-[720px]">
        <PosSummaryPanel
          subtotal={subtotal}
          discounts={totalDiscounts}
          taxes={taxes}
          total={total}
          itemCount={ticketItems.length}
          tickets={tickets}
          activeTicketId={activeTicketId}
          cart={cart}
          appliedCredit={appliedCredit}
          creditApplied={creditApplied}
          totalWithCredit={totalWithCredit}
          onOpenPayment={() => openPaymentDialog(totalWithCredit)}
        />
      </div>

      <PosCreditNoteDialog
        open={creditNoteOpen}
        onClose={() => setCreditNoteOpen(false)}
        creditNotes={[]}
        appliedCredit={appliedCredit}
        onApply={(credit) => {
          setAppliedCredit(credit);
          setCreditNoteOpen(false);
        }}
        onRemove={() => setAppliedCredit(null)}
      />

      <PosSplitTicketDialog
        open={splitOpen}
        onClose={() => setSplitOpen(false)}
        tickets={tickets}
        cart={cart}
        activeTicketId={activeTicketId}
        onMoveItem={moveItemToTicket}
        onAddTicket={addTicket}
        onSetActiveTicket={setActiveTicketId}
      />

      <PosPaymentDialog
        open={checkoutStatus === "payment"}
        onClose={closePaymentDialog}
        checkoutStatus={checkoutStatus}
        onConfirm={confirmCheckout}
        total={totalToCharge || totalWithCredit}
        creditApplied={creditApplied}
        error={checkoutError}
        canSubmit={canSubmit}
        mediosPago={mediosPago}
        onMediosPagoChange={setMediosPago}
        settlementState={settlementState}
      />

      <Dialog
        open={precioManualDialogOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) cancelPrecioManual();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Precio manual requerido</DialogTitle>
            <DialogDescription>
              Ingresá el precio de venta para el producto seleccionado.
            </DialogDescription>
          </DialogHeader>

          <PrecioManualInput
            categoria={
              currentProductForPrecioManual
                ? normalizeProductData(currentProductForPrecioManual).categoria
                : null
            }
            value={precioManualValue}
            onChange={setPrecioManualValue}
            error={precioManualError ?? undefined}
          />

          <DialogFooter>
            <Button variant="outline" onClick={cancelPrecioManual}>
              Cancelar
            </Button>
            <Button onClick={submitPrecioManual}>Confirmar precio</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
