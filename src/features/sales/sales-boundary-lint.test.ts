import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('sales boundary lint checkpoint', () => {
  it('define un checkpoint de boundary dedicado para POS dentro de Sales', () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')
    ) as { scripts?: Record<string, string> };

    expect(packageJson.scripts?.['lint:boundaries']).toBe('node ./scripts/lint-sales-boundary.mjs');
    expect(existsSync(resolve(process.cwd(), 'scripts/lint-sales-boundary.mjs'))).toBe(true);
  });

  it('valida boundary y pasa en el estado actual del repo', () => {
    const scriptPath = resolve(process.cwd(), 'scripts/lint-sales-boundary.mjs');
    const result = spawnSync('node', [scriptPath], { encoding: 'utf-8' });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Boundary checkpoint OK');
  });

  it('bloquea chequeos explícitos de uso directo de ventas desde POS', () => {
    const scriptPath = resolve(process.cwd(), 'scripts/lint-sales-boundary.mjs');
    const scriptSource = readFileSync(scriptPath, 'utf-8');

    expect(scriptSource).toContain('ventasApi');
    expect(scriptSource).toContain('/ventas');
    expect(scriptSource).toContain('lib/api/ventas-api');
  });
});
