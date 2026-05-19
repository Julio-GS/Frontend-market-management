import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('sales POS boundary exports', () => {
  it('expone barrels mínimos en Sales para ui/pos', () => {
    const salesIndex = readFileSync(resolve(process.cwd(), 'src/features/sales/index.ts'), 'utf-8');
    const salesPosIndex = readFileSync(resolve(process.cwd(), 'src/features/sales/ui/pos/index.ts'), 'utf-8');

    expect(salesIndex).toContain("export { POSMobileView, PosView } from './ui/pos';");
    expect(salesPosIndex).toContain("export { PosView }");
    expect(salesPosIndex).toContain("export { POSMobileView }");
  });

  it('conecta page y compat layer legacy al nuevo boundary Sales', () => {
    const posPage = readFileSync(resolve(process.cwd(), 'app/(app)/pos/page.tsx'), 'utf-8');
    const legacyIndex = readFileSync(resolve(process.cwd(), 'src/features/pos/index.ts'), 'utf-8');

    expect(posPage).toContain('from "@/features/sales/ui/pos"');
    expect(legacyIndex).toContain("export { POSMobileView, PosView } from '../sales/ui/pos';");
  });
});
