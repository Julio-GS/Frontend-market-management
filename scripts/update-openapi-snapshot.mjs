import { mkdir, writeFile } from 'node:fs/promises';

const OPENAPI_URL = process.env.BACKEND_OPENAPI_URL ?? 'http://localhost:3001/api/v1/docs/openapi.json';
const OUTPUT_FILE = new URL('../contracts/openapi/openapi.snapshot.json', import.meta.url);

const response = await fetch(OPENAPI_URL);

if (!response.ok) {
  throw new Error(`No se pudo descargar OpenAPI (${response.status}) desde ${OPENAPI_URL}`);
}

const raw = await response.text();
const parsed = JSON.parse(raw);

if (!parsed.openapi || !parsed.paths) {
  throw new Error('Documento OpenAPI inválido: faltan campos mínimos (openapi, paths).');
}

await mkdir(new URL('../contracts/openapi/', import.meta.url), { recursive: true });
await writeFile(OUTPUT_FILE, `${JSON.stringify(parsed, null, 2)}\n`, 'utf-8');

console.log(`Snapshot actualizado en ${OUTPUT_FILE.pathname}`);
