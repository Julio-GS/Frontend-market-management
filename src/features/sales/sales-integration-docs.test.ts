import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('core backend integration docs alignment', () => {
  it('documenta el boundary POS → Sales en la guía de features', () => {
    const featuresReadme = readFileSync(resolve(process.cwd(), 'src/features/README.md'), 'utf-8');

    expect(featuresReadme).toContain('Boundary POS → Sales (obligatorio)');
    expect(featuresReadme).toContain('POS NO puede llamar `ventasApi` ni `/ventas` directo');
  });

  it('documenta el contrato canónico de errores backend en api-error', () => {
    const apiErrorSource = readFileSync(resolve(process.cwd(), 'src/lib/api/api-error.ts'), 'utf-8');

    expect(apiErrorSource).toContain('Canonical backend error contract');
    expect(apiErrorSource).toContain('400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict, 503 service unavailable');
  });
});
