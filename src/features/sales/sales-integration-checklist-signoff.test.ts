import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('phase 4.3 checklist sign-off', () => {
  it('has signed-off checklist entries for all required spec scenarios', () => {
    const checklist = readFileSync(
      resolve(process.cwd(), 'docs/integration/core-backend-spec-signoff.md'),
      'utf-8'
    );

    expect(checklist).toContain('- [x] Auth recovery: login hydration + 401 refresh/retry + refresh failure logout');
    expect(checklist).toContain('- [x] Promociones: create + assign productos_ids');
    expect(checklist).toContain('- [x] Inventory: bulk movement 207 partial success details preserved');
    expect(checklist).toContain('- [x] Reports: export PDF/Excel triggers download flow');
    expect(checklist).toContain('- [x] POS boundary: POS routes checkout through Sales abstraction only');
  });

  it('records the verification commands used for sign-off evidence', () => {
    const checklist = readFileSync(
      resolve(process.cwd(), 'docs/integration/core-backend-spec-signoff.md'),
      'utf-8'
    );

    expect(checklist).toContain('pnpm vitest run --passWithNoTests');
    expect(checklist).toContain('pnpm exec tsc --noEmit');
    expect(checklist).toContain('node ./scripts/lint-sales-boundary.mjs');
  });
});
