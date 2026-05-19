import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('non-priority feature migration contract', () => {
  it('mantiene features legacy no prioritarias como wrapper sin lógica de dominio', () => {
    const legacyPosIndex = readFileSync(resolve(process.cwd(), 'src/features/pos/index.ts'), 'utf-8');

    expect(legacyPosIndex).toContain("export { POSMobileView, PosView } from '../sales/ui/pos';");
    expect(legacyPosIndex).not.toContain('function ');
    expect(legacyPosIndex).not.toContain('const ');
  });
});
