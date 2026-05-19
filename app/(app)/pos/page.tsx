"use client"

import { POSMobileView, PosView } from "@/features/sales/ui/pos"
import { useResponsive } from "@/hooks/use-responsive"

export default function POSPage() {
  const { isMobile } = useResponsive()

  return isMobile ? <POSMobileView /> : <PosView />
}
