import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const USE_CASE_VERB_PREFIX = /^(create|calculate|cancel|issue|get|list|update|delete)([A-Z].*|-[a-z0-9-]+)\.ts$/;

describe('sales naming conventions', () => {
  it('acepta naming correcto en casos de uso verbNoun y adapters *Repository', () => {
    const useCasesDir = resolve(process.cwd(), 'src/features/sales/use-cases');
    const infraDir = resolve(process.cwd(), 'src/features/sales/infrastructure');

    const useCaseFiles = readdirSync(useCasesDir).filter(
      (name) => name.endsWith('.ts') && !name.endsWith('.test.ts') && name !== 'index.ts'
    );
    const infraFiles = readdirSync(infraDir).filter(
      (name) => name.endsWith('.ts') && !name.endsWith('.test.ts') && name !== 'index.ts'
    );

    expect(useCaseFiles.length).toBeGreaterThan(0);
    expect(infraFiles.length).toBeGreaterThan(0);

    for (const fileName of useCaseFiles) {
      expect(fileName).toMatch(USE_CASE_VERB_PREFIX);
    }

    for (const fileName of infraFiles) {
      expect(fileName).toMatch(/((Repository|Gateway)|(-repository|-gateway))\.ts$/);
    }
  });

  it('reporta naming inconsistente cuando un caso de uso no empieza con verbo', () => {
    const invalidUseCaseName = 'settlement.ts';
    expect(invalidUseCaseName).not.toMatch(USE_CASE_VERB_PREFIX);
  });
});
