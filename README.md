# Frontend Market Management (standalone)

Aplicación frontend de gestión para supermercado, construida con **Next.js 16 + React 19**.

## Requisitos

- Node.js 20+
- pnpm (via Corepack)

## Configuración de entorno

1. Copiá el ejemplo:

```bash
cp .env.example .env.local
```

2. Variable clave:

- `NEXT_PUBLIC_API_URL` (base URL pública del backend, por ejemplo `http://localhost:3001/api/v1`)

> Nota: las variables `NEXT_PUBLIC_*` se embeben en build-time. Si cambia la URL backend, regenerá/redeployá el frontend para propagar el valor.

## Comandos comunes

```bash
pnpm install
pnpm dev
pnpm test
pnpm openapi:snapshot
pnpm openapi:generate
```

## POS desktop: búsqueda por teclado

- `Ctrl + K` / `Cmd + K`: enfoca el input de búsqueda (si no estás escribiendo en otro campo editable).
- `ArrowDown` / `ArrowUp`: navega los resultados visibles.
- `Enter`: agrega al ticket el producto resaltado (o el primero si no hay resaltado).
- `Escape`: cierra sugerencias y limpia el resaltado sin agregar productos.

Comportamiento de búsqueda:

- `search` vacío o sólo espacios se ignora (no dispara filtro inválido).
- El listado puede matchear por nombre/detalle (`detalle`) o código (`codigo`/`codigo_barras`).
- Productos sin `codigo_barras` siguen siendo seleccionables.

## Dependencia de contrato con backend

- Este frontend consume el contrato OpenAPI del backend standalone.
- Snapshot versionado: `contracts/openapi/openapi.snapshot.json`
- Para actualizar snapshot, el backend debe estar corriendo con `ENABLE_API_DOCS=true`.

## Docker

Existe `Dockerfile` para build/ejecución en contenedor de Next.js.
