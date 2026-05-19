# OpenAPI contract snapshot (standalone backend)

- Fuente backend: `http://localhost:3001/api/v1/docs/openapi.json`
- Snapshot versionado: `contracts/openapi/openapi.snapshot.json`
- Generados locales: `src/lib/api/generated/openapi-types.ts`

## Flujo

1. Levantar backend standalone con docs habilitadas (`ENABLE_API_DOCS=true`).
2. Actualizar snapshot:

```bash
pnpm openapi:snapshot
```

3. Regenerar tipos:

```bash
pnpm openapi:generate
```

Este batch deja la fundación contract-first lista para migrar dominios por etapas (arrancando por auth).
